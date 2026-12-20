-- Stride Initial PostgreSQL Schema & Row Level Security
-- Migration: 20261221000001_initial_schema.sql

create extension if not exists "pgcrypto";

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ============================================================================
-- 1. PROFILES & USER SETTINGS
-- ============================================================================

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create table public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'system' check (theme in ('system', 'light', 'dark')),
  daily_dsa_target_minutes integer not null default 90 check (daily_dsa_target_minutes >= 0 and daily_dsa_target_minutes <= 1440),
  daily_productivity_target_minutes integer not null default 240 check (daily_productivity_target_minutes >= 0 and daily_productivity_target_minutes <= 1440),
  daily_question_target integer not null default 3 check (daily_question_target >= 0 and daily_question_target <= 100),
  preferred_study_days integer[] not null default '{1,2,3,4,5,6}',
  default_focus_minutes integer not null default 25 check (default_focus_minutes > 0 and default_focus_minutes <= 240),
  timezone text not null default 'UTC',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_user_settings_updated_at
  before update on public.user_settings
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 2. CATEGORIES & TIME BLOCKS
-- ============================================================================

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  slug text not null check (char_length(trim(slug)) > 0),
  color text not null default '#4F46E5',
  is_system boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  unique (user_id, slug)
);

create index idx_categories_user on public.categories(user_id);

create table public.time_blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  start_time time not null,
  end_time time not null,
  color text not null default '#4F46E5',
  sort_order integer not null default 0,
  is_default boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  check (end_time > start_time)
);

create index idx_time_blocks_user on public.time_blocks(user_id);

-- ============================================================================
-- 3. PRIORITIES (MAX 3 PER USER PER DAY ENFORCED AT DB LEVEL)
-- ============================================================================

create table public.priorities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  title text not null check (char_length(trim(title)) > 0),
  position smallint not null check (position between 1 and 3),
  is_completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index idx_priorities_user_date on public.priorities(user_id, date);

create trigger trg_priorities_updated_at
  before update on public.priorities
  for each row execute function public.set_updated_at();

create or replace function public.enforce_max_three_priorities()
returns trigger
language plpgsql
as $$
declare
  existing_count integer;
begin
  select count(*) into existing_count
  from public.priorities
  where user_id = new.user_id and date = new.date;

  if existing_count >= 3 then
    raise exception 'Maximum of 3 priorities per day allowed for date %', new.date
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger trg_enforce_max_three_priorities
  before insert on public.priorities
  for each row execute function public.enforce_max_three_priorities();

-- ============================================================================
-- 4. TASKS
-- ============================================================================

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  description text not null default '',
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'completed', 'cancelled')),
  due_date date,
  scheduled_time time,
  category_id uuid references public.categories(id) on delete set null,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index idx_tasks_user_status on public.tasks(user_id, status);
create index idx_tasks_user_due_date on public.tasks(user_id, due_date);

create trigger trg_tasks_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 5. PLANNED ACTIVITIES
-- ============================================================================

create table public.planned_activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  title text not null check (char_length(trim(title)) > 0),
  description text not null default '',
  category_id uuid references public.categories(id) on delete set null,
  time_block_id uuid references public.time_blocks(id) on delete set null,
  task_id uuid references public.tasks(id) on delete set null,
  start_time time,
  end_time time,
  expected_duration_minutes integer not null default 30 check (expected_duration_minutes >= 0 and expected_duration_minutes <= 1440),
  status text not null default 'planned' check (status in ('planned', 'in_progress', 'completed', 'partial', 'cancelled')),
  is_dsa boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (start_time is null or end_time is null or end_time >= start_time)
);

create index idx_planned_activities_user_date on public.planned_activities(user_id, date);

create trigger trg_planned_activities_updated_at
  before update on public.planned_activities
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 6. FOCUS SESSIONS
-- ============================================================================

create table public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null default 'Focus session',
  category_id uuid references public.categories(id) on delete set null,
  planned_activity_id uuid references public.planned_activities(id) on delete set null,
  is_dsa boolean not null default false,
  target_duration_minutes integer not null check (target_duration_minutes > 0 and target_duration_minutes <= 480),
  actual_duration_minutes integer not null default 0 check (actual_duration_minutes >= 0),
  status text not null default 'running' check (status in ('running', 'paused', 'completed', 'interrupted')),
  started_at timestamptz not null default timezone('utc', now()),
  ended_at timestamptz,
  paused_seconds integer not null default 0 check (paused_seconds >= 0),
  last_paused_at timestamptz,
  logged_to_activity boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (ended_at is null or ended_at >= started_at)
);

create index idx_focus_sessions_user on public.focus_sessions(user_id, started_at desc);

