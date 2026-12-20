export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type DsaSessionType =
  | 'learning_concepts'
  | 'solving_problems'
  | 'revising_concepts'
  | 'timed_practice'
  | 'mock_interview'
  | 'contest_practice';

export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';
export type PlannedActivityStatus = 'planned' | 'in_progress' | 'completed' | 'partial' | 'cancelled';
export type FocusSessionStatus = 'running' | 'paused' | 'completed' | 'interrupted';
export type ActivitySource = 'manual' | 'timer' | 'dsa' | 'import';
export type ThemePreference = 'system' | 'light' | 'dark';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          full_name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_settings: {
        Row: {
          user_id: string;
          theme: ThemePreference;
          daily_dsa_target_minutes: number;
          daily_productivity_target_minutes: number;
          daily_question_target: number;
          preferred_study_days: number[];
          default_focus_minutes: number;
          timezone: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          theme?: ThemePreference;
          daily_dsa_target_minutes?: number;
          daily_productivity_target_minutes?: number;
          daily_question_target?: number;
          preferred_study_days?: number[];
          default_focus_minutes?: number;
          timezone?: string;
        };
        Update: {
          theme?: ThemePreference;
          daily_dsa_target_minutes?: number;
          daily_productivity_target_minutes?: number;
          daily_question_target?: number;
          preferred_study_days?: number[];
          default_focus_minutes?: number;
          timezone?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          slug: string;
          color: string;
          is_system: boolean;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          slug: string;
          color?: string;
          is_system?: boolean;
          sort_order?: number;
        };
        Update: {
          name?: string;
          slug?: string;
          color?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      time_blocks: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          start_time: string;
          end_time: string;
          color: string;
          sort_order: number;
          is_default: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          start_time: string;
          end_time: string;
          color?: string;
          sort_order?: number;
          is_default?: boolean;
        };
        Update: {
          name?: string;
          start_time?: string;
          end_time?: string;
          color?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      priorities: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          title: string;
          position: number;
          is_completed: boolean;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          date: string;
          title: string;
          position: number;
          is_completed?: boolean;
          completed_at?: string | null;
        };
        Update: {
          title?: string;
          position?: number;
          is_completed?: boolean;
          completed_at?: string | null;
        };
        Relationships: [];
      };
      tasks: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          description: string;
          priority: TaskPriority;
          status: TaskStatus;
          due_date: string | null;
          scheduled_time: string | null;
          category_id: string | null;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          description?: string;
          priority?: TaskPriority;
          status?: TaskStatus;
          due_date?: string | null;
          scheduled_time?: string | null;
          category_id?: string | null;
          completed_at?: string | null;
        };
        Update: {
          title?: string;
          description?: string;
          priority?: TaskPriority;
          status?: TaskStatus;
          due_date?: string | null;
          scheduled_time?: string | null;
          category_id?: string | null;
          completed_at?: string | null;
        };
        Relationships: [];
      };
      planned_activities: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          title: string;
          description: string;
          category_id: string | null;
          time_block_id: string | null;
          task_id: string | null;
          start_time: string | null;
          end_time: string | null;
          expected_duration_minutes: number;
          status: PlannedActivityStatus;
          is_dsa: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          date: string;
          title: string;
          description?: string;
          category_id?: string | null;
          time_block_id?: string | null;
          task_id?: string | null;
          start_time?: string | null;
          end_time?: string | null;
          expected_duration_minutes?: number;
          status?: PlannedActivityStatus;
          is_dsa?: boolean;
        };
        Update: {
          date?: string;
          title?: string;
          description?: string;
          category_id?: string | null;
          time_block_id?: string | null;
          task_id?: string | null;
          start_time?: string | null;
          end_time?: string | null;
          expected_duration_minutes?: number;
          status?: PlannedActivityStatus;
          is_dsa?: boolean;
        };
        Relationships: [];
      };
      focus_sessions: {
        Row: {
          id: string;
          user_id: string;
          label: string;
          category_id: string | null;
          planned_activity_id: string | null;
          is_dsa: boolean;
          target_duration_minutes: number;
          actual_duration_minutes: number;
          status: FocusSessionStatus;
          started_at: string;
          ended_at: string | null;
          paused_seconds: number;
          last_paused_at: string | null;
          logged_to_activity: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          label?: string;
          category_id?: string | null;
          planned_activity_id?: string | null;
          is_dsa?: boolean;
          target_duration_minutes: number;
          actual_duration_minutes?: number;
          status?: FocusSessionStatus;
          started_at?: string;
          ended_at?: string | null;
          paused_seconds?: number;
          last_paused_at?: string | null;
          logged_to_activity?: boolean;
        };
        Update: {
          label?: string;
          category_id?: string | null;
          planned_activity_id?: string | null;
          is_dsa?: boolean;
          actual_duration_minutes?: number;
          status?: FocusSessionStatus;
          ended_at?: string | null;
          paused_seconds?: number;
          last_paused_at?: string | null;
          logged_to_activity?: boolean;
        };
        Relationships: [];
      };
      activity_logs: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          title: string;
          description: string;
          category_id: string | null;
          time_block_id: string | null;
          planned_activity_id: string | null;
          focus_session_id: string | null;
          start_time: string | null;
          end_time: string | null;
          duration_minutes: number;
          source: ActivitySource;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          date: string;
          title: string;
          description?: string;
          category_id?: string | null;
          time_block_id?: string | null;
          planned_activity_id?: string | null;
          focus_session_id?: string | null;
          start_time?: string | null;
          end_time?: string | null;
          duration_minutes: number;
          source?: ActivitySource;
        };
        Update: {
          date?: string;
          title?: string;
          description?: string;
          category_id?: string | null;
          time_block_id?: string | null;
          planned_activity_id?: string | null;
          start_time?: string | null;
          end_time?: string | null;
          duration_minutes?: number;
        };
        Relationships: [];
      };
      dsa_topics: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          slug: string;
          is_default: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          slug: string;
          is_default?: boolean;
        };
        Update: {
          name?: string;
          slug?: string;
        };
        Relationships: [];
      };
      dsa_sessions: {
        Row: {
          id: string;
          user_id: string;
          session_date: string;
          start_time: string | null;
          end_time: string | null;
          duration_minutes: number;
          session_type: DsaSessionType;
          questions_completed: number;
          notes: string;
          focus_session_id: string | null;
          activity_log_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          session_date: string;
          start_time?: string | null;
          end_time?: string | null;
          duration_minutes: number;
          session_type: DsaSessionType;
          questions_completed?: number;
          notes?: string;
          focus_session_id?: string | null;
          activity_log_id?: string | null;
        };
        Update: {
          session_date?: string;
          start_time?: string | null;
          end_time?: string | null;
          duration_minutes?: number;
          session_type?: DsaSessionType;
          questions_completed?: number;
          notes?: string;
        };
        Relationships: [];
      };
      dsa_session_topics: {
        Row: {
          session_id: string;
          topic_id: string;
        };
        Insert: {
          session_id: string;
          topic_id: string;
        };
        Update: never;
        Relationships: [];
      };
      study_goals: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          target_hours_per_week: number;
          target_questions_per_week: number;
          start_date: string;
          end_date: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          target_hours_per_week?: number;
          target_questions_per_week?: number;
          start_date?: string;
          end_date?: string | null;
          is_active?: boolean;
        };
        Update: {
          title?: string;
          target_hours_per_week?: number;
          target_questions_per_week?: number;
          start_date?: string;
          end_date?: string | null;
          is_active?: boolean;
        };
        Relationships: [];
      };
      daily_reviews: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          went_well: string;
          struggled_with: string;
          improve_tomorrow: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          date: string;
          went_well?: string;
          struggled_with?: string;
          improve_tomorrow?: string;
        };
        Update: {
          went_well?: string;
          struggled_with?: string;
          improve_tomorrow?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      record_dsa_session: {
        Args: {
          p_session_date: string;
          p_duration_minutes: number;
          p_session_type: DsaSessionType;
          p_questions_completed: number;
          p_notes?: string;
          p_topic_ids?: string[];
          p_start_time?: string | null;
          p_end_time?: string | null;
          p_focus_session_id?: string | null;
        };
        Returns: string;
      };
    };
  };
}
