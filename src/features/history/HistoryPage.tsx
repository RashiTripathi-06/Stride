import { useMemo, useState } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  startOfMonth,
  subMonths,
} from 'date-fns';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Input, Select } from '@/components/ui/Input';
import { PageSkeleton } from '@/components/ui/Skeleton';
import { useStrideQueries } from '@/hooks/useStrideData';
import { computeOverlapFreeMinutes, formatMinutes, parseLocalDate, todayISO } from '@/lib/utils/date';
import { DSA_SESSION_TYPE_MAP } from '@/types/domain';

export function HistoryPage() {
  const {
    isLoading,
    logs,
    planned,
    priorities,
    tasks,
    dsaSessions,
    focusSessions,
    reviews,
    categories,
  } = useStrideQueries();

  const [monthCursor, setMonthCursor] = useState(() => startOfMonth(new Date()));
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const daysInMonth = useMemo(() => {
    return eachDayOfInterval({
      start: startOfMonth(monthCursor),
      end: endOfMonth(monthCursor),
    }).map((d) => format(d, 'yyyy-MM-dd'));
  }, [monthCursor]);

  const leadingBlanks = useMemo(() => {
    const dow = getDay(startOfMonth(monthCursor)); // 0=Sun..6=Sat
    return dow === 0 ? 6 : dow - 1; // Monday-first grid
  }, [monthCursor]);

  const dayStatsMap = useMemo(() => {
    const map = new Map<string, { minutes: number; dsaMinutes: number; questions: number }>();
    for (const d of daysInMonth) {
      const dLogs = logs.filter((l) => l.date === d);
      const dDsa = dsaSessions.filter((s) => s.session_date === d);
      map.set(d, {
        minutes: computeOverlapFreeMinutes(dLogs),
        dsaMinutes: dDsa.reduce((s, x) => s + x.duration_minutes, 0),
        questions: dDsa.reduce((s, x) => s + x.questions_completed, 0),
      });
    }
    return map;
  }, [daysInMonth, logs, dsaSessions]);

  const q = search.trim().toLowerCase();
  const matchesSearch = (text: string) => !q || text.toLowerCase().includes(q);

  const dayPlanned = planned.filter(
    (p) =>
      p.date === selectedDate &&
      (categoryFilter === 'all' || p.category_id === categoryFilter) &&
      matchesSearch(p.title)
  );
  const dayLogs = logs.filter(
    (l) =>
      l.date === selectedDate &&
      (categoryFilter === 'all' || l.category_id === categoryFilter) &&
      matchesSearch(`${l.title} ${l.description}`)
  );
  const dayPriorities = priorities.filter(
    (p) => p.date === selectedDate && matchesSearch(p.title)
  );
  const dayTasks = tasks.filter(
    (t) =>
      t.due_date === selectedDate &&
      (categoryFilter === 'all' || t.category_id === categoryFilter) &&
      matchesSearch(`${t.title} ${t.description}`)
  );
  const dayDsa = dsaSessions.filter(
    (s) => s.session_date === selectedDate && matchesSearch(s.notes)
  );
  const dayFocus = focusSessions.filter(
    (f) => f.started_at.slice(0, 10) === selectedDate && matchesSearch(f.label)
  );
  const dayReview = reviews.find((r) => r.date === selectedDate);

  if (isLoading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            History
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Select any date to inspect planned work, tracked logs, DSA notes, and reflections.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes or titles..."
              className="h-8 w-48 pl-8 text-xs"
            />
          </div>
          <Select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-8 w-36 text-xs"
            aria-label="Filter by category"
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        {/* Calendar */}
        <Card className="lg:col-span-2">
          <CardHeader
            title={format(monthCursor, 'MMMM yyyy')}
            action={
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setMonthCursor((m) => subMonths(m, 1))}
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setMonthCursor((m) => addMonths(m, 1))}
                  aria-label="Next month"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            }
          />
          <CardBody>
            <div className="mb-2 grid grid-cols-7 text-center text-[10px] font-medium uppercase text-slate-400">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: leadingBlanks }).map((_, i) => (
                <div key={`blank-${i}`} />
              ))}
              {daysInMonth.map((iso) => {
                const st = dayStatsMap.get(iso);
                const selected = iso === selectedDate;
                const hasActivity = (st?.minutes ?? 0) > 0 || (st?.dsaMinutes ?? 0) > 0;
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedDate(iso)}
                    className={`flex aspect-square flex-col items-center justify-center rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                      selected
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : hasActivity
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
                          : 'border-slate-100 bg-slate-50/70 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400'
                    }`}
                    title={`${iso}: ${formatMinutes(st?.minutes ?? 0)} tracked`}
                  >
                    <span>{format(parseLocalDate(iso), 'd')}</span>
                    {(st?.dsaMinutes ?? 0) > 0 && (
                      <span
                        className={`mt-0.5 h-1 w-1 rounded-full ${
                          selected ? 'bg-white' : 'bg-indigo-500'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </CardBody>
        </Card>

        {/* Daily Detail */}
        <div className="space-y-4 lg:col-span-3">
          <Card>
            <CardHeader
              title={format(parseLocalDate(selectedDate), 'EEEE, MMMM d, yyyy')}
              subtitle={`Tracked ${formatMinutes(
                computeOverlapFreeMinutes(dayLogs)
              )} · DSA ${dayDsa.length} sessions (${dayDsa.reduce(
                (s, x) => s + x.questions_completed,
                0
              )} Qs)`}
            />
            <CardBody className="space-y-5">
              {/* Priorities & Tasks */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Priorities ({dayPriorities.length})
                  </h3>
                  {dayPriorities.length === 0 ? (
                    <p className="text-xs text-slate-400">None recorded.</p>
                  ) : (
                    <ul className="space-y-1 text-xs">
                      {dayPriorities.map((p) => (
                        <li
                          key={p.id}
                          className={p.is_completed ? 'text-slate-400 line-through' : ''}
                        >
                          • {p.title}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div>
                  <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Tasks ({dayTasks.length})
                  </h3>
                  {dayTasks.length === 0 ? (
                    <p className="text-xs text-slate-400">None due on this date.</p>
                  ) : (
                    <ul className="space-y-1 text-xs">
                      {dayTasks.map((t) => (
                        <li
                          key={t.id}
                          className={t.status === 'completed' ? 'text-slate-400 line-through' : ''}
                        >
                          • {t.title}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* Planned vs Logged */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Planned ({dayPlanned.length})
                  </h3>
                  {dayPlanned.length === 0 ? (
                    <p className="text-xs text-slate-400">No planned activities.</p>
                  ) : (
                    <ul className="space-y-1.5 text-xs">
                      {dayPlanned.map((p) => (
                        <li key={p.id} className="flex items-center justify-between gap-2">
                          <span className="truncate">{p.title}</span>
                          <Badge tone="neutral">{p.status}</Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div>
                  <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Logged Activity ({dayLogs.length})
                  </h3>
                  {dayLogs.length === 0 ? (
                    <p className="text-xs text-slate-400">No activity logged.</p>
                  ) : (
                    <ul className="space-y-1.5 text-xs">
                      {dayLogs.map((l) => (
                        <li key={l.id} className="flex items-center justify-between gap-2">
                          <span className="truncate">{l.title}</span>
                          <span className="shrink-0 text-slate-500">
                            {formatMinutes(l.duration_minutes)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* DSA Sessions */}
              <div>
                <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  DSA Sessions ({dayDsa.length})
                </h3>
                {dayDsa.length === 0 ? (
                  <p className="text-xs text-slate-400">No DSA sessions logged.</p>
                ) : (
                  <div className="space-y-2">
                    {dayDsa.map((s) => (
                      <div
                        key={s.id}
                        className="rounded-lg border border-slate-100 p-2.5 text-xs dark:border-slate-800"
                      >
                        <div className="flex items-center justify-between">
                          <Badge tone="indigo">
                            {DSA_SESSION_TYPE_MAP[s.session_type].label}
                          </Badge>
                          <span className="font-medium">
                            {formatMinutes(s.duration_minutes)} · {s.questions_completed} Qs
                          </span>
                        </div>
                        {s.notes && (
                          <p className="mt-1.5 text-slate-600 dark:text-slate-300">{s.notes}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Focus Sessions */}
              {dayFocus.length > 0 && (
                <div>
                  <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Focus Sessions ({dayFocus.length})
                  </h3>
                  <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                    {dayFocus.map((f) => (
                      <li key={f.id}>
                        • {f.label} ({f.actual_duration_minutes}m · {f.status})
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Reflection */}
              {dayReview && (
                <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/40">
                  <p className="font-semibold text-slate-700 dark:text-slate-200">
                    Daily Reflection
                  </p>
                  {dayReview.went_well && (
                    <p className="mt-1">
                      <span className="font-medium">Went well:</span> {dayReview.went_well}
                    </p>
                  )}
                  {dayReview.struggled_with && (
                    <p className="mt-1">
                      <span className="font-medium">Struggled with:</span>{' '}
                      {dayReview.struggled_with}
                    </p>
                  )}
                  {dayReview.improve_tomorrow && (
                    <p className="mt-1">
                      <span className="font-medium">Improve tomorrow:</span>{' '}
                      {dayReview.improve_tomorrow}
                    </p>
                  )}
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
