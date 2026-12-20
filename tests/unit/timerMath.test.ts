import { describe, expect, it } from 'vitest';
import {
  computeActualDurationMinutes,
  computeElapsedMs,
  computeRemainingSeconds,
} from '@/features/focus/timerMath';
import type { PersistedTimerState } from '@/types/domain';

const baseState: PersistedTimerState = {
  id: 't1',
  label: 'Sliding Window',
  targetMinutes: 25,
  status: 'idle',
  startedAtMs: null,
  pausedAtMs: null,
  accumulatedPausedMs: 0,
  categoryId: null,
  plannedActivityId: null,
  isDsa: true,
  dsaSessionType: 'solving_problems',
  loggedToActivity: false,
};

describe('Focus timer timestamp math', () => {
  it('returns full target seconds when idle', () => {
    expect(computeRemainingSeconds(baseState, 1000)).toBe(25 * 60);
    expect(computeElapsedMs(baseState, 1000)).toBe(0);
  });

  it('computes elapsed and remaining time accurately while running', () => {
    const start = 1_000_000;
    const running: PersistedTimerState = {
      ...baseState,
      status: 'running',
      startedAtMs: start,
    };
    const fiveMinLater = start + 5 * 60 * 1000;
    expect(computeElapsedMs(running, fiveMinLater)).toBe(5 * 60 * 1000);
    expect(computeRemainingSeconds(running, fiveMinLater)).toBe(20 * 60);
  });

  it('freezes elapsed time while paused and accounts for accumulated pause after resume', () => {
    const start = 1_000_000;
    const pauseAt = start + 10 * 60 * 1000; // 10m elapsed
    const paused: PersistedTimerState = {
      ...baseState,
      status: 'paused',
      startedAtMs: start,
      pausedAtMs: pauseAt,
      accumulatedPausedMs: 0,
    };

    // Even 30 minutes later while still paused, elapsed stays 10m
    expect(computeElapsedMs(paused, pauseAt + 30 * 60 * 1000)).toBe(10 * 60 * 1000);
    expect(computeRemainingSeconds(paused, pauseAt + 30 * 60 * 1000)).toBe(15 * 60);

    // Resumed after 5 minutes of pause -> accumulatedPausedMs = 5m
    const resumed: PersistedTimerState = {
      ...baseState,
      status: 'running',
      startedAtMs: start,
      pausedAtMs: null,
      accumulatedPausedMs: 5 * 60 * 1000,
    };
    const afterResume = pauseAt + 5 * 60 * 1000 + 5 * 60 * 1000; // 5m pause + 5m more work = 15m total work
    expect(computeElapsedMs(resumed, afterResume)).toBe(15 * 60 * 1000);
    expect(computeActualDurationMinutes(resumed, afterResume)).toBe(15);
  });
});
