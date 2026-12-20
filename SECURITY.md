# Security Policy

## Reporting a Vulnerability

If you discover a security issue in Stride, please do not open a public issue with sensitive details. Report it privately to the repository maintainer.

## Security Architecture

- **Authentication**: Handled by Supabase Auth with persisted sessions and auto-refreshing tokens.
- **Database Isolation**: Row Level Security (RLS) is enabled on all 14 user-owned PostgreSQL tables in `supabase/migrations/20261221000001_initial_schema.sql`. Every policy restricts access to `auth.uid() = user_id` (or `auth.uid() = id` on `profiles`, and parent session ownership on `dsa_session_topics`).
- **Frontend Key Hygiene**: Only the public `VITE_SUPABASE_ANON_KEY` is used in the client bundle. The Supabase `service_role` key must never be exposed in frontend code or committed to Git.
- **Data Integrity**: Database `CHECK` constraints enforce non-negative durations, non-negative question counts, valid time ranges (`end >= start`), unique `focus_session_id` on `activity_logs` to prevent duplicate timer logs, and a `BEFORE INSERT` trigger (`enforce_max_three_priorities`) enforcing the 3-priority daily limit.
