# Database Design & Supabase Guide

## Entity-Relationship Diagram

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : has
    AUTH_USERS ||--|| USER_SETTINGS : has
    AUTH_USERS ||--o{ CATEGORIES : owns
    AUTH_USERS ||--o{ TIME_BLOCKS : owns
    AUTH_USERS ||--o{ PRIORITIES : owns
    AUTH_USERS ||--o{ TASKS : owns
    AUTH_USERS ||--o{ PLANNED_ACTIVITIES : owns
    AUTH_USERS ||--o{ FOCUS_SESSIONS : owns
    AUTH_USERS ||--o{ ACTIVITY_LOGS : owns
    AUTH_USERS ||--o{ DSA_TOPICS : owns
    AUTH_USERS ||--o{ DSA_SESSIONS : owns
    AUTH_USERS ||--o{ STUDY_GOALS : owns
    AUTH_USERS ||--o{ DAILY_REVIEWS : owns

    CATEGORIES ||--o{ TASKS : categorizes
    CATEGORIES ||--o{ PLANNED_ACTIVITIES : categorizes
    CATEGORIES ||--o{ ACTIVITY_LOGS : categorizes
    TIME_BLOCKS ||--o{ PLANNED_ACTIVITIES : schedules
    TIME_BLOCKS ||--o{ ACTIVITY_LOGS : groups
    TASKS ||--o{ PLANNED_ACTIVITIES : links
    PLANNED_ACTIVITIES ||--o{ ACTIVITY_LOGS : tracks
    FOCUS_SESSIONS ||--o| ACTIVITY_LOGS : produces
    FOCUS_SESSIONS ||--o| DSA_SESSIONS : produces
    ACTIVITY_LOGS ||--o| DSA_SESSIONS : backs
    DSA_SESSIONS ||--o{ DSA_SESSION_TOPICS : tagged_with
    DSA_TOPICS ||--o{ DSA_SESSION_TOPICS : used_in
```

## Migrations

- `supabase/migrations/20261221000001_initial_schema.sql`:
  - Creates all 14 tables with UUID primary keys, foreign keys, indexes, and `CHECK` constraints.
  - Adds `enforce_max_three_priorities()` trigger on `priorities` to enforce the 3-priority daily limit at the database level.
  - Enables Row Level Security (RLS) on every table with ownership policies scoped to `auth.uid()`.
  - Creates `seed_user_defaults()` and `handle_new_user()` trigger on `auth.users` to provision default categories, time blocks, and 18 DSA topics on signup.
  - Defines transactional RPC `record_dsa_session(...)` so saving a DSA study session atomically creates the `dsa_sessions` row, `dsa_session_topics` links, and unified `activity_logs` row.

## Local & Hosted Setup

1. Create a Supabase project (separate projects for development and production).
2. In the Supabase SQL Editor (or via Supabase CLI `supabase db push`), execute `supabase/migrations/20261221000001_initial_schema.sql`.
3. Copy `Project URL` and `anon public` key into `.env` as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

## Backup & Restore

- Users can export their full account dataset as JSON or CSV from **Settings → Data & Account**.
- For full PostgreSQL backups, use Supabase Dashboard → Database → Backups or `pg_dump` against your project's connection string (never commit dumps to Git).
