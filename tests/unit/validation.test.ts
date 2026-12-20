import { describe, expect, it } from 'vitest';
import {
  dsaSessionSchema,
  legacyBackupSchema,
  plannedActivitySchema,
  prioritySchema,
} from '@/lib/validation/schemas';

describe('Zod validation schemas', () => {
  it('rejects empty priority titles', () => {
    expect(prioritySchema.safeParse({ title: '   ' }).success).toBe(false);
    expect(prioritySchema.safeParse({ title: 'Solve 2 Graph problems' }).success).toBe(true);
  });

  it('rejects end_time preceding start_time on planned activities', () => {
    const res = plannedActivitySchema.safeParse({
      date: '2026-12-21',
      title: 'Study',
      start_time: '14:00',
      end_time: '13:00',
      expected_duration_minutes: 60,
    });
    expect(res.success).toBe(false);
  });

  it('rejects negative DSA durations and negative question counts', () => {
    expect(
      dsaSessionSchema.safeParse({
        session_date: '2026-12-21',
        duration_minutes: 0,
        session_type: 'solving_problems',
        questions_completed: 2,
      }).success
    ).toBe(false);

    expect(
      dsaSessionSchema.safeParse({
        session_date: '2026-12-21',
        duration_minutes: 45,
        session_type: 'solving_problems',
        questions_completed: -1,
      }).success
    ).toBe(false);
  });

  it('validates legacy localStorage backup JSON', () => {
    const res = legacyBackupSchema.safeParse({
      planned: [{ id: 'p1', date: '2026-12-21', block: 'morning', modeId: 'deep-work', title: 'DSA' }],
      logged: [{ id: 'l1', date: '2026-12-21', block: 'morning', modeId: 'deep-work', title: 'DSA', duration: 60 }],
      todos: [{ id: 't1', text: 'Read OS', done: false, date: '2026-12-21' }],
      mits: [{ id: 'm1', text: 'Binary Search', done: true, date: '2026-12-21' }],
    });
    expect(res.success).toBe(true);
  });
});
