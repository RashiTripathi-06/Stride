import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { FieldLabel, Input, Select, Textarea } from '@/components/ui/Input';
import { useStrideMutations } from '@/hooks/useStrideData';
import type { ActivityLog, Category, PlannedActivity, TimeBlock } from '@/types/domain';

export function QuickLogModal({
  open,
  onClose,
  date,
  categories,
  timeBlocks,
  plannedActivities,
  initialLog,
  initialPlannedId,
}: {
  open: boolean;
  onClose: () => void;
  date: string;
  categories: Category[];
  timeBlocks: TimeBlock[];
  plannedActivities: PlannedActivity[];
  initialLog?: ActivityLog | null;
  initialPlannedId?: string | null;
}) {
  const mutations = useStrideMutations();
  const [title, setTitle] = useState(initialLog?.title ?? '');
  const [categoryId, setCategoryId] = useState(initialLog?.category_id ?? '');
  const [timeBlockId, setTimeBlockId] = useState(initialLog?.time_block_id ?? '');
  const [plannedId, setPlannedId] = useState(
    initialLog?.planned_activity_id ?? initialPlannedId ?? ''
  );
  const [duration, setDuration] = useState(initialLog?.duration_minutes ?? 30);
  const [description, setDescription] = useState(initialLog?.description ?? '');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || duration <= 0) return;

    if (initialLog) {
      await mutations.updateLog.mutateAsync({
        id: initialLog.id,
        patch: {
          title: title.trim(),
          category_id: categoryId || null,
          time_block_id: timeBlockId || null,
          planned_activity_id: plannedId || null,
          duration_minutes: Math.max(1, Number(duration)),
          description: description.trim(),
        },
      });
    } else {
      await mutations.createLog.mutateAsync({
        date,
        title: title.trim(),
        category_id: categoryId || null,
        time_block_id: timeBlockId || null,
        planned_activity_id: plannedId || null,
        duration_minutes: Math.max(1, Number(duration)),
        description: description.trim(),
        source: 'manual',
      });
    }
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={initialLog ? 'Edit Activity Log' : 'Log Activity'}
      description={`Recording actual time for ${date}`}
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <FieldLabel htmlFor="log-title">Activity title</FieldLabel>
          <Input
            id="log-title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Operating Systems lecture notes"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="log-cat">Category</FieldLabel>
            <Select
              id="log-cat"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="">Uncategorized</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="log-dur">Duration (minutes)</FieldLabel>
            <Input
              id="log-dur"
              type="number"
              min={1}
              max={1440}
              required
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[15, 30, 45, 60, 90, 120].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setDuration(m)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                duration === m
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {m >= 60 ? `${m / 60}h` : `${m}m`}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="log-block" hint="Optional">
              Time Block
            </FieldLabel>
            <Select
              id="log-block"
              value={timeBlockId}
              onChange={(e) => setTimeBlockId(e.target.value)}
            >
              <option value="">None</option>
              {timeBlocks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="log-plan" hint="Optional">
              Planned Activity
            </FieldLabel>
            <Select
              id="log-plan"
              value={plannedId}
              onChange={(e) => setPlannedId(e.target.value)}
            >
              <option value="">Unplanned</option>
              {plannedActivities
                .filter((p) => p.date === date)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
            </Select>
          </div>
        </div>

        <div>
          <FieldLabel htmlFor="log-desc" hint="Optional">
            Notes
          </FieldLabel>
          <Textarea
            id="log-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief details..."
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            loading={mutations.createLog.isPending || mutations.updateLog.isPending}
          >
            {initialLog ? 'Save Changes' : 'Log Activity'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