create trigger trg_focus_sessions_updated_at
  before update on public.focus_sessions
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 7. ACTIVITY LOGS
-- ============================================================================

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  title text not null check (char_length(trim(title)) > 0),
  description text not null default '',
  category_id uuid references public.categories(id) on delete set null,
  time_block_id uuid references public.time_blocks(id) on delete set null,
  planned_activity_id uuid references public.planned_activities(id) on delete set null,
  focus_session_id uuid unique references public.focus_sessions(id) on delete set null,
  start_time timestamptz,
  end_time timestamptz,
  duration_minutes integer not null check (duration_minutes >= 0 and duration_minutes <= 1440),
  source text not null default 'manual' check (source in ('manual', 'timer', 'dsa', 'import')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (start_time is null or end_time is null or end_time >= start_time)
);

create index idx_activity_logs_user_date on public.activity_logs(user_id, date desc);

create trigger trg_activity_logs_updated_at
  before update on public.activity_logs
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 8. DSA MODULE (TOPICS, SESSIONS, SESSION-TOPIC LINKS, GOALS)
-- ============================================================================

create table public.dsa_topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  slug text not null check (char_length(trim(slug)) > 0),
  is_default boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  unique (user_id, slug)
);

create index idx_dsa_topics_user on public.dsa_topics(user_id);

create table public.dsa_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_date date not null,
  start_time timestamptz,
  end_time timestamptz,
  duration_minutes integer not null check (duration_minutes > 0 and duration_minutes <= 1440),
  session_type text not null check (
    session_type in (
      'learning_concepts',
      'solving_problems',
      'revising_concepts',
      'timed_practice',
      'mock_interview',
      'contest_practice'
    )
  ),
  questions_completed integer not null default 0 check (questions_completed >= 0 and questions_completed <= 500),
  notes text not null default '',
  focus_session_id uuid unique references public.focus_sessions(id) on delete set null,
  activity_log_id uuid unique references public.activity_logs(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (start_time is null or end_time is null or end_time >= start_time)
);

create index idx_dsa_sessions_user_date on public.dsa_sessions(user_id, session_date desc);

create trigger trg_dsa_sessions_updated_at
  before update on public.dsa_sessions
  for each row execute function public.set_updated_at();

create table public.dsa_session_topics (
  session_id uuid not null references public.dsa_sessions(id) on delete cascade,
  topic_id uuid not null references public.dsa_topics(id) on delete cascade,
  primary key (session_id, topic_id)
);

create table public.study_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  target_hours_per_week numeric(5,2) not null default 10 check (target_hours_per_week >= 0),
  target_questions_per_week integer not null default 15 check (target_questions_per_week >= 0),
  start_date date not null default current_date,
  end_date date,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (end_date is null or end_date >= start_date)
);

create index idx_study_goals_user on public.study_goals(user_id);

-- ============================================================================
-- 9. DAILY REVIEWS (REFLECTIONS)
-- ============================================================================

create table public.daily_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  went_well text not null default '',
  struggled_with text not null default '',
  improve_tomorrow text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, date)
);

create index idx_daily_reviews_user_date on public.daily_reviews(user_id, date desc);

create trigger trg_daily_reviews_updated_at
  before update on public.daily_reviews
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 10. ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.user_settings enable row level security;
alter table public.categories enable row level security;
alter table public.time_blocks enable row level security;
alter table public.priorities enable row level security;
alter table public.tasks enable row level security;
alter table public.planned_activities enable row level security;
alter table public.focus_sessions enable row level security;
alter table public.activity_logs enable row level security;
alter table public.dsa_topics enable row level security;
alter table public.dsa_sessions enable row level security;
alter table public.dsa_session_topics enable row level security;
alter table public.study_goals enable row level security;
alter table public.daily_reviews enable row level security;

create policy "profiles_own" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "user_settings_own" on public.user_settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "categories_own" on public.categories
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "time_blocks_own" on public.time_blocks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "priorities_own" on public.priorities
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "tasks_own" on public.tasks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "planned_activities_own" on public.planned_activities
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "focus_sessions_own" on public.focus_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "activity_logs_own" on public.activity_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "dsa_topics_own" on public.dsa_topics
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "dsa_sessions_own" on public.dsa_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "dsa_session_topics_own" on public.dsa_session_topics
  for all using (
    exists (
      select 1 from public.dsa_sessions s
      where s.id = session_id and s.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.dsa_sessions s
      where s.id = session_id and s.user_id = auth.uid()
    )
  );

create policy "study_goals_own" on public.study_goals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "daily_reviews_own" on public.daily_reviews
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- 11. NEW USER BOOTSTRAP TRIGGER & TRANSACTIONAL RPC
-- ============================================================================

