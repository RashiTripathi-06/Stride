import { useMemo, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { useStrideMutations } from '@/hooks/useStrideData';
import { legacyBackupSchema } from '@/lib/validation/schemas';
import type { Category, TimeBlock } from '@/types/domain';

interface MigrationResult {
  succeeded: number;
  failed: number;
  errors: string[];
}

function readLegacyLocalStorage(): string | null {
  const planned = localStorage.getItem('dp_planned');
  const logged = localStorage.getItem('dp_logged');
  const todos = localStorage.getItem('dp_todos');
  const mits = localStorage.getItem('dp_mits');
  const profile = localStorage.getItem('dp_profile');

  if (!planned && !logged && !todos && !mits) return null;

  return JSON.stringify(
    {
      planned: planned ? JSON.parse(planned) : [],
      logged: logged ? JSON.parse(logged) : [],
      todos: todos ? JSON.parse(todos) : [],
      mits: mits ? JSON.parse(mits) : [],
      profile: profile ? JSON.parse(profile) : null,
    },
    null,
    2
  );
}

export function MigrationModal({
  open,
  onClose,
  categories,
  timeBlocks,
}: {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  timeBlocks: TimeBlock[];
}) {
  const mutations = useStrideMutations();
  const [rawJson, setRawJson] = useState<string>(() => readLegacyLocalStorage() ?? '');
  const [confirmed, setConfirmed] = useState(false);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<MigrationResult | null>(null);

  const parsed = useMemo(() => {
    if (!rawJson.trim()) return { valid: false as const, error: 'No legacy data found or uploaded.' };
    try {
      const json = JSON.parse(rawJson);
      const check = legacyBackupSchema.safeParse(json);
      if (!check.success) {
        return {
          valid: false as const,
          error: check.error.issues[0]?.message ?? 'Invalid legacy backup format.',
        };
      }
      return { valid: true as const, data: check.data };
    } catch {
      return { valid: false as const, error: 'Invalid JSON syntax.' };
    }
  }, [rawJson]);

  const downloadBackup = () => {
    if (!rawJson) return;
    const blob = new Blob([rawJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stride-legacy-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const runMigration = async () => {
    if (!parsed.valid || !confirmed) return;
    setRunning(true);
    let succeeded = 0;
    let failed = 0;
    const errors: string[] = [];

    const blockByName = new Map(timeBlocks.map((b) => [b.name.toLowerCase(), b.id]));
    const catBySlug = new Map(categories.map((c) => [c.slug.toLowerCase(), c.id]));

    const mapCategory = (modeId: string): string | null => {
      if (modeId === 'deep-work' || modeId === 'learning') return catBySlug.get('coding') ?? null;
      if (modeId === 'exercise') return catBySlug.get('exercise') ?? null;
      if (modeId === 'break') return catBySlug.get('break') ?? null;
      if (modeId === 'personal') return catBySlug.get('personal') ?? null;
      return catBySlug.get('other') ?? null;
    };

    for (const p of parsed.data.planned) {
      try {
        await mutations.createPlanned.mutateAsync({
          date: p.date,
          title: p.title,
          category_id: mapCategory(p.modeId),
          time_block_id: blockByName.get(p.block.toLowerCase()) ?? null,
          expected_duration_minutes: 30,
          status: 'planned',
        });
        succeeded++;
      } catch (e) {
        failed++;
        errors.push(`Planned "${p.title}": ${e instanceof Error ? e.message : 'failed'}`);
      }
    }

    for (const l of parsed.data.logged) {
      try {
        await mutations.createLog.mutateAsync({
          date: l.date,
          title: l.title,
          category_id: mapCategory(l.modeId),
          time_block_id: blockByName.get(l.block.toLowerCase()) ?? null,
          duration_minutes: Math.max(1, Math.round(l.duration)),
          source: 'import',
        });
        succeeded++;
      } catch (e) {
        failed++;
        errors.push(`Log "${l.title}": ${e instanceof Error ? e.message : 'failed'}`);
      }
    }

    for (const t of parsed.data.todos) {
      try {
        await mutations.createTask.mutateAsync({
          title: t.text,
          due_date: t.date,
          status: t.done ? 'completed' : 'pending',
          completed_at: t.done ? new Date().toISOString() : null,
        });
        succeeded++;
      } catch (e) {
        failed++;
        errors.push(`Task "${t.text}": ${e instanceof Error ? e.message : 'failed'}`);
      }
    }

    const mitPosByDate = new Map<string, number>();
    for (const m of parsed.data.mits) {
      const pos = (mitPosByDate.get(m.date) ?? 0) + 1;
      if (pos > 3) {
        failed++;
        errors.push(`Priority "${m.text}" (${m.date}): skipped (exceeds 3/day limit)`);
        continue;
      }
      mitPosByDate.set(m.date, pos);
      try {
        await mutations.createPriority.mutateAsync({
          date: m.date,
          title: m.text,
          position: pos,
        });
        succeeded++;
      } catch (e) {
        failed++;
        errors.push(`Priority "${m.text}": ${e instanceof Error ? e.message : 'failed'}`);
      }
    }

    setResult({ succeeded, failed, errors });
    setRunning(false);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Migrate Legacy LocalStorage Data"
      description="Inspect, back up, and import data from the previous Daily Planner version."
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
            <Upload className="h-3.5 w-3.5" />
            Load JSON Backup
            <input
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const reader = new FileReader();
                reader.onload = (ev) => {
                  setRawJson(String(ev.target?.result ?? ''));
                  setResult(null);
                  setConfirmed(false);
                };
                reader.readAsText(f);
              }}
            />
          </label>
          {rawJson && (
            <Button variant="outline" size="sm" onClick={downloadBackup}>
              <Download className="h-3.5 w-3.5" /> Download Original Backup
            </Button>
          )}
        </div>

        {!parsed.valid ? (
          <p className="rounded-lg bg-slate-100 p-3 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {parsed.error}
          </p>
        ) : (
          <div className="space-y-3 rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-700">
            <p className="font-semibold text-slate-800 dark:text-slate-200">Migration Preview</p>
            <ul className="grid grid-cols-2 gap-1.5 text-slate-600 dark:text-slate-300">
              <li>Planned activities: {parsed.data.planned.length}</li>
              <li>Logged activities: {parsed.data.logged.length}</li>
              <li>Tasks (to-dos): {parsed.data.todos.length}</li>
              <li>Priorities (MITs): {parsed.data.mits.length}</li>
            </ul>
            <label className="flex cursor-pointer items-center gap-2 pt-1 font-medium text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-indigo-600"
              />
              I have saved a backup and want to import these records into my Stride account.
            </label>
          </div>
        )}

        {result && (
          <div className="space-y-1.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
            <p className="font-semibold">
              Import finished: {result.succeeded} succeeded, {result.failed} failed.
            </p>
            {result.errors.length > 0 && (
              <ul className="max-h-28 list-disc overflow-y-auto pl-4 text-rose-700 dark:text-rose-300">
                {result.errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button
            onClick={() => void runMigration()}
            disabled={!parsed.valid || !confirmed || running}
            loading={running}
          >
            Import Records
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
