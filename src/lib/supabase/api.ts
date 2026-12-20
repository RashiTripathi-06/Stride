import { getSupabaseClient } from './client';
import type { Database, DsaSessionType } from '@/types/database';
import type {
  ActivityLog,
  Category,
  DailyReview,
  DsaSession,
  DsaTopic,
  FocusSession,
  PlannedActivity,
  Priority,
  Profile,
  Task,
  TimeBlock,
  UserSettings,
} from '@/types/domain';
import { slugify } from '@/lib/utils/date';

const db = () => getSupabaseClient();

// ─── Profile & Settings ──────────────────────────────────────────────────────

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await db().from('profiles').select('*').eq('id', userId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateProfile(userId: string, fullName: string): Promise<Profile> {
  const { data, error } = await db()
    .from('profiles')
    .update({ full_name: fullName.trim() })
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function fetchUserSettings(userId: string): Promise<UserSettings | null> {
  const { data, error } = await db()
    .from('user_settings')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateUserSettings(
  userId: string,
  patch: Database['public']['Tables']['user_settings']['Update']
): Promise<UserSettings> {
  const { data, error } = await db()
    .from('user_settings')
    .update(patch)
    .eq('user_id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ─── Categories & Time Blocks ────────────────────────────────────────────────

export async function fetchCategories(userId: string): Promise<Category[]> {
  const { data, error } = await db()
    .from('categories')
    .select('*')
    .eq('user_id', userId)
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createCategory(userId: string, name: string, color: string): Promise<Category> {
  const slug = slugify(name) || `cat-${Date.now()}`;
  const { data, error } = await db()
    .from('categories')
    .insert({ user_id: userId, name: name.trim(), slug, color, is_system: false })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteCategory(id: string): Promise<void> {
  const { error } = await db().from('categories').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchTimeBlocks(userId: string): Promise<TimeBlock[]> {
  const { data, error } = await db()
    .from('time_blocks')
    .select('*')
    .eq('user_id', userId)
    .order('sort_order', { ascending: true })
    .order('start_time', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createTimeBlock(
  userId: string,
  input: { name: string; start_time: string; end_time: string; color: string; sort_order?: number }
): Promise<TimeBlock> {
  const { data, error } = await db()
    .from('time_blocks')
    .insert({ ...input, user_id: userId, is_default: false })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateTimeBlock(
  id: string,
  patch: Database['public']['Tables']['time_blocks']['Update']
): Promise<TimeBlock> {
  const { data, error } = await db().from('time_blocks').update(patch).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteTimeBlock(id: string): Promise<void> {
  const { error } = await db().from('time_blocks').delete().eq('id', id);
  if (error) throw error;
}

// ─── Priorities (Max 3 per day) ─────────────────────────────────────────────

export async function fetchPriorities(userId: string, date?: string): Promise<Priority[]> {
  let q = db().from('priorities').select('*').eq('user_id', userId);
  if (date) q = q.eq('date', date);
  const { data, error } = await q.order('date', { ascending: false }).order('position', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createPriority(
  userId: string,
  date: string,
  title: string,
  position: number
): Promise<Priority> {
  const { data, error } = await db()
    .from('priorities')
    .insert({ user_id: userId, date, title: title.trim(), position })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updatePriority(
  id: string,
  patch: Database['public']['Tables']['priorities']['Update']
): Promise<Priority> {
  const { data, error } = await db().from('priorities').update(patch).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

export async function deletePriority(id: string): Promise<void> {
  const { error } = await db().from('priorities').delete().eq('id', id);
  if (error) throw error;
}

// ─── Tasks ───────────────────────────────────────────────────────────────────

export async function fetchTasks(userId: string): Promise<Task[]> {
  const { data, error } = await db()
    .from('tasks')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createTask(
  userId: string,
  input: Omit<Database['public']['Tables']['tasks']['Insert'], 'user_id'>
): Promise<Task> {
  const { data, error } = await db()
    .from('tasks')
    .insert({ ...input, user_id: userId })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateTask(
  id: string,
  patch: Database['public']['Tables']['tasks']['Update']
): Promise<Task> {
  const { data, error } = await db().from('tasks').update(patch).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteTask(id: string): Promise<void> {
  const { error } = await db().from('tasks').delete().eq('id', id);
  if (error) throw error;
}

// ─── Planned Activities ──────────────────────────────────────────────────────

export async function fetchPlannedActivities(userId: string): Promise<PlannedActivity[]> {
  const { data, error } = await db()
    .from('planned_activities')
    .select('*')
    .eq('user_id', userId)
    .order('date', { ascending: false })
    .order('start_time', { ascending: true, nullsFirst: false });
  if (error) throw error;
  return data ?? [];
}

export async function createPlannedActivity(
  userId: string,
  input: Omit<Database['public']['Tables']['planned_activities']['Insert'], 'user_id'>
): Promise<PlannedActivity> {
  const { data, error } = await db()
    .from('planned_activities')
    .insert({ ...input, user_id: userId })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updatePlannedActivity(
  id: string,
  patch: Database['public']['Tables']['planned_activities']['Update']
): Promise<PlannedActivity> {
  const { data, error } = await db()
    .from('planned_activities')
    .update(patch)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deletePlannedActivity(id: string): Promise<void> {
  const { error } = await db().from('planned_activities').delete().eq('id', id);
  if (error) throw error;
}

// ─── Activity Logs ───────────────────────────────────────────────────────────

export async function fetchActivityLogs(userId: string): Promise<ActivityLog[]> {
  const { data, error } = await db()
    .from('activity_logs')
    .select('*')
    .eq('user_id', userId)
    .order('date', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createActivityLog(
  userId: string,
  input: Omit<Database['public']['Tables']['activity_logs']['Insert'], 'user_id'>
): Promise<ActivityLog> {
  const { data, error } = await db()
    .from('activity_logs')
    .insert({ ...input, user_id: userId })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateActivityLog(
  id: string,
  patch: Database['public']['Tables']['activity_logs']['Update']
): Promise<ActivityLog> {
  const { data, error } = await db()
    .from('activity_logs')
    .update(patch)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteActivityLog(id: string): Promise<void> {
  const { error } = await db().from('activity_logs').delete().eq('id', id);
  if (error) throw error;
}

// ─── Focus Sessions ──────────────────────────────────────────────────────────

export async function fetchFocusSessions(userId: string): Promise<FocusSession[]> {
  const { data, error } = await db()
    .from('focus_sessions')
    .select('*')
    .eq('user_id', userId)
    .order('started_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return data ?? [];
}

export async function createFocusSession(
  userId: string,
  input: Omit<Database['public']['Tables']['focus_sessions']['Insert'], 'user_id'>
): Promise<FocusSession> {
  const { data, error } = await db()
    .from('focus_sessions')
    .insert({ ...input, user_id: userId })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateFocusSession(
  id: string,
  patch: Database['public']['Tables']['focus_sessions']['Update']
): Promise<FocusSession> {
  const { data, error } = await db()
    .from('focus_sessions')
    .update(patch)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ─── DSA Topics & Sessions ───────────────────────────────────────────────────

export async function fetchDsaTopics(userId: string): Promise<DsaTopic[]> {
  const { data, error } = await db()
    .from('dsa_topics')
    .select('*')
    .eq('user_id', userId)
    .order('is_default', { ascending: false })
    .order('name', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createDsaTopic(userId: string, name: string): Promise<DsaTopic> {
  const slug = slugify(name) || `topic-${Date.now()}`;
  const { data, error } = await db()
    .from('dsa_topics')
    .insert({ user_id: userId, name: name.trim(), slug, is_default: false })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteDsaTopic(id: string): Promise<void> {
  const { error } = await db().from('dsa_topics').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchDsaSessions(userId: string): Promise<DsaSession[]> {
  const { data, error } = await db()
    .from('dsa_sessions')
    .select(
      `
      *,
      dsa_session_topics (
        dsa_topics (*)
      )
    `
    )
    .eq('user_id', userId)
    .order('session_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw error;

  type JoinedRow = DsaSession & {
    dsa_session_topics?: Array<{ dsa_topics: DsaTopic | null }>;
  };

  return ((data ?? []) as unknown as JoinedRow[]).map((row) => {
    const topics = (row.dsa_session_topics ?? [])
      .map((link) => link.dsa_topics)
      .filter((t): t is DsaTopic => Boolean(t));
    const { dsa_session_topics: omit, ...rest } = row;
    void omit;
    return { ...rest, topics };
  });
}

export async function recordDsaSession(input: {
  session_date: string;
  duration_minutes: number;
  session_type: DsaSessionType;
  questions_completed: number;
  notes?: string;
  topic_ids?: string[];
  start_time?: string | null;
  end_time?: string | null;
  focus_session_id?: string | null;
}): Promise<string> {
  const { data, error } = await db().rpc('record_dsa_session', {
    p_session_date: input.session_date,
    p_duration_minutes: input.duration_minutes,
    p_session_type: input.session_type,
    p_questions_completed: input.questions_completed,
    p_notes: input.notes ?? '',
    p_topic_ids: input.topic_ids ?? [],
    p_start_time: input.start_time ?? null,
    p_end_time: input.end_time ?? null,
    p_focus_session_id: input.focus_session_id ?? null,
  });
  if (error) throw error;
  return data;
}

export async function updateDsaSession(
  id: string,
  patch: Database['public']['Tables']['dsa_sessions']['Update'],
  topicIds?: string[]
): Promise<void> {
  const { data: updated, error } = await db()
    .from('dsa_sessions')
    .update(patch)
    .eq('id', id)
    .select('activity_log_id, duration_minutes, session_date, notes')
    .single();
  if (error) throw error;

  if (updated?.activity_log_id && (patch.duration_minutes !== undefined || patch.session_date !== undefined || patch.notes !== undefined)) {
    await db()
      .from('activity_logs')
      .update({
        duration_minutes: updated.duration_minutes,
        date: updated.session_date,
        description: updated.notes,
      })
      .eq('id', updated.activity_log_id);
  }

  if (topicIds !== undefined) {
    const { error: delErr } = await db()
      .from('dsa_session_topics')
      .delete()
      .eq('session_id', id);
    if (delErr) throw delErr;

    if (topicIds.length > 0) {
      const { error: insErr } = await db()
        .from('dsa_session_topics')
        .insert(topicIds.map((topic_id) => ({ session_id: id, topic_id })));
      if (insErr) throw insErr;
    }
  }
}

export async function deleteDsaSession(id: string, activityLogId: string | null): Promise<void> {
  const { error } = await db().from('dsa_sessions').delete().eq('id', id);
  if (error) throw error;
  if (activityLogId) {
    await db().from('activity_logs').delete().eq('id', activityLogId);
  }
}

// ─── Daily Reviews ───────────────────────────────────────────────────────────

export async function fetchDailyReviews(userId: string): Promise<DailyReview[]> {
  const { data, error } = await db()
    .from('daily_reviews')
    .select('*')
    .eq('user_id', userId)
    .order('date', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function upsertDailyReview(
  userId: string,
  input: { date: string; went_well: string; struggled_with: string; improve_tomorrow: string }
): Promise<DailyReview> {
  const { data, error } = await db()
    .from('daily_reviews')
    .upsert({ user_id: userId, ...input }, { onConflict: 'user_id,date' })
    .select()
    .single();
  if (error) throw error;
  return data;
}
