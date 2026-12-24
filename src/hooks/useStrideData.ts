import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/AuthProvider';
import { useToast } from '@/app/providers/ToastProvider';
import * as api from '@/lib/supabase/api';
import type { Database, DsaSessionType } from '@/types/database';

export const queryKeys = {
  profile: (uid: string) => ['profile', uid] as const,
  settings: (uid: string) => ['user_settings', uid] as const,
  categories: (uid: string) => ['categories', uid] as const,
  timeBlocks: (uid: string) => ['time_blocks', uid] as const,
  priorities: (uid: string) => ['priorities', uid] as const,
  tasks: (uid: string) => ['tasks', uid] as const,
  planned: (uid: string) => ['planned_activities', uid] as const,
  logs: (uid: string) => ['activity_logs', uid] as const,
  focusSessions: (uid: string) => ['focus_sessions', uid] as const,
  dsaTopics: (uid: string) => ['dsa_topics', uid] as const,
  dsaSessions: (uid: string) => ['dsa_sessions', uid] as const,
  reviews: (uid: string) => ['daily_reviews', uid] as const,
};

export function useStrideQueries() {
  const { user } = useAuth();
  const uid = user?.id ?? '';
  const enabled = Boolean(uid);

  const profile = useQuery({
    queryKey: queryKeys.profile(uid),
    queryFn: () => api.fetchProfile(uid),
    enabled,
  });
  const settings = useQuery({
    queryKey: queryKeys.settings(uid),
    queryFn: () => api.fetchUserSettings(uid),
    enabled,
  });
  const categories = useQuery({
    queryKey: queryKeys.categories(uid),
    queryFn: () => api.fetchCategories(uid),
    enabled,
  });
  const timeBlocks = useQuery({
    queryKey: queryKeys.timeBlocks(uid),
    queryFn: () => api.fetchTimeBlocks(uid),
    enabled,
  });
  const priorities = useQuery({
    queryKey: queryKeys.priorities(uid),
    queryFn: () => api.fetchPriorities(uid),
    enabled,
  });
  const tasks = useQuery({
    queryKey: queryKeys.tasks(uid),
    queryFn: () => api.fetchTasks(uid),
    enabled,
  });
  const planned = useQuery({
    queryKey: queryKeys.planned(uid),
    queryFn: () => api.fetchPlannedActivities(uid),
    enabled,
  });
  const logs = useQuery({
    queryKey: queryKeys.logs(uid),
    queryFn: () => api.fetchActivityLogs(uid),
    enabled,
  });
  const focusSessions = useQuery({
    queryKey: queryKeys.focusSessions(uid),
    queryFn: () => api.fetchFocusSessions(uid),
    enabled,
  });
  const dsaTopics = useQuery({
    queryKey: queryKeys.dsaTopics(uid),
    queryFn: () => api.fetchDsaTopics(uid),
    enabled,
  });
  const dsaSessions = useQuery({
    queryKey: queryKeys.dsaSessions(uid),
    queryFn: () => api.fetchDsaSessions(uid),
    enabled,
  });
  const reviews = useQuery({
    queryKey: queryKeys.reviews(uid),
    queryFn: () => api.fetchDailyReviews(uid),
    enabled,
  });

  const isLoading =
    profile.isLoading ||
    settings.isLoading ||
    categories.isLoading ||
    timeBlocks.isLoading ||
    priorities.isLoading ||
    tasks.isLoading ||
    planned.isLoading ||
    logs.isLoading ||
    dsaTopics.isLoading ||
    dsaSessions.isLoading;

  return {
    uid,
    isLoading,
    profile: profile.data ?? null,
    settings: settings.data ?? null,
    categories: categories.data ?? [],
    timeBlocks: timeBlocks.data ?? [],
    priorities: priorities.data ?? [],
    tasks: tasks.data ?? [],
    planned: planned.data ?? [],
    logs: logs.data ?? [],
    focusSessions: focusSessions.data ?? [],
    dsaTopics: dsaTopics.data ?? [],
    dsaSessions: dsaSessions.data ?? [],
    reviews: reviews.data ?? [],
  };
}

