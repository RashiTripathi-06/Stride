import { describe, expect, it } from 'vitest';
import { computeComparison } from '@/features/compare/compareMath';
import type { ActivityLog, Category, DsaSession, PlannedActivity, Task } from '@/types/domain';

const categories: Category[] = [
  {
    id: 'cat-dsa',
    user_id: 'u1',
    name: 'DSA',
    slug: 'dsa',
    color: '#4F46E5',
    is_system: true,
    sort_order: 1,
    created_at: '',
  },
];

const planned: PlannedActivity[] = [
  {
    id: 'p1',
    user_id: 'u1',
    date: '2026-12-21',
    title: 'Graphs practice',
    description: '',
    category_id: 'cat-dsa',
    time_block_id: null,
    task_id: null,
    start_time: '09:00',
    end_time: '10:30',
    expected_duration_minutes: 90,
    status: 'partial',
    is_dsa: true,
    created_at: '',
    updated_at: '',
  },
  {
    id: 'p2',
    user_id: 'u1',
    date: '2026-12-21',
    title: 'Cancelled block',
    description: '',
    category_id: 'cat-dsa',
    time_block_id: null,
    task_id: null,
    start_time: null,
    end_time: null,
    expected_duration_minutes: 60,
    status: 'cancelled',
    is_dsa: false,
    created_at: '',
    updated_at: '',
  },
];

const logs: ActivityLog[] = [
  {
    id: 'l1',
    user_id: 'u1',
    date: '2026-12-21',
    title: 'Graphs session',
    description: '',
    category_id: 'cat-dsa',
    time_block_id: null,
    planned_activity_id: 'p1',
    focus_session_id: null,
    start_time: null,
    end_time: null,
    duration_minutes: 60,
    source: 'dsa',
    created_at: '',
    updated_at: '',
  },
  {
    id: 'l2',
    user_id: 'u1',
    date: '2026-12-21',
    title: 'Unplanned reading',
    description: '',
    category_id: null,
    time_block_id: null,
    planned_activity_id: null,
    focus_session_id: null,
    start_time: null,
    end_time: null,
    duration_minutes: 30,
    source: 'manual',
    created_at: '',
    updated_at: '',
  },
];

const dsaSessions: DsaSession[] = [
  {
    id: 'd1',
    user_id: 'u1',
    session_date: '2026-12-21',
    start_time: null,
    end_time: null,
    duration_minutes: 60,
    session_type: 'solving_problems',
    questions_completed: 2,
    notes: '',
    focus_session_id: null,
    activity_log_id: 'l1',
    created_at: '',
    updated_at: '',
    topics: [],
  },
];

const tasks: Task[] = [
  {
    id: 't1',
    user_id: 'u1',
    title: 'Finish lab',
    description: '',
    priority: 'high',
    status: 'completed',
    due_date: '2026-12-21',
    scheduled_time: null,
    category_id: null,
    completed_at: '',
    created_at: '',
    updated_at: '',
  },
];

describe('Planned vs Actual comparison', () => {
  it('excludes cancelled planned items and separates unplanned work', () => {
    const res = computeComparison(
      '2026-12-21',
      '2026-12-21',
      planned,
      logs,
      dsaSessions,
      tasks,
      categories
    );

    expect(res.plannedMinutes).toBe(90);
    expect(res.actualMinutes).toBe(90);
    expect(res.plannedDsaMinutes).toBe(90);
    expect(res.actualDsaMinutes).toBe(60);
    expect(res.cancelledCount).toBe(1);
    expect(res.partialCount).toBe(1);
    expect(res.unplannedLogs).toHaveLength(1);
    expect(res.unplannedMinutes).toBe(30);
    expect(res.tasksCompletedCount).toBe(1);
  });
});
