import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { DsaSessionType } from '@/types/database';
import type { PersistedTimerState } from '@/types/domain';
import { computeElapsedMs, computeRemainingSeconds } from './timerMath';

const TIMER_STORAGE_KEY = 'stride_timer_v1';

const defaultState: PersistedTimerState = {
  id: '',
  label: 'Focus session',
  targetMinutes: 25,
  status: 'idle',
  startedAtMs: null,
  pausedAtMs: null,
  accumulatedPausedMs: 0,
  categoryId: null,
  plannedActivityId: null,
  isDsa: false,
  dsaSessionType: 'solving_problems',
  loggedToActivity: false,
};

function loadTimerState(): PersistedTimerState {
  try {
    const raw = localStorage.getItem(TIMER_STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw) as PersistedTimerState;
    if (!parsed || typeof parsed.targetMinutes !== 'number') return defaultState;
    return { ...defaultState, ...parsed };
  } catch {
    return defaultState;
  }
}

interface FocusTimerContextValue {
  state: PersistedTimerState;
  remainingSeconds: number;
  elapsedMinutes: number;
  completionModalOpen: boolean;
  setCompletionModalOpen: (open: boolean) => void;
  setLabel: (label: string) => void;
  setTargetMinutes: (minutes: number) => void;
  setCategoryId: (categoryId: string | null) => void;
  setPlannedActivityId: (plannedActivityId: string | null) => void;
  setIsDsa: (isDsa: boolean) => void;
  setDsaSessionType: (type: DsaSessionType) => void;
  start: () => void;
  pause: () => void;
  resume: () => void;
  stopEarly: () => void;
  reset: () => void;
  markLogged: () => void;
}

const FocusTimerContext = createContext<FocusTimerContextValue | null>(null);

function playCompletionChime() {
  try {
    const audio = new Audio(
      'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdH2Onp+fm5eSj42OkJOVlZKOiYWDhIiLjY2Lh4J9eXZ2eX6DipGXnKCjoKGgn52bmpqbnJybmpiVkY2JhoOBf39/gIOHi4+Tk5OSkI2KiIaFhYWGh4mLjY+QkZGQj42LiYiHh4eHiImKi4yNjY2MjIuKiYmIiIiIiImJiouMjIyMi4uKiomJiIiIiImJiYqKi4uLi4qKiomJiYmJiYmJiYqKioqKioqKiomJiYmJiYmJiYmKioqKioqKiomJiYmJiYk='
    );
    void audio.play();
  } catch {
    // Ignore autoplay restrictions
  }
}

export function FocusTimerProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedTimerState>(loadTimerState);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [completionModalOpen, setCompletionModalOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    if (state.status !== 'running') return;
    const tick = () => {
      const now = Date.now();
      setNowMs(now);
      const remaining = computeRemainingSeconds(state, now);
      if (remaining <= 0) {
        setState((prev) =>
          prev.status === 'running' ? { ...prev, status: 'completed' } : prev
        );
        playCompletionChime();
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          new Notification('Stride Focus Complete', {
            body: state.label || 'Focus session finished.',
          });
        }
        setCompletionModalOpen(true);
      }
    };

    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [state]);

  const remainingSeconds = computeRemainingSeconds(state, nowMs);
  const elapsedMinutes = Math.max(1, Math.round(computeElapsedMs(state, nowMs) / 60000));

  const start = useCallback(() => {
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      void Notification.requestPermission();
    }
    const now = Date.now();
    setNowMs(now);
    setState((prev) => ({
      ...prev,
      id: prev.id || crypto.randomUUID(),
      status: 'running',
      startedAtMs: now,
      pausedAtMs: null,
      accumulatedPausedMs: 0,
      loggedToActivity: false,
    }));
  }, []);

  const pause = useCallback(() => {
    const now = Date.now();
    setNowMs(now);
    setState((prev) =>
      prev.status === 'running' ? { ...prev, status: 'paused', pausedAtMs: now } : prev
    );
  }, []);

  const resume = useCallback(() => {
    const now = Date.now();
    setNowMs(now);
    setState((prev) => {
      if (prev.status !== 'paused' || !prev.pausedAtMs) return prev;
      const pausedDelta = Math.max(0, now - prev.pausedAtMs);
      return {
        ...prev,
        status: 'running',
        pausedAtMs: null,
        accumulatedPausedMs: prev.accumulatedPausedMs + pausedDelta,
      };
    });
  }, []);

  const stopEarly = useCallback(() => {
    const now = Date.now();
    setNowMs(now);
    setState((prev) => {
      if (prev.status !== 'running' && prev.status !== 'paused') return prev;
      const extraPause =
        prev.status === 'paused' && prev.pausedAtMs ? Math.max(0, now - prev.pausedAtMs) : 0;
      return {
        ...prev,
        status: 'completed',
        pausedAtMs: null,
        accumulatedPausedMs: prev.accumulatedPausedMs + extraPause,
      };
    });
    setCompletionModalOpen(true);
  }, []);

  const reset = useCallback(() => {
    setCompletionModalOpen(false);
    setState((prev) => ({
      ...defaultState,
      label: prev.label,
      targetMinutes: prev.targetMinutes,
      categoryId: prev.categoryId,
      isDsa: prev.isDsa,
      dsaSessionType: prev.dsaSessionType,
    }));
  }, []);

  const markLogged = useCallback(() => {
    setCompletionModalOpen(false);
    setState((prev) => ({
      ...defaultState,
      label: prev.label,
      targetMinutes: prev.targetMinutes,
      categoryId: prev.categoryId,
      isDsa: prev.isDsa,
      dsaSessionType: prev.dsaSessionType,
      loggedToActivity: true,
    }));
  }, []);

  return (
    <FocusTimerContext.Provider
      value={{
        state,
        remainingSeconds,
        elapsedMinutes,
        completionModalOpen,
        setCompletionModalOpen,
        setLabel: (label) => setState((p) => ({ ...p, label })),
        setTargetMinutes: (targetMinutes) =>
          setState((p) =>
            p.status === 'idle' ? { ...p, targetMinutes: Math.max(1, Math.min(240, targetMinutes)) } : p
          ),
        setCategoryId: (categoryId) => setState((p) => ({ ...p, categoryId })),
        setPlannedActivityId: (plannedActivityId) => setState((p) => ({ ...p, plannedActivityId })),
        setIsDsa: (isDsa) => setState((p) => ({ ...p, isDsa })),
        setDsaSessionType: (dsaSessionType) => setState((p) => ({ ...p, dsaSessionType })),
        start,
        pause,
        resume,
        stopEarly,
        reset,
        markLogged,
      }}
    >
      {children}
    </FocusTimerContext.Provider>
  );
}

export function useFocusTimer() {
  const ctx = useContext(FocusTimerContext);
  if (!ctx) throw new Error('useFocusTimer must be used inside FocusTimerProvider');
  return ctx;
}
