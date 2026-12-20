import { computeOverlapFreeMinutes } from '@/lib/utils/date';
import type {
  ActivityLog,
  Category,
  DsaSession,
  PlannedActivity,
  Task,
} from '@/types/domain';

export interface CompareSummary {
  plannedMinutes: number;
  actualMinutes: number;
  plannedDsaMinutes: number;
  actualDsaMinutes: number;
  plannedCount: number;
  completedCount: number;
  partialCount: number;
  cancelledCount: number;
  tasksDueCount: number;
  tasksCompletedCount: number;
  unplannedLogs: ActivityLog[];
  unplannedMinutes: number;
  byCategory: Array<{
    categoryId: string;
    name: string;
    color: string;
    plannedMinutes: number;
    actualMinutes: number;
  }>;
}

export function computeComparison(
  startDate: string,
  endDate: string,
  planned: PlannedActivity[],
  logs: ActivityLog[],
  dsaSessions: DsaSession[],
  tasks: Task[],
  categories: Category[]
): CompareSummary {
  const inRange = (d: string | null) => Boolean(d && d >= startDate && d <= endDate);

  const rangePlanned = planned.filter((p) => inRange(p.date));
  const rangeLogs = logs.filter((l) => inRange(l.date));
  const rangeDsa = dsaSessions.filter((s) => inRange(s.session_date));
  const rangeTasks = tasks.filter((t) => inRange(t.due_date));

  const activePlanned = rangePlanned.filter((p) => p.status !== 'cancelled');
  const plannedMinutes = activePlanned.reduce((s, p) => s + p.expected_duration_minutes, 0);
  const actualMinutes = computeOverlapFreeMinutes(rangeLogs);

  const plannedDsaMinutes = activePlanned
    .filter((p) => p.is_dsa)
    .reduce((s, p) => s + p.expected_duration_minutes, 0);
  const actualDsaMinutes = rangeDsa.reduce((s, d) => s + d.duration_minutes, 0);

  const unplannedLogs = rangeLogs.filter((l) => !l.planned_activity_id);
  const unplannedMinutes = computeOverlapFreeMinutes(unplannedLogs);

  const catMap = new Map(categories.map((c) => [c.id, c]));
  const catBuckets = new Map<
    string,
    { name: string; color: string; plannedMinutes: number; logs: ActivityLog[] }
  >();

  const ensureBucket = (catId: string | null) => {
    const key = catId ?? 'uncategorized';
    if (!catBuckets.has(key)) {
      const cat = catId ? catMap.get(catId) : null;
      catBuckets.set(key, {
        name: cat?.name ?? 'Uncategorized',
        color: cat?.color ?? '#64748B',
        plannedMinutes: 0,
        logs: [],
      });
    }
    return catBuckets.get(key)!;
  };

  for (const p of activePlanned) {
    ensureBucket(p.category_id).plannedMinutes += p.expected_duration_minutes;
  }
  for (const l of rangeLogs) {
    ensureBucket(l.category_id).logs.push(l);
  }

  const byCategory = Array.from(catBuckets.entries())
    .map(([categoryId, b]) => ({
      categoryId,
      name: b.name,
      color: b.color,
      plannedMinutes: b.plannedMinutes,
      actualMinutes: computeOverlapFreeMinutes(b.logs),
    }))
    .sort((a, b) => b.actualMinutes + b.plannedMinutes - (a.actualMinutes + a.plannedMinutes));

  return {
    plannedMinutes,
    actualMinutes,
    plannedDsaMinutes,
    actualDsaMinutes,
    plannedCount: activePlanned.length,
    completedCount: rangePlanned.filter((p) => p.status === 'completed').length,
    partialCount: rangePlanned.filter((p) => p.status === 'partial').length,
    cancelledCount: rangePlanned.filter((p) => p.status === 'cancelled').length,
    tasksDueCount: rangeTasks.length,
    tasksCompletedCount: rangeTasks.filter((t) => t.status === 'completed').length,
    unplannedLogs,
    unplannedMinutes,
    byCategory,
  };
}
