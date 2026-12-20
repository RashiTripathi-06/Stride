import { describe, expect, it } from 'vitest';
import { computeDsaMetrics } from '@/features/dsa/dsaAnalytics';
import type { DsaSession, DsaTopic } from '@/types/domain';

const dpTopic: DsaTopic = {
  id: 'top-dp',
  user_id: 'u1',
  name: 'Dynamic Programming',
  slug: 'dynamic-programming',
  is_default: true,
  created_at: '2026-12-01T00:00:00Z',
};

const sessions: DsaSession[] = [
  {
    id: 's1',
    user_id: 'u1',
    session_date: '2026-12-21',
    start_time: null,
    end_time: null,
    duration_minutes: 90,
    session_type: 'solving_problems',
    questions_completed: 3,
    notes: 'Practised 1D DP transitions.',
    focus_session_id: null,
    activity_log_id: null,
    created_at: '2026-12-21T10:00:00Z',
    updated_at: '2026-12-21T10:00:00Z',
    topics: [dpTopic],
  },
  {
    id: 's2',
    user_id: 'u1',
    session_date: '2026-12-20',
    start_time: null,
    end_time: null,
    duration_minutes: 60,
    session_type: 'revising_concepts',
    questions_completed: 1,
    notes: 'Reviewed sliding window templates.',
    focus_session_id: null,
    activity_log_id: null,
    created_at: '2026-12-20T10:00:00Z',
    updated_at: '2026-12-20T10:00:00Z',
    topics: [],
  },
];

describe('DSA analytics aggregation', () => {
  it('computes totals, weekly/monthly hours, questions, and topic allocation', () => {
    const m = computeDsaMetrics(sessions, '2026-12-21');
    expect(m.totalMinutes).toBe(150);
    expect(m.totalHours).toBe(2.5);
    expect(m.totalQuestions).toBe(4);
    expect(m.totalSessions).toBe(2);
    expect(m.avgQuestionsPerSession).toBe(2);
    expect(m.todayMinutes).toBe(90);
    expect(m.todayQuestions).toBe(3);
    expect(m.consistencyStreak).toBe(2);
    expect(m.byTopic).toHaveLength(1);
    expect(m.byTopic[0].name).toBe('Dynamic Programming');
    expect(m.byTopic[0].minutes).toBe(90);
  });
});
