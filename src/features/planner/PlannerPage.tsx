import { useMemo, useState, type FormEvent } from 'react';
import { format } from 'date-fns';
import { CalendarDays, ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { FieldLabel, Input, Select, Textarea } from '@/components/ui/Input';
import { PageSkeleton } from '@/components/ui/Skeleton';
import { useStrideMutations, useStrideQueries } from '@/hooks/useStrideData';
import { formatMinutes, getWeekDateRange, parseLocalDate, shiftDate, todayISO } from '@/lib/utils/date';
import type { PlannedActivityStatus } from '@/types/database';
import type { Category, PlannedActivity, Task, TimeBlock } from '@/types/domain';

export function PlannerPage() {
  const { isLoading, planned, categories, timeBlocks, tasks } = useStrideQueries();
  const mutations = useStrideMutations();

  const [view, setView] = useState<'daily' | 'weekly'>('daily');
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<PlannedActivity | null>(null);
  const [defaultBlockId, setDefaultBlockId] = useState<string>('');

  const week = useMemo(() => getWeekDateRange(selectedDate), [selectedDate]);
  const catMap = Object.fromEntries(categories.map((c) => [c.id, c]));

  const dayPlanned = useMemo(
    () => planned.filter((p) => p.date === selectedDate),
    [planned, selectedDate]
  );

  if (isLoading) return <PageSkeleton />;

  const openNew = (blockId = '') => {
    setEditingActivity(null);
    setDefaultBlockId(blockId);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Planner
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Schedule time-blocked activities and link optional tasks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs dark:bg-slate-800">
            {(['daily', 'weekly'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setView(mode)}
                className={`rounded-md px-3 py-1.5 font-medium capitalize transition-colors cursor-pointer ${
                  view === mode
                    ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <div className="flex items-center rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-800 dark:bg-slate-900">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSelectedDate((d) => shiftDate(d, view === 'weekly' ? -7 : -1))}
              aria-label="Previous"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedDate(todayISO())}
              className="text-xs"
            >
              Today
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSelectedDate((d) => shiftDate(d, view === 'weekly' ? 7 : 1))}
              aria-label="Next"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <Button size="sm" onClick={() => openNew()}>
            <Plus className="h-3.5 w-3.5" /> Plan Activity
          </Button>
        </div>
      </div>

      {view === 'daily' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {format(parseLocalDate(selectedDate), 'EEEE, MMMM d, yyyy')}
            </h2>
            <span className="text-xs text-slate-500">
              Total planned:{' '}
              {formatMinutes(
                dayPlanned.reduce(
                  (s, p) => s + (p.status === 'cancelled' ? 0 : p.expected_duration_minutes),
                  0
                )
              )}
            </span>
          </div>

          {timeBlocks.map((block) => {
            const blockItems = dayPlanned.filter((p) => p.time_block_id === block.id);
            return (
              <Card key={block.id}>
                <CardHeader
                  title={block.name}
                  subtitle={`${block.start_time.slice(0, 5)} – ${block.end_time.slice(0, 5)}`}
                  action={
                    <Button variant="outline" size="sm" onClick={() => openNew(block.id)}>
                      <Plus className="h-3.5 w-3.5" /> Add
                    </Button>
                  }
                />
                <CardBody>
                  {blockItems.length === 0 ? (
                    <p className="text-xs text-slate-400">No activities in this block.</p>
                  ) : (
                    <ul className="space-y-2">
                      {blockItems.map((item) => (
                        <PlannedActivityRow
                          key={item.id}
                          item={item}
                          category={item.category_id ? catMap[item.category_id] : undefined}
                          onEdit={() => {
                            setEditingActivity(item);
                            setModalOpen(true);
                          }}
                          onStatusChange={(status) =>
                            mutations.updatePlanned.mutate({ id: item.id, patch: { status } })
                          }
                          onDelete={() => mutations.deletePlanned.mutate(item.id)}
                        />
                      ))}
                    </ul>
                  )}
                </CardBody>
              </Card>
            );
          })}

          {dayPlanned.some((p) => !p.time_block_id) && (
            <Card>
              <CardHeader title="Unassigned / Custom Time" />
              <CardBody>
                <ul className="space-y-2">
                  {dayPlanned
                    .filter((p) => !p.time_block_id)
                    .map((item) => (
                      <PlannedActivityRow
                        key={item.id}
                        item={item}
                        category={item.category_id ? catMap[item.category_id] : undefined}
                        onEdit={() => {
                          setEditingActivity(item);
                          setModalOpen(true);
                        }}
                        onStatusChange={(status) =>
                          mutations.updatePlanned.mutate({ id: item.id, patch: { status } })
                        }
                        onDelete={() => mutations.deletePlanned.mutate(item.id)}
                      />
                    ))}
                </ul>
              </CardBody>
            </Card>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Week of {format(parseLocalDate(week.start), 'MMM d')} –{' '}
              {format(parseLocalDate(week.end), 'MMM d, yyyy')}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
            {week.days.map((day) => {
              const items = planned.filter((p) => p.date === day);
              const totalMin = items.reduce(
                (s, p) => s + (p.status === 'cancelled' ? 0 : p.expected_duration_minutes),
                0
              );
              const isSelected = day === selectedDate;
              return (
                <Card
                  key={day}
                  className={isSelected ? 'ring-2 ring-indigo-500' : ''}
                >
                  <div
                    onClick={() => {
                      setSelectedDate(day);
                      setView('daily');
                    }}
                    className="cursor-pointer border-b border-slate-100 px-3 py-2.5 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40"
                  >
                    <p className="text-[11px] font-medium uppercase text-slate-400">
                      {format(parseLocalDate(day), 'EEE')}
                    </p>
                    <div className="flex items-baseline justify-between">
                      <p className="text-sm font-semibold">{format(parseLocalDate(day), 'd')}</p>
                      <span className="text-[11px] text-slate-500">{formatMinutes(totalMin)}</span>
                    </div>
                  </div>
                  <div className="space-y-1.5 p-2.5">
                    {items.length === 0 ? (
                      <p className="text-[11px] text-slate-400">Empty</p>
                    ) : (
                      items.map((item) => {
                        const cat = item.category_id ? catMap[item.category_id] : null;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setEditingActivity(item);
                              setModalOpen(true);
                            }}
                            className="w-full rounded-md border border-slate-100 bg-slate-50 px-2 py-1.5 text-left text-xs hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60 cursor-pointer"
                          >
                            <p className="truncate font-medium text-slate-800 dark:text-slate-200">
                              {item.title}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {formatMinutes(item.expected_duration_minutes)}
                              {cat ? ` · ${cat.name}` : ''}
                            </p>
                          </button>
                        );
                      })
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {dayPlanned.length === 0 && view === 'daily' && timeBlocks.length === 0 && (
        <EmptyState
          icon={<CalendarDays className="h-5 w-5" />}
          title="No time blocks configured"
          description="Create custom time blocks in Settings or plan an activity directly."
        />
      )}

      {modalOpen && (
        <PlannedActivityModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          date={selectedDate}
          categories={categories}
          timeBlocks={timeBlocks}
          tasks={tasks}
          initialActivity={editingActivity}
          defaultBlockId={defaultBlockId}
        />
      )}
    </div>
  );
}

function PlannedActivityRow({
  item,
  category,
  onEdit,
  onStatusChange,
  onDelete,
}: {
  item: PlannedActivity;
  category?: Category;
  onEdit: () => void;
  onStatusChange: (status: PlannedActivityStatus) => void;
  onDelete: () => void;
}) {
  return (
    <li className="flex flex-col gap-2 rounded-lg border border-slate-100 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: category?.color ?? '#64748B' }}
          />
          <p
            className={`truncate text-sm font-medium ${
              item.status === 'completed'
                ? 'text-slate-400 line-through'
                : 'text-slate-800 dark:text-slate-200'
            }`}
          >
            {item.title}
          </p>
          {item.is_dsa && <Badge tone="indigo">DSA</Badge>}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
          {item.start_time && item.end_time && (
            <span>
              {item.start_time.slice(0, 5)} – {item.end_time.slice(0, 5)}
            </span>
          )}
          <span>{formatMinutes(item.expected_duration_minutes)}</span>
          {category && <span>{category.name}</span>}
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <Select
          value={item.status}
          onChange={(e) => onStatusChange(e.target.value as PlannedActivityStatus)}
          className="h-7 w-28 py-0 text-xs"
          aria-label="Activity status"
        >
          <option value="planned">Planned</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="partial">Partial</option>
          <option value="cancelled">Cancelled</option>
        </Select>
        <Button variant="ghost" size="icon" onClick={onEdit} aria-label="Edit planned activity">
          <Pencil className="h-3.5 w-3.5" />
        </Button>
        <Button variant="ghost" size="icon" onClick={onDelete} aria-label="Delete planned activity">
          <Trash2 className="h-3.5 w-3.5 text-rose-500" />
        </Button>
      </div>
    </li>
  );
}

function PlannedActivityModal({
  open,
  onClose,
  date,
  categories,
  timeBlocks,
  tasks,
  initialActivity,
  defaultBlockId,
}: {
  open: boolean;
  onClose: () => void;
  date: string;
  categories: Category[];
  timeBlocks: TimeBlock[];
  tasks: Task[];
  initialActivity: PlannedActivity | null;
  defaultBlockId: string;
}) {
  const mutations = useStrideMutations();
  const [actDate, setActDate] = useState(initialActivity?.date ?? date);
  const [title, setTitle] = useState(initialActivity?.title ?? '');
  const [description, setDescription] = useState(initialActivity?.description ?? '');
  const [categoryId, setCategoryId] = useState(initialActivity?.category_id ?? '');
  const [blockId, setBlockId] = useState(initialActivity?.time_block_id ?? defaultBlockId);
  const [taskId, setTaskId] = useState(initialActivity?.task_id ?? '');
  const [startTime, setStartTime] = useState(initialActivity?.start_time?.slice(0, 5) ?? '');
  const [endTime, setEndTime] = useState(initialActivity?.end_time?.slice(0, 5) ?? '');
  const [duration, setDuration] = useState(initialActivity?.expected_duration_minutes ?? 60);
  const [isDsa, setIsDsa] = useState(initialActivity?.is_dsa ?? false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (startTime && endTime && endTime < startTime) return;

    const payload = {
      date: actDate,
      title: title.trim(),
      description: description.trim(),
      category_id: categoryId || null,
      time_block_id: blockId || null,
      task_id: taskId || null,
      start_time: startTime || null,
      end_time: endTime || null,
      expected_duration_minutes: Math.max(0, Number(duration) || 0),
      is_dsa: isDsa,
    };

    if (initialActivity) {
      await mutations.updatePlanned.mutateAsync({ id: initialActivity.id, patch: payload });
    } else {
      await mutations.createPlanned.mutateAsync({ ...payload, status: 'planned' });
    }
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={initialActivity ? 'Edit Planned Activity' : 'Plan Activity'}
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <FieldLabel htmlFor="plan-title">Title</FieldLabel>
          <Input
            id="plan-title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Sliding Window Practice"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel htmlFor="plan-date">Date</FieldLabel>
            <Input
              id="plan-date"
              type="date"
              required
              value={actDate}
              onChange={(e) => setActDate(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel htmlFor="plan-dur">Expected Duration (min)</FieldLabel>
            <Input
              id="plan-dur"
              type="number"
              min={0}
              max={1440}
              required
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel htmlFor="plan-start" hint="Optional">
              Start Time
            </FieldLabel>
            <Input
              id="plan-start"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel htmlFor="plan-end" hint="Optional">
              End Time
            </FieldLabel>
            <Input
              id="plan-end"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel htmlFor="plan-cat">Category</FieldLabel>
            <Select
              id="plan-cat"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="">None</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="plan-block">Time Block</FieldLabel>
            <Select
              id="plan-block"
              value={blockId}
              onChange={(e) => setBlockId(e.target.value)}
            >
              <option value="">None</option>
              {timeBlocks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div>
          <FieldLabel htmlFor="plan-task" hint="Optional">
            Associate with Task
          </FieldLabel>
          <Select id="plan-task" value={taskId} onChange={(e) => setTaskId(e.target.value)}>
            <option value="">None</option>
            {tasks
              .filter((t) => t.status !== 'completed')
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
          </Select>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={isDsa}
            onChange={(e) => setIsDsa(e.target.checked)}
            className="h-3.5 w-3.5 rounded accent-indigo-600"
          />
          Counts toward planned DSA preparation
        </label>

        <div>
          <FieldLabel htmlFor="plan-desc" hint="Optional">
            Description
          </FieldLabel>
          <Textarea
            id="plan-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            loading={mutations.createPlanned.isPending || mutations.updatePlanned.isPending}
          >
            {initialActivity ? 'Save Changes' : 'Add to Plan'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
