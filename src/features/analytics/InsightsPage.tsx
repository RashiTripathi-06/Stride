import { useMemo, useState } from 'react';
import { eachDayOfInterval, format, subDays } from 'date-fns';
import { BarChart3 } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSkeleton } from '@/components/ui/Skeleton';
import { computeDsaMetrics } from '@/features/dsa/dsaAnalytics';
import { useStrideQueries } from '@/hooks/useStrideData';
import {
  calculateStreak,
  computeOverlapFreeMinutes,
  formatMinutes,
  parseLocalDate,
  todayISO,
} from '@/lib/utils/date';

type RangeDays = 7 | 30 | 90;

export function InsightsPage() {
  const { isLoading, logs, planned, tasks, categories, dsaSessions, focusSessions } =
    useStrideQueries();
  const [rangeDays, setRangeDays] = useState<RangeDays>(30);

  const today = todayISO();
  const startDate = useMemo(
    () => format(subDays(parseLocalDate(today), rangeDays - 1), 'yyyy-MM-dd'),
    [today, rangeDays]
  );

  const rangeLogs = useMemo(
    () => logs.filter((l) => l.date >= startDate && l.date <= today),
    [logs, startDate, today]
  );
  const rangePlanned = useMemo(
    () => planned.filter((p) => p.date >= startDate && p.date <= today && p.status !== 'cancelled'),
    [planned, startDate, today]
  );
  const rangeDsa = useMemo(
    () => dsaSessions.filter((s) => s.session_date >= startDate && s.session_date <= today),
    [dsaSessions, startDate, today]
  );

  const totalTrackedMin = useMemo(() => computeOverlapFreeMinutes(rangeLogs), [rangeLogs]);
  const totalPlannedMin = useMemo(
    () => rangePlanned.reduce((s, p) => s + p.expected_duration_minutes, 0),
    [rangePlanned]
  );
  const dsaMetrics = useMemo(() => computeDsaMetrics(rangeDsa, today), [rangeDsa, today]);

  const activeDates = useMemo(() => new Set(logs.map((l) => l.date)), [logs]);
  const streak = useMemo(() => calculateStreak(activeDates, today), [activeDates, today]);

  const tasksCompleted = tasks.filter(
    (t) => t.status === 'completed' && (!t.due_date || (t.due_date >= startDate && t.due_date <= today))
  ).length;

  const dailySeries = useMemo(() => {
    const days = eachDayOfInterval({
      start: parseLocalDate(startDate),
      end: parseLocalDate(today),
    });
    return days.map((d) => {
      const iso = format(d, 'yyyy-MM-dd');
      const dLogs = rangeLogs.filter((l) => l.date === iso);
      const dDsa = rangeDsa.filter((s) => s.session_date === iso);
      const dPlan = rangePlanned.filter((p) => p.date === iso);
      return {
        date: format(d, rangeDays === 7 ? 'EEE' : 'MMM d'),
        trackedMin: computeOverlapFreeMinutes(dLogs),
        plannedMin: dPlan.reduce((s, p) => s + p.expected_duration_minutes, 0),
        dsaMin: dDsa.reduce((s, x) => s + x.duration_minutes, 0),
        questions: dDsa.reduce((s, x) => s + x.questions_completed, 0),
      };
    });
  }, [startDate, today, rangeDays, rangeLogs, rangeDsa, rangePlanned]);

  const categoryPie = useMemo(() => {
    const catMap = new Map(categories.map((c) => [c.id, c]));
    const grouped = new Map<string, { name: string; color: string; logs: typeof rangeLogs }>();
    for (const l of rangeLogs) {
      const key = l.category_id ?? 'uncategorized';
      if (!grouped.has(key)) {
        const cat = l.category_id ? catMap.get(l.category_id) : null;
        grouped.set(key, {
          name: cat?.name ?? 'Uncategorized',
          color: cat?.color ?? '#64748B',
          logs: [],
        });
      }
      grouped.get(key)!.logs.push(l);
    }
    return Array.from(grouped.values())
      .map((g) => ({
        name: g.name,
        color: g.color,
        minutes: computeOverlapFreeMinutes(g.logs),
      }))
      .filter((x) => x.minutes > 0)
      .sort((a, b) => b.minutes - a.minutes);
  }, [rangeLogs, categories]);

  if (isLoading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Insights &amp; Analytics
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Real metrics derived exclusively from your logged sessions, tasks, and DSA records.
          </p>
        </div>

        <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs dark:bg-slate-800">
          {(
            [
              [7, '7 days'],
              [30, '30 days'],
              [90, '90 days'],
            ] as const
          ).map(([days, label]) => (
            <button
              key={days}
              type="button"
              onClick={() => setRangeDays(days)}
              className={`rounded-md px-3 py-1.5 font-medium cursor-pointer ${
                rangeDays === days
                  ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <KpiCard label="Tracked Time" value={formatMinutes(totalTrackedMin)} sub={`Planned ${formatMinutes(totalPlannedMin)}`} />
        <KpiCard label="DSA Study Time" value={formatMinutes(dsaMetrics.totalMinutes)} sub={`${dsaMetrics.totalSessions} sessions`} />
        <KpiCard label="DSA Questions" value={String(dsaMetrics.totalQuestions)} sub={`${dsaMetrics.avgQuestionsPerSession} avg / session`} />
        <KpiCard label="Consistency" value={`${streak}d streak`} sub={`${activeDates.size} total active days`} />
        <KpiCard label="Tasks Completed" value={String(tasksCompleted)} sub={`In last ${rangeDays} days`} />
        <KpiCard label="Focus Sessions" value={String(focusSessions.length)} sub="Recorded timer runs" />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Daily Productivity Trend"
            subtitle="Planned vs. overlap-free tracked minutes"
          />
          <CardBody className="h-72">
            {rangeLogs.length === 0 && rangePlanned.length === 0 ? (
              <EmptyState
                icon={<BarChart3 className="h-5 w-5" />}
                title="No activity data yet"
                description="Log activities or plan your day to visualize daily time trends."
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} unit="m" />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="plannedMin"
                    name="Planned (min)"
                    stroke="#94A3B8"
                    fill="#E2E8F0"
                    fillOpacity={0.4}
                  />
                  <Area
                    type="monotone"
                    dataKey="trackedMin"
                    name="Tracked (min)"
                    stroke="#4F46E5"
                    fill="#4F46E5"
                    fillOpacity={0.2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Category Allocation"
            subtitle="Where your tracked minutes were spent"
          />
          <CardBody className="h-72">
            {categoryPie.length === 0 ? (
              <EmptyState
                title="No categorized logs yet"
                description="Assign categories when logging activities to see time distribution."
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center sm:flex-row">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryPie}
                      dataKey="minutes"
                      nameKey="name"
                      innerRadius={50}
                      outerRadius={85}
                      paddingAngle={2}
                    >
                      {categoryPie.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => [`${v} min`, 'Tracked']} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="w-full space-y-1.5 sm:w-44">
                  {categoryPie.slice(0, 6).map((c) => (
                    <div key={c.name} className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 truncate">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: c.color }}
                        />
                        <span className="truncate">{c.name}</span>
                      </span>
                      <span className="font-medium text-slate-500">{formatMinutes(c.minutes)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      {/* Charts Row 2: DSA */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="DSA Study Minutes"
            subtitle="Daily DSA preparation trend"
          />
          <CardBody className="h-72">
            {rangeDsa.length === 0 ? (
              <EmptyState
                title="No DSA sessions in this range"
                description="Record DSA study sessions to track daily preparation volume."
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} unit="m" />
                  <Tooltip />
                  <Bar dataKey="dsaMin" name="DSA Minutes" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Questions Completed"
            subtitle="Manually recorded questions per day"
          />
          <CardBody className="h-72">
            {rangeDsa.length === 0 ? (
              <EmptyState
                title="No question records yet"
                description="Questions completed per session will appear here."
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip />
                  <Bar
                    dataKey="questions"
                    name="Questions Completed"
                    fill="#0D9488"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

function KpiCard({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <Card>
      <CardBody className="p-3.5">
        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</p>
        <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">{value}</p>
        <p className="mt-0.5 text-[11px] text-slate-400">{sub}</p>
      </CardBody>
    </Card>
  );
}
