# Stride

**Progress, one session at a time.**

Stride is a personal productivity and DSA placement-preparation platform built to help you plan your days, track actual work, maintain DSA study consistency, and understand your progress over time.

> **Core Workflow:** `PLAN → EXECUTE → TRACK → REVIEW → IMPROVE`

---

## Features

### 1. Today Dashboard
- **Daily Priorities (Max 3):** Define, edit, reorder, complete, and remove up to 3 priorities per day (enforced in both UI and PostgreSQL trigger).
- **Task Management:** Track tasks due today, pending, overdue, and completed with priority, category, due date, and scheduled time.
- **DSA Overview:** Daily DSA time target vs. actual time, questions completed today, session count, and latest session notes.
- **Focus Timer:** Timestamp-accurate countdown timer (15m, 25m, 45m, 60m, or custom) that survives page refreshes, tab inactivity, and navigation. Supports DSA mode and prevents duplicate activity logs.
- **Quick Logging & Daily Reflection:** Fast activity logging and optional daily reflection prompts (*What went well*, *What I struggled with*, *What to improve tomorrow*).

### 2. Daily & Weekly Planner
- Plan activities with start/end times, expected duration, category, description, and optional task association.
- Switch between Daily and Weekly calendar views.
- Customize time blocks (add/remove beyond Morning, Afternoon, Evening, Night).
- Track activity status (`planned`, `in_progress`, `completed`, `partial`, `cancelled`).

### 3. DSA Preparation Module
- **Session-first workflow:** Start a timed DSA session or manually log a session in seconds.
- **Session types:** Learning concepts, Solving problems, Revising previous concepts, Timed practice, Mock interview, Contest practice.
- **Simple, honest tracking:** Enter duration, **how many questions you completed** (manual numeric input), optional short **Session Notes**, and optional topic tags (18 suggested topics + custom topics).
- **Chronological Session History:** Expandable notes, editable sessions, and filters by date range, session type, and topic.
- **DSA Analytics:** Total, weekly, and monthly hours, question counts, average questions per session, consistency streak, time by session type, and time by topic.

### 4. Compare (Planned vs. Actual)
- Daily and weekly comparison of planned vs. overlap-free actual time, planned vs. completed activities, planned vs. actual DSA time, task completion, and unplanned work.

### 5. Insights & History
- **Insights:** 7/30/90-day Recharts visualizations for daily productivity trends, category allocation, DSA study minutes, and questions completed.
- **History:** Interactive monthly calendar with search and category filters; click any date for a complete breakdown of plans, logs, priorities, tasks, DSA sessions, focus runs, and reflections.

### 6. Settings & Legacy Data Migration
- Configure daily DSA/productivity/question targets, preferred study days, default focus duration, theme (`system`, `light`, `dark`), custom categories, custom time blocks, and custom DSA topics.
- Export full data as JSON or CSV.
- Built-in **Legacy LocalStorage Migration Utility** to preview, back up, validate, and import records from the earlier Daily Planner version.

---

## Technology Stack

- **Frontend:** React 19, TypeScript, Vite 7, Tailwind CSS 4, React Router, TanStack Query, React Hook Form, Zod, Recharts, `date-fns`, `lucide-react`
- **Backend & Database:** Supabase (PostgreSQL, Supabase Auth, Row Level Security, SQL Migrations & Transactional RPCs)
- **Testing & Quality:** Vitest, React Testing Library, ESLint, Prettier, GitHub Actions CI
- **Deployment:** Vercel (SPA routing via `vercel.json`)

---

## Architecture & Database Design

- **Architecture:** Feature-oriented modular frontend with separated pure domain logic (`timerMath`, `dsaAnalytics`, `compareMath`, `computeOverlapFreeMinutes`) and centralized Zod validation. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
- **Database Schema & ER Diagram:** 14 PostgreSQL tables (`profiles`, `user_settings`, `categories`, `time_blocks`, `priorities`, `tasks`, `planned_activities`, `focus_sessions`, `activity_logs`, `dsa_topics`, `dsa_sessions`, `dsa_session_topics`, `study_goals`, `daily_reviews`) with UUID keys, foreign keys, `CHECK` constraints, triggers, and RLS. See [docs/DATABASE.md](docs/DATABASE.md).

---

## Local Setup

### Prerequisites
- Node.js 18+ (22 recommended)
- npm
- A Supabase project

### 1. Clone & Install
```bash
git clone https://github.com/RashiTripathi-06/stride.git
cd stride
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Fill in your **development** Supabase project credentials:
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### 3. Run Database Migrations
Run [supabase/migrations/20261221000001_initial_schema.sql](supabase/migrations/20261221000001_initial_schema.sql) in your Supabase SQL Editor (or via `supabase db push`).

### 4. Start Development Server
```bash
npm run dev
```

---

## Testing & Verification

```bash
npm run typecheck   # TypeScript strict check
npm run lint        # ESLint
npm run test:run    # Vitest unit & integration tests
npm run build       # Production Vite build
```

---

## Deployment (Vercel)

1. Import the `stride` repository in Vercel.
2. Add production environment variables in Vercel Project Settings:
   - `VITE_SUPABASE_URL` (production Supabase project)
   - `VITE_SUPABASE_ANON_KEY` (production anon key)
3. Ensure your production Supabase project has `supabase/migrations/20261221000001_initial_schema.sql` applied and your Vercel domain added under **Supabase Auth → URL Configuration → Site URL / Redirect URLs**.
4. Deploy — `vercel.json` handles client-side route rewrites automatically.

---

## Security Considerations

- Row Level Security (RLS) is enabled on all user-owned tables; policies enforce `auth.uid() = user_id`.
- Only the public `VITE_SUPABASE_ANON_KEY` is exposed to the browser; `service_role` keys are never used in frontend code.
- See [SECURITY.md](SECURITY.md) for details.

---

## Future Roadmap

- Playwright end-to-end test suite against an ephemeral Supabase local instance
- Study goal progress tracking UI backed by `study_goals`
- Spaced-revision reminders based on DSA session notes

---

## License

Licensed under the [MIT License](LICENSE).
