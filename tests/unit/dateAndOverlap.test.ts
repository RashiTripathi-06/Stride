import { describe, expect, it } from 'vitest';
import {
  calculateStreak,
  computeOverlapFreeMinutes,
  formatMinutes,
  getWeekDateRange,
} from '@/lib/utils/date';

describe('Date & overlap-free duration utilities', () => {
  it('merges overlapping timed intervals so double-counting does not occur', () => {
    const logs = [
      {
        start_time: '2026-12-21T09:00:00Z',
        end_time: '2026-12-21T10:00:00Z',
        duration_minutes: 60,
      },
      {
        start_time: '2026-12-21T09:30:00Z',
        end_time: '2026-12-21T10:30:00Z',
        duration_minutes: 60,
      },
    ];
    // Union of 09:00-10:00 and 09:30-10:30 is 09:00-10:30 = 90 minutes (not 120!)
    expect(computeOverlapFreeMinutes(logs)).toBe(90);
  });

  it('adds untimed manual logs cleanly without altering interval union', () => {
    const logs = [
      {
        start_time: '2026-12-21T09:00:00Z',
        end_time: '2026-12-21T10:00:00Z',
        duration_minutes: 60,
      },
      {
        start_time: null,
        end_time: null,
        duration_minutes: 30,
      },
    ];
    expect(computeOverlapFreeMinutes(logs)).toBe(90);
  });

  it('calculates streaks accurately', () => {
    const active = new Set(['2026-12-21', '2026-12-20', '2026-12-19', '2026-12-17']);
    expect(calculateStreak(active, '2026-12-21')).toBe(3);
  });

  it('formats minutes cleanly', () => {
    expect(formatMinutes(0)).toBe('0m');
    expect(formatMinutes(45)).toBe('45m');
    expect(formatMinutes(90)).toBe('1h 30m');
    expect(formatMinutes(120)).toBe('2h');
  });

  it('computes Monday-Sunday week ranges', () => {
    const week = getWeekDateRange('2026-12-21'); // Monday
    expect(week.start).toBe('2026-12-21');
    expect(week.end).toBe('2026-12-27');
    expect(week.days).toHaveLength(7);
  });
});
