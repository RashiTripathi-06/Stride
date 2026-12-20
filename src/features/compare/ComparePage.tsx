import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { ChevronLeft, ChevronRight, GitCompareArrows } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSkeleton } from '@/components/ui/Skeleton';
import { useStrideQueries } from '@/hooks/useStrideData';
import { formatMinutes, getWeekDateRange, parseLocalDate, shiftDate, todayISO } from '@/lib/utils/date';
import { computeComparison } from './compareMath';

export function ComparePage() {
  const { isLoading, planned, logs, dsaSessions, tasks, categories } = useStrideQueries();
  const [mode, setMode] = useState<'daily' | 'weekly'>('daily');
  const [anchorDate, setAnchorDate] = useState(todayISO);

  const range = useMemo(() => {
    if (mode === 'daily') return { start: anchorDate, end: anchorDate };
    const w = getWeekDateRange(anchorDate);
    return { start: w.start, end: w.end };
  }, [mode, anchorDate]);

  const summary = useMemo(
    () =>
      computeComparison(
        range.start,
        range.end,
        planned,
        logs,
        dsaSessions,
        tasks,
        categories
      ),
    [range, planned, logs, dsaSessions, tasks, categories]
  );

  const rangePlanned = useMemo(
    () => planned.filter((p) => p.date >= range.start && p.date <= range.end),
    [planned, range]
  );

  if (isLoading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Compare: Planned vs Actual
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Inspect how your planned schedule and tasks align with actual tracked work.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs dark:bg-slate-800">
            {(['daily', 'weekly'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-md px-3 py-1.5 font-medium capitalize cursor-pointer ${
                  mode === m
                    ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="flex items-center rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-800 dark:bg-slate-900">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setAnchorDate((d) => shiftDate(d, mode === 'weekly' ? -7 : -1))}
              aria-label="Previous period"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="px-2 text-xs font-medium text-slate-700 dark:text-slate-300">
              {mode === 'daily'
                ? format(parseLocalDate(range.start), 'MMM d, yyyy')
                : `${format(parseLocalDate(range.start), 'MMM d')} – ${format(
                    parseLocalDate(range.end),
                    'MMM d'
                  )}`}
            </span>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setAnchorDate((d) => shiftDate(d, mode === 'weekly' ? 7 : 1))}
              aria-label="Next period"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Top Comparison Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <CompareStat
          label="Total Time"
          planned={formatMinutes(summary.plannedMinutes)}
          actual={formatMinutes(summary.actualMinutes)}
        />
        <CompareStat
          label="DSA Study Time"
          planned={formatMinutes(summary.plannedDsaMinutes)}
          actual={formatMinutes(summary.actualDsaMinutes)}
        />
        <CompareStat
          label="Planned Activities"
          planned={`${summary.plannedCount} active`}
          actual={`${summary.completedCount} done · ${summary.partialCount} partial`}
        />
        <CompareStat
          label="Tasks"
          planned={`${summary.tasksDueCount} due`}
          actual={`${summary.tasksCompletedCount} completed`}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Category Breakdown */}
        <Card>
          <CardHeader
            title="Category Allocation"
            subtitle="Planned vs. overlap-free actual minutes"
          />
          <CardBody>
            {summary.byCategory.length === 0 ? (
              <EmptyState
                icon={<GitCompareArrows className="h-5 w-5" />}
                title="No data for this period"
                description="Plan activities or log time to compare category allocation."
              />
            ) : (
              <div className="space-y-3">
                {summary.byCategory.map((c) => {
                  const max = Math.max(c.plannedMinutes, c.actualMinutes, 1);
                  return (
                    <div key={c.categoryId} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {c.name}
                        </span>
                        <span className="text-slate-500">
                          Plan {formatMinutes(c.plannedMinutes)} · Actual{' '}
                          {formatMinutes(c.actualMinutes)}
                        </span>
                      </div>
                      <div className="space-y-1">
                        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full opacity-40"
                            style={{
                              width: `${(c.plannedMinutes / max) * 100}%`,
                              backgroundColor: c.color,
                            }}
                          />
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${(c.actualMinutes / max) * 100}%`,
                              backgroundColor: c.color,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardBody>
        </Card>

        {/* Unplanned Activities */}
        <Card>
          <CardHeader
            title="Unplanned Work"
            subtitle={`${summary.unplannedLogs.length} entries · ${formatMinutes(
              summary.unplannedMinutes
            )} tracked`}
          />
          <CardBody>
            {summary.unplannedLogs.length === 0 ? (
              <p className="py-4 text-xs text-slate-500 dark:text-slate-400">
                No unplanned activity logs recorded in this period.
              </p>
            ) : (
              <ul className="space-y-2">
                {summary.unplannedLogs.map((log) => (
                  <li
                    key={log.id}
                    className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-xs dark:border-slate-800"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-slate-800 dark:text-slate-200">
                        {log.title}
                      </p>
                      <p className="text-[11px] text-slate-400">{log.date}</p>
                    </div>
                    <Badge tone="neutral">{formatMinutes(log.duration_minutes)}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>

      {/* Individual Planned Records */}
      <Card>
        <CardHeader
          title="Planned Activity Status"
          subtitle={`${summary.cancelledCount} cancelled activities excluded from planned totals`}
        />
        <CardBody>
          {rangePlanned.length === 0 ? (
            <p className="py-4 text-xs text-slate-500 dark:text-slate-400">
              No planned activities in this period.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-500 dark:border-slate-800">
                    <th className="py-2 pr-4 font-medium">Date</th>
                    <th className="py-2 pr-4 font-medium">Activity</th>
                    <th className="py-2 pr-4 font-medium">Expected</th>
                    <th className="py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rangePlanned.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2 pr-4 text-slate-500">{p.date}</td>
                      <td className="py-2 pr-4 font-medium text-slate-800 dark:text-slate-200">
                        {p.title}
                      </td>
                      <td className="py-2 pr-4">{formatMinutes(p.expected_duration_minutes)}</td>
                      <td className="py-2">
                        <Badge
                          tone={
                            p.status === 'completed'
                              ? 'emerald'
                              : p.status === 'partial'
                                ? 'amber'
                                : p.status === 'cancelled'
                                  ? 'rose'
                                  : 'neutral'
                          }
                        >
                          {p.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function CompareStat({
  label,
  planned,
  actual,
}: {
  label: string;
  planned: string;
  actual: string;
}) {
  return (
    <Card>
      <CardBody className="p-4">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
        <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">{actual}</p>
        <p className="mt-0.5 text-[11px] text-slate-400">Planned: {planned}</p>
      </CardBody>
    </Card>
  );
}