create or replace function public.seed_user_defaults(target_user_id uuid, display_name text default '')
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (target_user_id, coalesce(display_name, ''))
  on conflict (id) do nothing;

  insert into public.user_settings (user_id)
  values (target_user_id)
  on conflict (user_id) do nothing;

  insert into public.categories (user_id, name, slug, color, is_system, sort_order) values
    (target_user_id, 'DSA',       'dsa',       '#4F46E5', true, 1),
    (target_user_id, 'Academics', 'academics', '#0284C7', true, 2),
    (target_user_id, 'Projects',  'projects',  '#7C3AED', true, 3),
    (target_user_id, 'Coding',    'coding',    '#0D9488', true, 4),
    (target_user_id, 'Work',      'work',      '#D97706', true, 5),
    (target_user_id, 'Exercise',  'exercise',  '#16A34A', true, 6),
    (target_user_id, 'Personal',  'personal',  '#EA580C', true, 7),
    (target_user_id, 'Break',     'break',     '#64748B', true, 8),
    (target_user_id, 'Other',     'other',     '#6B7280', true, 9)
  on conflict (user_id, slug) do nothing;

  if not exists (select 1 from public.time_blocks where user_id = target_user_id) then
    insert into public.time_blocks (user_id, name, start_time, end_time, color, sort_order, is_default) values
      (target_user_id, 'Morning',   '05:00', '12:00', '#D97706', 1, true),
      (target_user_id, 'Afternoon', '12:00', '17:00', '#16A34A', 2, true),
      (target_user_id, 'Evening',   '17:00', '21:00', '#4F46E5', 3, true),
      (target_user_id, 'Night',     '21:00', '23:59', '#7C3AED', 4, true);
  end if;

  insert into public.dsa_topics (user_id, name, slug, is_default) values
    (target_user_id, 'Arrays and Hashing',    'arrays-and-hashing',    true),
    (target_user_id, 'Two Pointers',          'two-pointers',          true),
    (target_user_id, 'Sliding Window',        'sliding-window',        true),
    (target_user_id, 'Stack and Queue',       'stack-and-queue',       true),
    (target_user_id, 'Binary Search',         'binary-search',         true),
    (target_user_id, 'Linked Lists',          'linked-lists',          true),
    (target_user_id, 'Recursion',             'recursion',             true),
    (target_user_id, 'Backtracking',          'backtracking',          true),
    (target_user_id, 'Trees',                 'trees',                 true),
    (target_user_id, 'Binary Search Trees',   'binary-search-trees',   true),
    (target_user_id, 'Heaps',                 'heaps',                 true),
    (target_user_id, 'Greedy Algorithms',     'greedy-algorithms',     true),
    (target_user_id, 'Graphs',                'graphs',                true),
    (target_user_id, 'Dynamic Programming',   'dynamic-programming',   true),
    (target_user_id, 'Tries',                 'tries',                 true),
    (target_user_id, 'Bit Manipulation',      'bit-manipulation',      true),
    (target_user_id, 'Intervals',             'intervals',             true),
    (target_user_id, 'Prefix Sums',           'prefix-sums',           true)
  on conflict (user_id, slug) do nothing;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.seed_user_defaults(
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, ''), '@', 1))
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Transactional RPC: save a DSA session + topic tags + unified activity log atomically
create or replace function public.record_dsa_session(
  p_session_date date,
  p_duration_minutes integer,
  p_session_type text,
  p_questions_completed integer,
  p_notes text default '',
  p_topic_ids uuid[] default '{}',
  p_start_time timestamptz default null,
  p_end_time timestamptz default null,
  p_focus_session_id uuid default null
)
returns uuid
language plpgsql
security invoker
as $$
declare
  v_user_id uuid := auth.uid();
  v_dsa_category_id uuid;
  v_activity_log_id uuid;
  v_session_id uuid;
  v_topic_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select id into v_dsa_category_id
  from public.categories
  where user_id = v_user_id and slug = 'dsa'
  limit 1;

  insert into public.activity_logs (
    user_id, date, title, description, category_id, focus_session_id,
    start_time, end_time, duration_minutes, source
  )
  values (
    v_user_id,
    p_session_date,
    'DSA: ' || replace(initcap(replace(p_session_type, '_', ' ')), 'Dsa', 'DSA'),
    coalesce(p_notes, ''),
    v_dsa_category_id,
    p_focus_session_id,
    p_start_time,
    p_end_time,
    p_duration_minutes,
    'dsa'
  )
  returning id into v_activity_log_id;

  insert into public.dsa_sessions (
    user_id, session_date, start_time, end_time, duration_minutes,
    session_type, questions_completed, notes, focus_session_id, activity_log_id
  )
  values (
    v_user_id, p_session_date, p_start_time, p_end_time, p_duration_minutes,
    p_session_type, p_questions_completed, coalesce(p_notes, ''), p_focus_session_id, v_activity_log_id
  )
  returning id into v_session_id;

  if p_topic_ids is not null then
    foreach v_topic_id in array p_topic_ids loop
      insert into public.dsa_session_topics (session_id, topic_id)
      values (v_session_id, v_topic_id)
      on conflict do nothing;
    end loop;
  end if;

  if p_focus_session_id is not null then
    update public.focus_sessions
    set logged_to_activity = true
    where id = p_focus_session_id and user_id = v_user_id;
  end if;

  return v_session_id;
end;
$$;
