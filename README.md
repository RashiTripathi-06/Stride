# Stride

**Progress, one session at a time.**  
**Live App:** [stride-alpha-flame.vercel.app](https://stride-alpha-flame.vercel.app/)

---

## The Problem With Every Other Tracker

Most people end the day wondering where the time went.

Standard to-do apps give you an endless checklist with no sense of time. When you treat the whole day as one giant list, one bad morning triggers the *"what-the-hell effect"* — you miss a 10 AM goal and mentally write off the rest of the day.

Meanwhile, DSA and placement prep trackers force you into maintaining a massive database of individual question titles, tags, and difficulty ratings — turning a 90-minute study session into 15 minutes of data entry.

**Stride fixes both.** It combines **part-of-day time-blocking** with **zero-friction DSA session tracking** so you can plan your day, execute without guilt, and see where your hours actually went.

---

## The Psychology & Principles Behind Stride

Stride is built on four proven ideas from engineers, founders, and researchers:

- **Day-Tight Compartments (Sir William Osler & Dale Carnegie):** Instead of treating the day as one fragile unit, Stride splits your day into independent blocks (**Morning, Afternoon, Evening, Night**, or your own custom intervals). If your morning goes off track, you close the door on it and get a fresh start in the afternoon.
- **Time-Block Planning (Cal Newport, *Deep Work*):** An unstructured to-do list lets reactive work eat your hours. Assigning work to concrete blocks forces you to confront how much time you actually have.
- **Maker's Schedule (Paul Graham):** Deep technical work — like DSA or building projects — needs protected macro-blocks. Stride separates *planned blocks* from *actual logged time* so you can see whether your deep-work blocks actually happened.
- **Timeboxing Over Checklists (Nir Eyal, *Indistractable*):** You can't measure whether you stayed on track if you never defined what you were supposed to be doing at a given hour. Stride's **Compare** view puts your planned blocks side-by-side with your real logs.

---

## Why Stride Is Different

| Usual Productivity / DSA Trackers | Stride |
| --- | --- |
| Endless, guilt-inducing priority lists | **Hard-capped at 3 daily priorities** (enforced in UI & PostgreSQL) |
| Whole-day pass/fail mindset | **Independent time blocks** — win the afternoon even if the morning slipped |
| Bloated LeetCode clones requiring question-by-question entry | **Session-first DSA tracking**: pick session type, enter **how many questions you completed**, add a short note, done in 5 seconds |
| `setInterval` timers that break on refresh | **Timestamp-based Focus Timer** that survives page refreshes, tab sleep, and navigation |
| Fake productivity scores & "wasted time" shaming | **Overlap-free actuals** — unplanned work is tracked honestly as unplanned |

---

## Core Features

- **Today Dashboard:** Top 3 priorities, due/overdue/pending tasks, persistent Focus Timer, DSA daily target progress, planned schedule, quick activity logging, and optional end-of-day reflection.
- **Planner (Daily & Weekly):** Schedule activities inside custom time blocks, link optional tasks, and track status (`planned`, `in_progress`, `completed`, `partial`, `cancelled`).
- **DSA Preparation Module:** Start a timed DSA session or log manually across 6 session types (*Learning concepts, Solving problems, Revising previous concepts, Timed practice, Mock interview, Contest practice*), manual question count, expandable session notes, and optional topic tags.
- **Compare (Planned vs. Actual):** Daily and weekly breakdown of planned vs. overlap-free actual time, DSA target vs. actual, and unplanned work.
- **Insights & History:** 7 / 30 / 90-day Recharts analytics and a clickable monthly calendar to inspect any past day's plans, logs, DSA notes, and reflections.
- **Settings & Migration:** Custom categories, custom time blocks, custom DSA topics, JSON/CSV exports, and a built-in `localStorage` migration tool.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4, React Router, TanStack Query, Zod, Recharts, `date-fns`, `lucide-react`
- **Backend & Database:** Supabase (PostgreSQL, Auth, Row Level Security, SQL migrations, transactional `record_dsa_session` RPC)
- **Testing & CI:** Vitest, React Testing Library, ESLint, Prettier, GitHub Actions
- **Hosting:** Vercel

---

## Local Setup

1. Clone and install:
   ```bash
   git clone https://github.com/RashiTripathi-06/stride.git
   cd stride
   npm install
   ```

2. Copy `.env.example` to `.env` and add your Supabase credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```

3. Run [supabase/migrations/20261221000001_initial_schema.sql](supabase/migrations/20261221000001_initial_schema.sql) in your Supabase SQL Editor.

4. Start the dev server:
   ```bash
   npm run dev
   ```

### Verification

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
