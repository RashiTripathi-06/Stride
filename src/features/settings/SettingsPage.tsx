import { useState, type FormEvent } from 'react';
import { DatabaseBackup, Download, Plus, Trash2 } from 'lucide-react';
import { useTheme } from '@/app/providers/ThemeProvider';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { FieldLabel, Input, Select } from '@/components/ui/Input';
import { PageSkeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/auth/AuthProvider';
import { useStrideMutations, useStrideQueries } from '@/hooks/useStrideData';
import type { ThemePreference } from '@/types/database';
import { MigrationModal } from './MigrationModal';

const WEEKDAYS = [
  { id: 1, label: 'Mon' },
  { id: 2, label: 'Tue' },
  { id: 3, label: 'Wed' },
  { id: 4, label: 'Thu' },
  { id: 5, label: 'Fri' },
  { id: 6, label: 'Sat' },
  { id: 0, label: 'Sun' },
];

export function SettingsPage() {
  const { user, signOut } = useAuth();
  const { preference, setPreference } = useTheme();
  const {
    isLoading,
    profile,
    settings,
    categories,
    timeBlocks,
    dsaTopics,
    tasks,
    planned,
    logs,
    dsaSessions,
    reviews,
  } = useStrideQueries();
  const mutations = useStrideMutations();

  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [dsaTargetMin, setDsaTargetMin] = useState(settings?.daily_dsa_target_minutes ?? 90);
  const [prodTargetMin, setProdTargetMin] = useState(
    settings?.daily_productivity_target_minutes ?? 240
  );
  const [questionTarget, setQuestionTarget] = useState(settings?.daily_question_target ?? 3);
  const [focusDefaultMin, setFocusDefaultMin] = useState(settings?.default_focus_minutes ?? 25);
  const [studyDays, setStudyDays] = useState<number[]>(
    settings?.preferred_study_days ?? [1, 2, 3, 4, 5, 6]
  );

  // New Category / Time Block / Topic
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('#4F46E5');
  const [newBlockName, setNewBlockName] = useState('');
  const [newBlockStart, setNewBlockStart] = useState('09:00');
  const [newBlockEnd, setNewBlockEnd] = useState('12:00');
  const [newTopicName, setNewTopicName] = useState('');
  const [migrationOpen, setMigrationOpen] = useState(false);

  if (isLoading) return <PageSkeleton />;

  const saveProfileAndTargets = async (e: FormEvent) => {
    e.preventDefault();
    await Promise.all([
      mutations.updateProfile.mutateAsync(fullName),
      mutations.updateSettings.mutateAsync({
        theme: preference,
        daily_dsa_target_minutes: Number(dsaTargetMin),
        daily_productivity_target_minutes: Number(prodTargetMin),
        daily_question_target: Number(questionTarget),
        default_focus_minutes: Number(focusDefaultMin),
        preferred_study_days: studyDays,
      }),
    ]);
  };

  const toggleDay = (day: number) => {
    setStudyDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const exportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile,
      settings,
      categories,
      timeBlocks,
      tasks,
      planned,
      logs,
      dsaTopics,
      dsaSessions,
      reviews,
    };
    downloadFile(
      JSON.stringify(payload, null, 2),
      `stride-export-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json'
    );
  };

  const exportDsaCsv = () => {
    const header = 'date,session_type,duration_minutes,questions_completed,topics,notes\n';
    const rows = dsaSessions
      .map((s) => {
        const topics = s.topics.map((t) => t.name).join('; ');
        const safeNotes = `"${(s.notes || '').replace(/"/g, '""')}"`;
        return `${s.session_date},${s.session_type},${s.duration_minutes},${s.questions_completed},"${topics}",${safeNotes}`;
      })
      .join('\n');
    downloadFile(
      header + rows,
      `stride-dsa-sessions-${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv'
    );
  };

  const exportLogsCsv = () => {
    const catMap = Object.fromEntries(categories.map((c) => [c.id, c.name]));
    const header = 'date,title,category,duration_minutes,source,description\n';
    const rows = logs
      .map((l) => {
        const cat = l.category_id ? catMap[l.category_id] ?? '' : '';
        const title = `"${l.title.replace(/"/g, '""')}"`;
        const desc = `"${(l.description || '').replace(/"/g, '""')}"`;
        return `${l.date},${title},"${cat}",${l.duration_minutes},${l.source},${desc}`;
      })
      .join('\n');
    downloadFile(
      header + rows,
      `stride-activity-logs-${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv'
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Settings
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Configure study targets, custom categories, time blocks, and data exports.
        </p>
      </div>

      {/* Profile & Study Targets */}
      <Card>
        <CardHeader title="Profile & Targets" subtitle={user?.email ?? ''} />
        <CardBody>
          <form onSubmit={saveProfileAndTargets} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="set-name">Full Name</FieldLabel>
                <Input
                  id="set-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel htmlFor="set-theme">Theme</FieldLabel>
                <Select
                  id="set-theme"
                  value={preference}
                  onChange={(e) => setPreference(e.target.value as ThemePreference)}
                >
                  <option value="system">System default</option>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <FieldLabel htmlFor="set-dsa-min">Daily DSA Target (m)</FieldLabel>
                <Input
                  id="set-dsa-min"
                  type="number"
                  min={0}
                  max={1440}
                  value={dsaTargetMin}
                  onChange={(e) => setDsaTargetMin(Number(e.target.value))}
                />
              </div>
              <div>
                <FieldLabel htmlFor="set-prod-min">Productivity Target (m)</FieldLabel>
                <Input
                  id="set-prod-min"
                  type="number"
                  min={0}
                  max={1440}
                  value={prodTargetMin}
                  onChange={(e) => setProdTargetMin(Number(e.target.value))}
                />
              </div>
              <div>
                <FieldLabel htmlFor="set-q-target">Daily Question Target</FieldLabel>
                <Input
                  id="set-q-target"
                  type="number"
                  min={0}
                  max={100}
                  value={questionTarget}
                  onChange={(e) => setQuestionTarget(Number(e.target.value))}
                />
              </div>
              <div>
                <FieldLabel htmlFor="set-focus-min">Default Focus (m)</FieldLabel>
                <Input
                  id="set-focus-min"
                  type="number"
                  min={5}
                  max={240}
                  value={focusDefaultMin}
                  onChange={(e) => setFocusDefaultMin(Number(e.target.value))}
                />
              </div>
            </div>

            <div>
              <FieldLabel>Preferred Study Days</FieldLabel>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {WEEKDAYS.map((d) => {
                  const active = studyDays.includes(d.id);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => toggleDay(d.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                        active
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                loading={mutations.updateProfile.isPending || mutations.updateSettings.isPending}
              >
                Save Preferences
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      {/* Categories & Time Blocks */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Categories" subtitle="Organize planned and logged work" />
          <CardBody className="space-y-3">
            <ul className="space-y-1.5">
              {categories.map((c) => (
                <li
                  key={c.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-1.5 text-xs dark:border-slate-800"
                >
                  <span className="flex items-center gap-2 font-medium">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: c.color }}
                    />
                    {c.name}
                  </span>
                  {!c.is_system && (
                    <button
                      type="button"
                      onClick={() => mutations.deleteCategory.mutate(c.id)}
                      className="text-slate-400 hover:text-rose-600"
                      aria-label={`Delete ${c.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newCatName.trim()) return;
                await mutations.createCategory.mutateAsync({
                  name: newCatName,
                  color: newCatColor,
                });
                setNewCatName('');
              }}
              className="flex gap-2"
            >
              <Input
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="New category..."
                className="h-8 text-xs"
              />
              <input
                type="color"
                value={newCatColor}
                onChange={(e) => setNewCatColor(e.target.value)}
                className="h-8 w-10 cursor-pointer rounded border border-slate-200 bg-transparent p-0.5 dark:border-slate-700"
                aria-label="Category color"
              />
              <Button type="submit" size="sm" disabled={!newCatName.trim()}>
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </form>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Custom Time Blocks" subtitle="Customize daily planner intervals" />
          <CardBody className="space-y-3">
            <ul className="space-y-1.5">
              {timeBlocks.map((b) => (
                <li
                  key={b.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-1.5 text-xs dark:border-slate-800"
                >
                  <span className="font-medium">
                    {b.name}{' '}
                    <span className="text-slate-400">
                      ({b.start_time.slice(0, 5)} – {b.end_time.slice(0, 5)})
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => mutations.deleteTimeBlock.mutate(b.id)}
                    className="text-slate-400 hover:text-rose-600"
                    aria-label={`Delete ${b.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newBlockName.trim() || newBlockEnd <= newBlockStart) return;
                await mutations.createTimeBlock.mutateAsync({
                  name: newBlockName.trim(),
                  start_time: newBlockStart,
                  end_time: newBlockEnd,
                  color: '#4F46E5',
                });
                setNewBlockName('');
              }}
              className="grid grid-cols-1 gap-2 sm:grid-cols-4"
            >
              <Input
                value={newBlockName}
                onChange={(e) => setNewBlockName(e.target.value)}
                placeholder="Block name"
                className="h-8 text-xs sm:col-span-2"
              />
              <Input
                type="time"
                value={newBlockStart}
                onChange={(e) => setNewBlockStart(e.target.value)}
                className="h-8 text-xs"
              />
              <div className="flex gap-1">
                <Input
                  type="time"
                  value={newBlockEnd}
                  onChange={(e) => setNewBlockEnd(e.target.value)}
                  className="h-8 text-xs"
                />
                <Button type="submit" size="sm" disabled={!newBlockName.trim()}>
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </div>

      {/* DSA Topics */}
      <Card>
        <CardHeader title="DSA Topics" subtitle="Optional session tags" />
        <CardBody className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {dsaTopics.map((t) => (
              <span
                key={t.id}
                className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                {t.name}
                {!t.is_default && (
                  <button
                    type="button"
                    onClick={() => mutations.deleteDsaTopic.mutate(t.id)}
                    className="text-slate-400 hover:text-rose-600"
                    aria-label={`Remove topic ${t.name}`}
                  >
                    ×
                  </button>
                )}
              </span>
            ))}
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newTopicName.trim()) return;
              await mutations.createDsaTopic.mutateAsync(newTopicName);
              setNewTopicName('');
            }}
            className="flex max-w-sm gap-2"
          >
            <Input
              value={newTopicName}
              onChange={(e) => setNewTopicName(e.target.value)}
              placeholder="Add custom DSA topic..."
              className="h-8 text-xs"
            />
            <Button type="submit" size="sm" disabled={!newTopicName.trim()}>
              <Plus className="h-3.5 w-3.5" /> Add
            </Button>
          </form>
        </CardBody>
      </Card>

      {/* Data Export, Migration & Account */}
      <Card>
        <CardHeader title="Data & Account" subtitle="Export, migrate legacy data, or sign out" />
        <CardBody className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={exportJson}>
              <Download className="h-3.5 w-3.5" /> Export JSON
            </Button>
            <Button variant="outline" size="sm" onClick={exportLogsCsv}>
              <Download className="h-3.5 w-3.5" /> Activity CSV
            </Button>
            <Button variant="outline" size="sm" onClick={exportDsaCsv}>
              <Download className="h-3.5 w-3.5" /> DSA Sessions CSV
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setMigrationOpen(true)}>
              <DatabaseBackup className="h-3.5 w-3.5" /> Migrate Legacy Data
            </Button>
          </div>
          <Button variant="danger" size="sm" onClick={() => void signOut()}>
            Sign Out
          </Button>
        </CardBody>
      </Card>

      <MigrationModal
        open={migrationOpen}
        onClose={() => setMigrationOpen(false)}
        categories={categories}
        timeBlocks={timeBlocks}
      />
    </div>
  );
}

function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
