import type { Database, DsaSessionType } from './database';

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type UserSettings = Database['public']['Tables']['user_settings']['Row'];
export type Category = Database['public']['Tables']['categories']['Row'];
export type TimeBlock = Database['public']['Tables']['time_blocks']['Row'];
export type Priority = Database['public']['Tables']['priorities']['Row'];
export type Task = Database['public']['Tables']['tasks']['Row'];
export type PlannedActivity = Database['public']['Tables']['planned_activities']['Row'];
export type FocusSession = Database['public']['Tables']['focus_sessions']['Row'];
export type ActivityLog = Database['public']['Tables']['activity_logs']['Row'];
export type DsaTopic = Database['public']['Tables']['dsa_topics']['Row'];
export type DsaSessionRow = Database['public']['Tables']['dsa_sessions']['Row'];
export type StudyGoal = Database['public']['Tables']['study_goals']['Row'];
export type DailyReview = Database['public']['Tables']['daily_reviews']['Row'];

export interface DsaSession extends DsaSessionRow {
  topics: DsaTopic[];
}

export const DSA_SESSION_TYPES: { value: DsaSessionType; label: string; shortLabel: string }[] = [
  { value: 'learning_concepts', label: 'Learning concepts', shortLabel: 'Concepts' },
  { value: 'solving_problems', label: 'Solving problems', shortLabel: 'Problems' },
  { value: 'revising_concepts', label: 'Revising previous concepts', shortLabel: 'Revision' },
  { value: 'timed_practice', label: 'Timed practice', shortLabel: 'Timed' },
  { value: 'mock_interview', label: 'Mock interview', shortLabel: 'Mock' },
  { value: 'contest_practice', label: 'Contest practice', shortLabel: 'Contest' },
];

export const DSA_SESSION_TYPE_MAP = Object.fromEntries(
  DSA_SESSION_TYPES.map((t) => [t.value, t])
) as Record<DsaSessionType, (typeof DSA_SESSION_TYPES)[number]>;

export interface PersistedTimerState {
  id: string;
  label: string;
  targetMinutes: number;
  status: 'idle' | 'running' | 'paused' | 'completed';
  startedAtMs: number | null;
  pausedAtMs: number | null;
  accumulatedPausedMs: number;
  categoryId: string | null;
  plannedActivityId: string | null;
  isDsa: boolean;
  dsaSessionType: DsaSessionType;
  loggedToActivity: boolean;
}
