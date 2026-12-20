import type { PersistedTimerState } from '@/types/domain';

export function computeElapsedMs(state: PersistedTimerState, nowMs: number = Date.now()): number {
  if (!state.startedAtMs || state.status === 'idle') return 0;

  const endRef =
    state.status === 'paused' && state.pausedAtMs ? state.pausedAtMs : nowMs;
  const rawElapsed = endRef - state.startedAtMs - state.accumulatedPausedMs;
  return Math.max(0, rawElapsed);
}

export function computeRemainingSeconds(
  state: PersistedTimerState,
  nowMs: number = Date.now()
): number {
  const targetMs = state.targetMinutes * 60 * 1000;
  if (state.status === 'idle') return Math.round(targetMs / 1000);
  if (state.status === 'completed') return 0;
  const remainingMs = Math.max(0, targetMs - computeElapsedMs(state, nowMs));
  return Math.ceil(remainingMs / 1000);
}

export function computeActualDurationMinutes(
  state: PersistedTimerState,
  nowMs: number = Date.now()
): number {
  const elapsedMs = computeElapsedMs(state, nowMs);
  if (state.status === 'completed') {
    return Math.max(1, Math.min(state.targetMinutes, Math.round(elapsedMs / 60000) || state.targetMinutes));
  }
  return Math.max(1, Math.round(elapsedMs / 60000));
}