export function useStrideMutations() {
  const { user } = useAuth();
  const uid = user?.id ?? '';
  const qc = useQueryClient();
  const { notify } = useToast();

  const onError = (err: unknown) => {
    const msg =
      err instanceof Error
        ? err.message
        : typeof err === 'object' && err !== null && 'message' in err
          ? String((err as { message: unknown }).message)
          : 'Something went wrong';
    notify(msg, 'error');
  };

  return {
    updateProfile: useMutation({
      mutationFn: (fullName: string) => api.updateProfile(uid, fullName),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.profile(uid) });
        notify('Profile updated', 'success');
      },
      onError,
    }),

    updateSettings: useMutation({
      mutationFn: (patch: Database['public']['Tables']['user_settings']['Update']) =>
        api.updateUserSettings(uid, patch),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.settings(uid) });
        notify('Settings saved', 'success');
      },
      onError,
    }),

    createPriority: useMutation({
      mutationFn: ({ date, title, position }: { date: string; title: string; position: number }) =>
        api.createPriority(uid, date, title, position),
      onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.priorities(uid) }),
      onError,
    }),

    updatePriority: useMutation({
      mutationFn: ({
        id,
        patch,
      }: {
        id: string;
        patch: Database['public']['Tables']['priorities']['Update'];
      }) => api.updatePriority(id, patch),
      onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.priorities(uid) }),
      onError,
    }),

    deletePriority: useMutation({
      mutationFn: (id: string) => api.deletePriority(id),
      onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.priorities(uid) }),
      onError,
    }),

    createTask: useMutation({
      mutationFn: (input: Omit<Database['public']['Tables']['tasks']['Insert'], 'user_id'>) =>
        api.createTask(uid, input),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.tasks(uid) });
        notify('Task added', 'success');
      },
      onError,
    }),

    updateTask: useMutation({
      mutationFn: ({
        id,
        patch,
      }: {
        id: string;
        patch: Database['public']['Tables']['tasks']['Update'];
      }) => api.updateTask(id, patch),
      onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.tasks(uid) }),
      onError,
    }),

    deleteTask: useMutation({
      mutationFn: (id: string) => api.deleteTask(id),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.tasks(uid) });
        notify('Task deleted', 'info');
      },
      onError,
    }),

    createPlanned: useMutation({
      mutationFn: (
        input: Omit<Database['public']['Tables']['planned_activities']['Insert'], 'user_id'>
      ) => api.createPlannedActivity(uid, input),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.planned(uid) });
        notify('Activity planned', 'success');
      },
      onError,
    }),

    updatePlanned: useMutation({
      mutationFn: ({
        id,
        patch,
      }: {
        id: string;
        patch: Database['public']['Tables']['planned_activities']['Update'];
      }) => api.updatePlannedActivity(id, patch),
      onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.planned(uid) }),
      onError,
    }),

    deletePlanned: useMutation({
      mutationFn: (id: string) => api.deletePlannedActivity(id),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.planned(uid) });
        notify('Planned activity removed', 'info');
      },
      onError,
    }),

    createLog: useMutation({
      mutationFn: (
        input: Omit<Database['public']['Tables']['activity_logs']['Insert'], 'user_id'>
      ) => api.createActivityLog(uid, input),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.logs(uid) });
        qc.invalidateQueries({ queryKey: queryKeys.focusSessions(uid) });
        notify('Activity logged', 'success');
      },
      onError,
    }),

    updateLog: useMutation({
      mutationFn: ({
        id,
        patch,
      }: {
        id: string;
        patch: Database['public']['Tables']['activity_logs']['Update'];
      }) => api.updateActivityLog(id, patch),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.logs(uid) });
        notify('Activity updated', 'success');
      },
      onError,
    }),

    deleteLog: useMutation({
      mutationFn: (id: string) => api.deleteActivityLog(id),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.logs(uid) });
        notify('Activity log deleted', 'info');
      },
      onError,
    }),

    recordDsaSession: useMutation({
      mutationFn: (input: {
        session_date: string;
        duration_minutes: number;
        session_type: DsaSessionType;
        questions_completed: number;
        notes?: string;
        topic_ids?: string[];
        start_time?: string | null;
        end_time?: string | null;
        focus_session_id?: string | null;
      }) => api.recordDsaSession(input),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.dsaSessions(uid) });
        qc.invalidateQueries({ queryKey: queryKeys.logs(uid) });
        qc.invalidateQueries({ queryKey: queryKeys.focusSessions(uid) });
        notify('DSA study session saved', 'success');
      },
      onError,
    }),

    updateDsaSession: useMutation({
      mutationFn: ({
        id,
        patch,
        topicIds,
      }: {
        id: string;
        patch: Database['public']['Tables']['dsa_sessions']['Update'];
        topicIds?: string[];
      }) => api.updateDsaSession(id, patch, topicIds),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.dsaSessions(uid) });
        qc.invalidateQueries({ queryKey: queryKeys.logs(uid) });
        notify('DSA session updated', 'success');
      },
      onError,
    }),

    deleteDsaSession: useMutation({
      mutationFn: ({ id, activityLogId }: { id: string; activityLogId: string | null }) =>
        api.deleteDsaSession(id, activityLogId),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.dsaSessions(uid) });
        qc.invalidateQueries({ queryKey: queryKeys.logs(uid) });
        notify('DSA session deleted', 'info');
      },
      onError,
    }),

    createDsaTopic: useMutation({
      mutationFn: (name: string) => api.createDsaTopic(uid, name),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.dsaTopics(uid) });
        notify('Topic added', 'success');
      },
      onError,
    }),

    deleteDsaTopic: useMutation({
      mutationFn: (id: string) => api.deleteDsaTopic(id),
      onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.dsaTopics(uid) }),
      onError,
    }),

    createCategory: useMutation({
      mutationFn: ({ name, color }: { name: string; color: string }) =>
        api.createCategory(uid, name, color),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.categories(uid) });
        notify('Category created', 'success');
      },
      onError,
    }),

    deleteCategory: useMutation({
      mutationFn: (id: string) => api.deleteCategory(id),
      onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.categories(uid) }),
      onError,
    }),

    createTimeBlock: useMutation({
      mutationFn: (input: { name: string; start_time: string; end_time: string; color: string }) =>
        api.createTimeBlock(uid, input),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.timeBlocks(uid) });
        notify('Time block created', 'success');
      },
      onError,
    }),

    deleteTimeBlock: useMutation({
      mutationFn: (id: string) => api.deleteTimeBlock(id),
      onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.timeBlocks(uid) }),
      onError,
    }),

    upsertReview: useMutation({
      mutationFn: (input: {
        date: string;
        went_well: string;
        struggled_with: string;
        improve_tomorrow: string;
      }) => api.upsertDailyReview(uid, input),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.reviews(uid) });
        notify('Reflection saved', 'success');
      },
      onError,
    }),
  };
}
