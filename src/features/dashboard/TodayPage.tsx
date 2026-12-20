import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Plus,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { PageSkeleton } from '@/components/ui/Skeleton';
import { DsaSessionModal } from '@/features/dsa/DsaSessionModal';
import { FocusTimerCard } from '@/features/focus/FocusTimerCard';
import { QuickLogModal } from '@/features/productivity/QuickLogModal';
import { TasksCard } from '@/features/tasks/TasksCard';
import { useStrideMutations, useStrideQueries } from '@/hooks/useStrideData';
import {
  computeOverlapFreeMinutes,
  formatMinutes,
  parseLocalDate,
  shiftDate,
  todayISO,
} from '@/lib/utils/date';
import { DSA_SESSION_TYPE_MAP } from '@/types/domain';
import { DailyReflectionCard } from './DailyReflectionCard';
import { PrioritiesCard } from './PrioritiesCard';

export function TodayPage() {
  const {
    isLoading,
    profile,
    settings,
    categories,
    timeBlocks,
    priorities,
    tasks,
    planned,
    logs,
    dsaTopics,
    dsaSessions,
    reviews,
  } = useStrideQueries();
  const mutations = useStrideMutations();

  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [dsaModalOpen, setDsaModalOpen] = useState(false);

  const isToday = selectedDate === todayISO();
  const dayDate = parseLocalDate(selectedDate);
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = profile?.full_name?.trim().split(' ')[0] || 'there';

  const dayPlanned = useMemo(
    () => planned.filter((p) => p.date === selectedDate),
    [planned, selectedDate]
  );
  const dayLogs = useMemo(
    () => logs.filter((l) => l.date === selectedDate),
    [logs, selectedDate]
  );
  const dayDsaSessions = useMemo(
    () => dsaSessions.filter((s) => s.session_date === selectedDate),
    [dsaSessions, selectedDate]
  );
  const dayReview = useMemo(
    () => reviews.find((r) => r.date === selectedDate) ?? null,
    [reviews, selectedDate]
  );

  const totalPlannedMinutes = dayPlanned.reduce(
    (sum, item) => sum + (item.status === 'cancelled' ? 0 : item.expected_duration_minutes),
    0
  );
  const totalActualMinutes = computeOverlapFreeMinutes(dayLogs);
  const dsaMinutesToday = dayDsaSessions.reduce((sum, s) => sum + s.duration_minutes, 0);
  const dsaQuestionsToday = dayDsaSessions.reduce((sum, s) => sum + s.questions_completed, 0);
  const dsaTarget = settings?.daily_dsa_target_minutes ?? 90;

  const catMap = Object.fromEntries(categories.map((c) => [c.id, c]));

  if (isLoading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
            {format(dayDate, 'EEEE, MMMM d, yyyy')}
          </p>
          <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            {isToday ? `${greeting}, ${firstName}` : format(dayDate, 'MMMM d')}
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Planned {formatMinutes(totalPlannedMinutes)} · Tracked {formatMinutes(totalActualMinutes)} · DSA{' '}
            {formatMinutes(dsaMinutesToday)} ({dsaQuestionsToday} Qs)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-800 dark:bg-slate-900">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSelectedDate((d) => shiftDate(d, -1))}
              aria-label="Previous day"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            {!isToday && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedDate(todayISO())}
                className="text-xs"
              >
                Today
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSelectedDate((d) => shiftDate(d, 1))}
              aria-label="Next day"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <Button variant="outline" size="sm" onClick={() => setLogModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Quick Log
          </Button>
          <Button size="sm" onClick={() => setDsaModalOpen(true)}>
            <Code2 className="h-3.5 w-3.5" /> Log DSA
          </Button>
        </div>
      </div>

      {/* Row 1: Priorities & Tasks */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <PrioritiesCard date={selectedDate} priorities={priorities} />
        <TasksCard date={selectedDate} tasks={tasks} categories={categories} />
      </div>

      {/* Row 2: Focus Timer & DSA Overview */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <FocusTimerCard categories={categories} plannedActivities={dayPlanned} />
        </div>

        <Card className="lg:col-span-2">
          <CardHeader
            title="DSA Overview"
            subtitle={`Daily target: ${formatMinutes(dsaTarget)}`}
            action={
              <Badge tone={dsaMinutesToday >= dsaTarget ? 'emerald' : 'indigo'}>
                {Math.min(100, dsaTarget > 0 ? Math.round((dsaMinutesToday / dsaTarget) * 100) : 0)}%
              </Badge>
            }
          />
          <CardBody className="space-y-4">
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/60">
                <p className="text-lg font-semibold text-indigo-600 dark:text-indigo-400">
                  {formatMinutes(dsaMinutesToday)}
                </p>
                <p className="text-[11px] text-slate-500">Study time</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/60">
                <p className="text-lg font-semibold text-slate-900 dark:text-white">
                  {dsaQuestionsToday}
                </p>
                <p className="text-[11px] text-slate-500">Questions</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/60">
                <p className="text-lg font-semibold text-slate-900 dark:text-white">
                  {dayDsaSessions.length}
                </p>
                <p className="text-[11px] text-slate-500">Sessions</p>
              </div>
            </div>

            {dayDsaSessions.length > 0 ? (
              <div className="space-y-2 rounded-lg border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                    Latest: {DSA_SESSION_TYPE_MAP[dayDsaSessions[0].session_type].shortLabel}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {formatMinutes(dayDsaSessions[0].duration_minutes)} ·{' '}
                    {dayDsaSessions[0].questions_completed} Qs
                  </span>
                </div>
                {dayDsaSessions[0].notes && (
                  <p className="line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                    {dayDsaSessions[0].notes}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No DSA sessions logged for this day yet.
              </p>
            )}
          </CardBody>
        </Card>
      </div>

      {/* Row 3: Daily Schedule & Activity Logs */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Planned Schedule"
            subtitle={`${dayPlanned.length} planned · ${formatMinutes(totalPlannedMinutes)}`}
          />
          <CardBody>
            {dayPlanned.length === 0 ? (
              <p className="py-4 text-xs text-slate-500 dark:text-slate-400">
                No activities planned for this date. Add them from the Planner tab.
              </p>
            ) : (
              <ul className="space-y-2">
                {dayPlanned.map((item) => {
                  const cat = item.category_id ? catMap[item.category_id] : null;
                  const done = item.status === 'completed';
                  return (
                    <li
                      key={item.id}
                      className="flex items-center gap-3 rounded-lg border border-slate-100 px-3 py-2 dark:border-slate-800"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          mutations.updatePlanned.mutate({
                            id: item.id,
                            patch: { status: done ? 'planned' : 'completed' },
                          })
                        }
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border cursor-pointer ${
                          done
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                        aria-label={`Mark "${item.title}" ${done ? 'planned' : 'completed'}`}
                      >
                        {done && <CheckCircle2 className="h-3.5 w-3.5" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`truncate text-sm font-medium ${
                            done ? 'text-slate-400 line-through' : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {item.title}
                        </p>
                        <div className="flex items-center gap-2 text-[11px] text-slate-400">
                          {item.start_time && item.end_time && (
                            <span>
                              {item.start_time.slice(0, 5)} – {item.end_time.slice(0, 5)}
                            </span>
                          )}
                          <span>{formatMinutes(item.expected_duration_minutes)}</span>
                          {cat && <span style={{ color: cat.color }}>{cat.name}</span>}
                        </div>
                      </div>
                      <Badge
                        tone={
                          item.status === 'completed'
                            ? 'emerald'
                            : item.status === 'cancelled'
                              ? 'rose'
                              : 'neutral'
                        }
                      >
                        {item.status}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Logged Activity"
            subtitle={`${dayLogs.length} entries · ${formatMinutes(totalActualMinutes)} tracked`}
            action={
              <Button variant="ghost" size="sm" onClick={() => setLogModalOpen(true)}>
                <Plus className="h-3.5 w-3.5" /> Add
              </Button>
            }
          />
          <CardBody>
            {dayLogs.length === 0 ? (
              <p className="py-4 text-xs text-slate-500 dark:text-slate-400">
                No activity logged yet for this date.
              </p>
            ) : (
              <ul className="space-y-2">
                {dayLogs.map((log) => {
                  const cat = log.category_id ? catMap[log.category_id] : null;
                  return (
                    <li
                      key={log.id}
                      className="group flex items-center justify-between gap-3 rounded-lg border border-slate-100 px-3 py-2 dark:border-slate-800"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                          {log.title}
                        </p>
                        <div className="flex items-center gap-2 text-[11px] text-slate-400">
                          <span>{formatMinutes(log.duration_minutes)}</span>
                          {cat && <span style={{ color: cat.color }}>{cat.name}</span>}
                          <span className="capitalize">{log.source}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => mutations.deleteLog.mutate(log.id)}
                        className="rounded p-1 text-slate-400 opacity-100 hover:text-rose-600 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                        aria-label="Delete activity log"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>

      {/* Row 4: Optional Daily Reflection */}
      <DailyReflectionCard key={selectedDate} date={selectedDate} review={dayReview} />

      <QuickLogModal
        open={logModalOpen}
        onClose={() => setLogModalOpen(false)}
        date={selectedDate}
        categories={categories}
        timeBlocks={timeBlocks}
        plannedActivities={planned}
      />

      <DsaSessionModal
        open={dsaModalOpen}
        onClose={() => setDsaModalOpen(false)}
        topics={dsaTopics}
        defaultDate={selectedDate}
      />
    </div>
  );
}
