import { useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useStrideMutations } from '@/hooks/useStrideData';
import type { Priority } from '@/types/domain';

export function PrioritiesCard({
  date,
  priorities,
}: {
  date: string;
  priorities: Priority[];
}) {
  const mutations = useStrideMutations();
  const [newTitle, setNewTitle] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  const sorted = [...priorities]
    .filter((p) => p.date === date)
    .sort((a, b) => a.position - b.position);

  const completedCount = sorted.filter((p) => p.is_completed).length;
  const canAdd = sorted.length < 3;

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed || !canAdd) return;
    const nextPos = sorted.length > 0 ? Math.min(3, Math.max(...sorted.map((p) => p.position)) + 1) : 1;
    await mutations.createPriority.mutateAsync({ date, title: trimmed, position: nextPos });
    setNewTitle('');
  };

  const handleSaveEdit = async (id: string) => {
    const trimmed = editingTitle.trim();
    if (!trimmed) return;
    await mutations.updatePriority.mutateAsync({ id, patch: { title: trimmed } });
    setEditingId(null);
  };

  const handleSwap = async (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= sorted.length) return;
    const a = sorted[idx];
    const b = sorted[targetIdx];
    await Promise.all([
      mutations.updatePriority.mutateAsync({ id: a.id, patch: { position: b.position } }),
      mutations.updatePriority.mutateAsync({ id: b.id, patch: { position: a.position } }),
    ]);
  };

  return (
    <Card>
      <CardHeader
        title="Daily Priorities"
        subtitle="Top 3 focus items for the day"
        action={
          <Badge tone={completedCount === sorted.length && sorted.length > 0 ? 'emerald' : 'amber'}>
            {completedCount}/{sorted.length} · max 3
          </Badge>
        }
      />
      <CardBody className="space-y-3">
        {sorted.length === 0 ? (
          <p className="py-3 text-xs text-slate-500 dark:text-slate-400">
            Define up to 3 high-impact priorities for this day.
          </p>
        ) : (
          <ul className="space-y-2">
            {sorted.map((item, idx) => (
              <li
                key={item.id}
                className="group flex items-center gap-2.5 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/50"
              >
                <button
                  type="button"
                  onClick={() =>
                    mutations.updatePriority.mutate({
                      id: item.id,
                      patch: {
                        is_completed: !item.is_completed,
                        completed_at: !item.is_completed ? new Date().toISOString() : null,
                      },
                    })
                  }
                  aria-label={`Mark priority "${item.title}" ${item.is_completed ? 'incomplete' : 'complete'}`}
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer ${
                    item.is_completed
                      ? 'border-amber-600 bg-amber-600 text-white'
                      : 'border-slate-300 dark:border-slate-600'
                  }`}
                >
                  {item.is_completed && <Check className="h-3 w-3" />}
                </button>

                {editingId === item.id ? (
                  <div className="flex flex-1 items-center gap-1.5">
                    <Input
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void handleSaveEdit(item.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      className="h-7 py-1 text-xs"
                      autoFocus
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => void handleSaveEdit(item.id)}
                      aria-label="Save priority"
                    >
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => setEditingId(null)}
                      aria-label="Cancel edit"
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ) : (
                  <>
                    <span
                      className={`flex-1 text-sm ${
                        item.is_completed
                          ? 'text-slate-400 line-through dark:text-slate-500'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {item.title}
                    </span>

                    <div className="flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => void handleSwap(idx, -1)}
                        className="rounded p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 dark:hover:text-slate-200"
                        aria-label="Move priority up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === sorted.length - 1}
                        onClick={() => void handleSwap(idx, 1)}
                        className="rounded p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 dark:hover:text-slate-200"
                        aria-label="Move priority down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(item.id);
                          setEditingTitle(item.title);
                        }}
                        className="rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        aria-label="Edit priority"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => mutations.deletePriority.mutate(item.id)}
                        className="rounded p-1 text-slate-400 hover:text-rose-600"
                        aria-label="Delete priority"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}

        {canAdd && (
          <form onSubmit={handleAdd} className="flex gap-2">
            <Input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Add priority..."
              className="h-8 text-xs"
              aria-label="New priority title"
            />
            <Button
              type="submit"
              size="sm"
              loading={mutations.createPriority.isPending}
              disabled={!newTitle.trim()}
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </Button>
          </form>
        )}
      </CardBody>
    </Card>
  );
}
