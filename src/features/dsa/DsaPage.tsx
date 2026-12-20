import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Code2,
  Pencil,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input, Select } from '@/components/ui/Input';
import { PageSkeleton } from '@/components/ui/Skeleton';
import { useFocusTimer } from '@/features/focus/FocusTimerProvider';
import { useStrideMutations, useStrideQueries } from '@/hooks/useStrideData';
import { formatMinutes } from '@/lib/utils/date';
import {
  DSA_SESSION_TYPES,
  DSA_SESSION_TYPE_MAP,
  type DsaSession,
} from '@/types/domain';
import type { DsaSessionType } from '@/types/database';
import { computeDsaMetrics } from './dsaAnalytics';
import { DsaSessionModal } from './DsaSessionModal';

type DsaTab = 'overview' | 'history' | 'analytics';

export function DsaPage() {
  const { isLoading, dsaSessions, dsaTopics, settings } = useStrideQueries();
  const mutations = useStrideMutations();
  const timer = useFocusTimer();

  const [tab, setTab] = useState<DsaTab>('overview');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<DsaSession | null>(null);
  const [deletingSession, setDeletingSession] = useState<DsaSession | null>(null);

  // History filters
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [topicFilter, setTopicFilter] = useState<string>('all');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Quick timer starter
  const [starterType, setStarterType] = useState<DsaSessionType>('solving_problems');

  const metrics = useMemo(() => computeDsaMetrics(dsaSessions), [dsaSessions]);
  const dailyTarget = settings?.daily_dsa_target_minutes ?? 90;

  const filteredHistory = useMemo(() => {
    return dsaSessions.filter((s) => {
      if (typeFilter !== 'all' && s.session_type !== typeFilter) return false;
      if (topicFilter !== 'all' && !s.topics.some((t) => t.id === topicFilter)) return false;
      if (fromDate && s.session_date < fromDate) return false;
      if (toDate && s.session_date > toDate) return false;
      return true;
    });
  }, [dsaSessions, typeFilter, topicFilter, fromDate, toDate]);

  if (isLoading) return <PageSkeleton />;

  const startDsaTimer = () => {
    timer.setIsDsa(true);
    timer.setDsaSessionType(starterType);
    timer.setLabel(`DSA: ${DSA_SESSION_TYPE_MAP[starterType].label}`);
    timer.start();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            DSA Preparation
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Track study sessions, question counts, and topic notes for placement readiness.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs dark:bg-slate-800">
            {(
              [
                ['overview', 'Overview'],
                ['history', 'Session History'],
                ['analytics', 'Analytics'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`rounded-md px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                  tab === id
                    ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <Button
            size="sm"
            onClick={() => {
              setEditingSession(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" /> Log Session
          </Button>
        </div>
      </div>

      {/* Quick Start Timer Bar */}
      <Card>
        <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
              <Code2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Start a timed DSA study session
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Choose a session type and start the persistent timer. You will enter questions &amp;
                notes when finished.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Select
              value={starterType}
              onChange={(e) => setStarterType(e.target.value as DsaSessionType)}
              className="w-48 text-xs"
              aria-label="Select DSA session type"
            >
              {DSA_SESSION_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </Select>
            <Button
              size="sm"
              onClick={startDsaTimer}
              disabled={timer.state.status === 'running'}
            >
              <Play className="h-3.5 w-3.5" />
              {timer.state.status === 'running' ? 'Timer Running' : 'Start Timer'}
            </Button>
          </div>
        </CardBody>
      </Card>

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <MetricTile
              label="Today"
              value={formatMinutes(metrics.todayMinutes)}
              sub={`Target ${formatMinutes(dailyTarget)}`}
            />
            <MetricTile
              label="Weekly Hours"
              value={`${metrics.weeklyHours}h`}
              sub={`${metrics.weeklyQuestions} questions`}
            />
            <MetricTile
              label="Total Hours"
              value={`${metrics.totalHours}h`}
              sub={`${metrics.totalSessions} sessions`}
            />
            <MetricTile
              label="Total Questions"
              value={String(metrics.totalQuestions)}
              sub={`${metrics.avgQuestionsPerSession} avg / session`}
            />
            <MetricTile
              label="Consistency"
              value={`${metrics.consistencyStreak}d`}
              sub={`${metrics.activeDaysLast30}/30 days active`}
            />
            <MetricTile
              label="Monthly Hours"
              value={`${metrics.monthlyHours}h`}
              sub="Current month"
            />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader
                title="Recent Sessions"
                subtitle="Latest recorded DSA study sessions"
                action={
                  dsaSessions.length > 5 && (
                    <Button variant="ghost" size="sm" onClick={() => setTab('history')}>
                      View all
                    </Button>
                  )
                }
              />
              <CardBody>
                {dsaSessions.length === 0 ? (
                  <EmptyState
                    icon={<Code2 className="h-5 w-5" />}
                    title="No DSA sessions yet"
                    description="Start a timed session or log a completed study session to track your placement progress."
                    action={
                      <Button size="sm" onClick={() => setModalOpen(true)}>
                        <Plus className="h-3.5 w-3.5" /> Log First Session
                      </Button>
                    }
                  />
                ) : (
                  <ul className="space-y-2.5">
                    {dsaSessions.slice(0, 5).map((s) => (
                      <li
                        key={s.id}
                        className="rounded-lg border border-slate-100 p-3 dark:border-slate-800"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Badge tone="indigo">
                              {DSA_SESSION_TYPE_MAP[s.session_type].shortLabel}
                            </Badge>
                            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                              {s.session_date}
                            </span>
                          </div>
                          <span className="text-xs font-semibold text-slate-900 dark:text-white">
                            {formatMinutes(s.duration_minutes)} · {s.questions_completed} Qs
                          </span>
                        </div>
                        {s.notes && (
                          <p className="mt-1.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                            {s.notes}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title="Topic Distribution"
                subtitle="Time recorded by optional topic tags"
              />
              <CardBody>
                {metrics.byTopic.length === 0 ? (
                  <EmptyState
                    title="No topic tags recorded yet"
                    description="Tag topics optionally when saving a session to see where your study time goes."
                  />
                ) : (
                  <div className="space-y-2.5">
                    {metrics.byTopic.slice(0, 8).map((t) => {
                      const maxMin = metrics.byTopic[0].minutes || 1;
                      return (
                        <div key={t.topicId}>
                          <div className="mb-1 flex items-center justify-between text-xs">
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              {t.name}
                            </span>
                            <span className="text-slate-500">
                              {formatMinutes(t.minutes)} ({t.sessions})
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              className="h-full rounded-full bg-indigo-600 dark:bg-indigo-500"
                              style={{ width: `${(t.minutes / maxMin) * 100}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardBody>
            </Card>
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div className="space-y-4">
          <Card>
            <CardBody className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <Select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                aria-label="Filter by session type"
                className="text-xs"
              >
                <option value="all">All session types</option>
                {DSA_SESSION_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Select>

              <Select
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
                aria-label="Filter by topic"
                className="text-xs"
              >
                <option value="all">All topics</option>
                {dsaTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>

              <Input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                aria-label="From date"
                className="text-xs"
              />
              <Input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                aria-label="To date"
                className="text-xs"
              />
            </CardBody>
          </Card>

          {filteredHistory.length === 0 ? (
            <EmptyState
              title="No matching DSA sessions"
              description="Try clearing filters or log a new study session."
            />
          ) : (
            <div className="space-y-2.5">
              {filteredHistory.map((s) => {
                const expanded = expandedId === s.id;
                return (
                  <Card key={s.id}>
                    <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900 dark:text-white">
                            {s.session_date}
                          </span>
                          <Badge tone="indigo">
                            {DSA_SESSION_TYPE_MAP[s.session_type].label}
                          </Badge>
                          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                            {formatMinutes(s.duration_minutes)}
                          </span>
                          <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                            {s.questions_completed} questions
                          </span>
                        </div>
                        {s.topics.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {s.topics.map((t) => (
                              <Badge key={t.id} tone="neutral">
                                {t.name}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        {s.notes && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setExpandedId(expanded ? null : s.id)}
                          >
                            Notes
                            {expanded ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setEditingSession(s);
                            setModalOpen(true);
                          }}
                          aria-label="Edit DSA session"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeletingSession(s)}
                          aria-label="Delete DSA session"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                        </Button>
                      </div>
                    </div>
                    {expanded && s.notes && (
                      <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300">
                        {s.notes}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'analytics' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader
              title="Time by Session Type"
              subtitle="Total minutes spent across study modes"
            />
            <CardBody className="h-72">
              {metrics.bySessionType.length === 0 ? (
                <EmptyState
                  title="Insufficient data"
                  description="Log DSA sessions to see time distribution across session types."
                />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metrics.bySessionType}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} unit="m" />
                    <Tooltip formatter={(v) => [`${v} min`, 'Study Time']} />
                    <Bar dataKey="minutes" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Time by Topic"
              subtitle="Recorded minutes per tagged topic"
            />
            <CardBody className="h-72">
              {metrics.byTopic.length === 0 ? (
                <EmptyState
                  title="No topic tags yet"
                  description="Add optional topic tags to your sessions to analyze topic allocation."
                />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metrics.byTopic.slice(0, 8)} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11 }} unit="m" />
                    <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v) => [`${v} min`, 'Study Time']} />
                    <Bar dataKey="minutes" fill="#0D9488" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      {modalOpen && (
        <DsaSessionModal
          open={modalOpen}
          onClose={() => {
            setModalOpen(false);
            setEditingSession(null);
          }}
          topics={dsaTopics}
          initialSession={editingSession}
        />
      )}

      <ConfirmDialog
        open={Boolean(deletingSession)}
        onClose={() => setDeletingSession(null)}
        onConfirm={async () => {
          if (!deletingSession) return;
          await mutations.deleteDsaSession.mutateAsync({
            id: deletingSession.id,
            activityLogId: deletingSession.activity_log_id,
          });
          setDeletingSession(null);
        }}
        title="Delete DSA Session"
        message="This removes the DSA session and its linked activity log. This cannot be undone."
        confirmLabel="Delete"
        loading={mutations.deleteDsaSession.isPending}
      />
    </div>
  );
}

function MetricTile({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <Card>
      <CardBody className="p-3.5">
        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</p>
        <p className="mt-1 text-xl font-semibold text-slate-900 dark:text-white">{value}</p>
        <p className="mt-0.5 text-[11px] text-slate-400">{sub}</p>
      </CardBody>
    </Card>
  );
}
