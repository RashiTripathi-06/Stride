# Stride

**Live App:** [stride-alpha-flame.vercel.app](https://stride-alpha-flame.vercel.app/)

I built Stride because normal to-do apps and LeetCode trackers didn't match how I actually work. To-do lists don't show where your day went, and most DSA trackers force you into logging every single problem title instead of just tracking whether you showed up and put in the hours.

Stride is built around **day-blocking** — splitting the day into custom time blocks, planning what you intend to do, tracking what actually happened, and keeping a lightweight log of DSA study sessions alongside your regular classes, projects, and tasks.

---

## What It Solves

- **Day-blocking instead of endless lists:** Plan activities inside customizable time blocks (e.g., Morning, Afternoon, Evening, Night, or your own intervals) and compare what you planned against what you actually logged.
- **Top 3 priorities:** Each day is capped at 3 priorities (enforced at the database level) so you don't turn your priority list into another backlog.
- **Frictionless DSA tracking:** Start a focus timer or log a session in seconds — pick the session type (concepts, problem solving, revision, timed practice, mock interview, contest), enter **how many questions you completed**, and jot down short notes on what clicked or what to revisit. No question-database maintenance.
- **Timer that doesn't lose your session:** The focus timer uses timestamps rather than `setInterval` ticks, so refreshing the page or switching tabs doesn't break it.
- **Honest comparison & analytics:** See planned vs. overlap-free actual time, category breakdowns, and DSA study trends without inflated productivity scores. Unplanned work is tracked as unplanned — not labelled as wasted time.

---

## Core Pages

- **Today:** Daily priorities (max 3), tasks (today, overdue, pending, completed), focus timer, DSA daily target progress, schedule, quick logging, and optional end-of-day reflection.
- **Planner:** Daily and weekly calendar views with custom time blocks, expected durations, and status tracking (`planned`, `in_progress`, `completed`, `partial`, `cancelled`).
- **DSA:** Overview, filterable session history with expandable notes, optional topic tags (18 defaults + custom topics), and session/topic analytics.
- **Compare:** Side-by-side daily and weekly planned vs. actual time, DSA target vs. actual, and unplanned work.
- **Insights:** 7 / 30 / 90-day charts for tracked hours, category allocation, DSA study time, and questions completed.
- **History:** Monthly calendar with search and category filters; click any date to inspect that day's plans, logs, priorities, tasks, DSA notes, and reflection.
- **Settings:** Study targets, light/dark/system theme, custom categories, custom time blocks, custom DSA topics, JSON/CSV export, and a `localStorage` migration tool for importing data from the earlier planner version.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4, React Router, TanStack Query, Zod, Recharts, `date-fns`, `lucide-react`
- **Backend & Database:** Supabase (PostgreSQL, Auth, Row Level Security, SQL migrations, transactional `record_dsa_session` RPC)
- **Testing & CI:** Vitest, React Testing Library, ESLint, Prettier, GitHub Actions
- **Hosting:** Vercel

---

## Local Setup

1. Clone the repository and install dependencies:
   ```bash
   git clone https://github.com/RashiTripathi-06/stride.git
   cd stride
   npm install
   ```

2. Create `.env` from `.env.example` and add your Supabase project URL and publishable/anon key:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```

3. Run [supabase/migrations/20261221000001_initial_schema.sql](supabase/migrations/20261221000001_initial_schema.sql) in your Supabase SQL Editor.

4. Start the dev server:
   ```bash
   npm run dev
   ```

### Checks

```bash
npm run typecheck
npm run lint
npm run test:run
npm run build
```

---

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Folder structure and system overview
- [docs/DATABASE.md](docs/DATABASE.md) — PostgreSQL schema, ER diagram, RLS policies, and backup notes
- [SECURITY.md](SECURITY.md) — Auth, RLS isolation, and key hygiene
- [CONTRIBUTING.md](CONTRIBUTING.md) — Development workflow

---

## License

[MIT](LICENSE)
