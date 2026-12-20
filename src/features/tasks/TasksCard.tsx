import { useState, type FormEvent } from 'react';
import { Check, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { FieldLabel, Input, Select, Textarea } from '@/components/ui/Input';
import { useStrideMutations } from '@/hooks/useStrideData';
import type { TaskPriority, TaskStatus } from '@/types/database';
import type { Category, Task } from '@/types/domain';

type TaskFilter = 'today' | 'overdue' | 'pending' | 'completed';

export function TasksCard({
  date,
  tasks,
  categories,
}: {
  date: string;
  tasks: Task[];
  categories: Category[];
}) {
  const mutations = useStrideMutations();
  const [filter, setFilter] = useState<TaskFilter>('today');
  const [quickTitle, setQuickTitle] = useState('');
  const [editing, setEditing] = useState<Task | null>(null);

  const overdueTasks = tasks.filter(
    (t) => t.status !== 'completed' && t.status !== 'cancelled' && t.due_date && t.due_date < date
  );
  const dueTodayTasks = tasks.filter((t) => t.due_date === date);
  const pendingTasks = tasks.filter((t) => t.status === 'pending' || t.status === 'in_progress');
  const completedTasks = tasks.filter((t) => t.status === 'completed');

  const visibleTasks =
    filter === 'today'
      ? dueTodayTasks
      : filter === 'overdue'
        ? overdueTasks
        : filter === 'pending'
          ? pendingTasks
          : completedTasks;

  const catMap = Object.fromEntries(categories.map((c) => [c.id, c]));

  const handleQuickAdd = async (e: FormEvent) => {
    e.preventDefault();
    const title = quickTitle.trim();
    if (!title) return;
    await mutations.createTask.mutateAsync({
      title,
      due_date: date,
      priority: 'medium',
      status: 'pending',
    });
    setQuickTitle('');
  };

  const toggleDone = (task: Task) => {
    const nextCompleted = task.status !== 'completed';
    mutations.updateTask.mutate({
      id: task.id,
      patch: {
        status: nextCompleted ? 'completed' : 'pending',
        completed_at: nextCompleted ? new Date().toISOString() : null,
      },
    });
  };

  return (
    <Card>
      <CardHeader
        title="Tasks"
        subtitle={`${pendingTasks.length} pending · ${overdueTasks.length} overdue`}
        action={
          <div className="flex rounded-lg bg-slate-100 p-0.5 text-[11px] dark:bg-slate-800">
            {(
              [
                ['today', 'Today'],
                ['overdue', `Overdue${overdueTasks.length ? ` (${overdueTasks.length})` : ''}`],
                ['pending', 'Pending'],
                ['completed', 'Done'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-md px-2 py-1 font-medium transition-colors cursor-pointer ${
                  filter === key
                    ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        }
      />
      <CardBody className="space-y-3">
        {visibleTasks.length === 0 ? (
          <p className="py-3 text-xs text-slate-500 dark:text-slate-400">
            No tasks in this view.
          </p>
        ) : (
          <ul className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
            {visibleTasks.map((task) => {
              const cat = task.category_id ? catMap[task.category_id] : null;
              const isDone = task.status === 'completed';
              return (
                <li
                  key={task.id}
                  className="group flex items-start gap-2.5 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/50"
                >
                  <button
                    type="button"
                    onClick={() => toggleDone(task)}
                    aria-label={`Toggle task "${task.title}"`}
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer ${
                      isDone
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {isDone && <Check className="h-3 w-3" />}
                  </button>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm ${
                        isDone
                          ? 'text-slate-400 line-through dark:text-slate-500'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {task.title}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <Badge
                        tone={
                          task.priority === 'high'
                            ? 'rose'
                            : task.priority === 'medium'
                              ? 'amber'
                              : 'neutral'
                        }
                      >
                        {task.priority}
                      </Badge>
                      {cat && (
                        <span
                          className="inline-flex items-center gap-1 text-[11px] font-medium"
                          style={{ color: cat.color }}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: cat.color }}
                          />
                          {cat.name}
                        </span>
                      )}
                      {task.due_date && task.due_date < date && !isDone && (
                        <Badge tone="rose">Overdue ({task.due_date})</Badge>
                      )}
                      {task.scheduled_time && (
                        <span className="text-[11px] text-slate-400">
                          {task.scheduled_time.slice(0, 5)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => setEditing(task)}
                      className="rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      aria-label="Edit task"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => mutations.deleteTask.mutate(task.id)}
                      className="rounded p-1 text-slate-400 hover:text-rose-600"
                      aria-label="Delete task"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <form onSubmit={handleQuickAdd} className="flex gap-2">
          <Input
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder="Add task for today..."
            className="h-8 text-xs"
            aria-label="New task title"
          />
          <Button
            type="submit"
            size="sm"
            loading={mutations.createTask.isPending}
            disabled={!quickTitle.trim()}
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </Button>
        </form>
      </CardBody>

      {editing && (
        <TaskEditDialog
          task={editing}
          categories={categories}
          onClose={() => setEditing(null)}
        />
      )}
    </Card>
  );
}

function TaskEditDialog({
  task,
  categories,
  onClose,
}: {
  task: Task;
  categories: Category[];
  onClose: () => void;
}) {
  const mutations = useStrideMutations();
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description);
  const [priority, setPriority] = useState<TaskPriority>(task.priority);
  const [status, setStatus] = useState<TaskStatus>(task.status);
  const [dueDate, setDueDate] = useState(task.due_date ?? '');
  const [scheduledTime, setScheduledTime] = useState(task.scheduled_time?.slice(0, 5) ?? '');
  const [categoryId, setCategoryId] = useState(task.category_id ?? '');

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await mutations.updateTask.mutateAsync({
      id: task.id,
      patch: {
        title: title.trim(),
        description: description.trim(),
        priority,
        status,
        due_date: dueDate || null,
        scheduled_time: scheduledTime || null,
        category_id: categoryId || null,
        completed_at: status === 'completed' ? task.completed_at ?? new Date().toISOString() : null,
      },
    });
    onClose();
  };

  return (
    <Dialog open onClose={onClose} title="Edit Task">
      <form onSubmit={handleSave} className="space-y-3.5">
        <div>
          <FieldLabel htmlFor="edit-task-title">Title</FieldLabel>
          <Input
            id="edit-task-title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div>
          <FieldLabel htmlFor="edit-task-desc" hint="Optional">
            Description
          </FieldLabel>
          <Textarea
            id="edit-task-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel htmlFor="edit-task-prio">Priority</FieldLabel>
            <Select
              id="edit-task-prio"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="edit-task-status">Status</FieldLabel>
            <Select
              id="edit-task-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
            >
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </Select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel htmlFor="edit-task-due">Due Date</FieldLabel>
            <Input
              id="edit-task-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel htmlFor="edit-task-time" hint="Optional">
              Scheduled Time
            </FieldLabel>
            <Input
              id="edit-task-time"
              type="time"
              value={scheduledTime}
              onChange={(e) => setScheduledTime(e.target.value)}
            />
          </div>
        </div>
        <div>
          <FieldLabel htmlFor="edit-task-cat">Category</FieldLabel>
          <Select
            id="edit-task-cat"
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

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={mutations.updateTask.isPending}>
            Save Task
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
