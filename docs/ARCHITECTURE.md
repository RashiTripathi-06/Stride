# Architecture Overview

## Current Baseline (Daily Planner)

The current codebase is a single-page client-side application built with React 19, TypeScript, Vite, and Tailwind CSS v4.

### Core Modules

- **`src/types.ts`**: Defines the core domain models:
  - `TimeBlock`: `'morning' | 'afternoon' | 'evening' | 'night'`
  - `ActivityMode` & `MODES`: 10 predefined categories (`deep-work`, `tasks`, `meeting`, `learning`, `exercise`, `break`, `comms`, `creative`, `personal`, `wasted`)
  - `PlannedActivity`, `LoggedActivity`, `TodoItem`, `MITItem`, `UserProfile`
- **`src/storage.ts`**: Handles `localStorage` persistence under `dp_*` keys (`dp_planned`, `dp_logged`, `dp_profile`, `dp_todos`, `dp_mits`, `dp_theme`), JSON export/import, data reset, and daily logging streak calculation.
- **`src/App.tsx`**: Implements the four main views (`today`, `compare`, `history`, `settings`), onboarding (`SetupCard`), focus timer (`TimerSection`), time-block planner/logger (`BlocksSection`, `EntryModal`), and theme switching.

### Build & Bundling

- `vite.config.ts` uses `@vitejs/plugin-react`, `@tailwindcss/vite`, and `vite-plugin-singlefile` to produce a self-contained production bundle in `dist/`.

## Planned Direction (Stride)

The repository will be incrementally evolved from this baseline into **Stride**, adding:

- Study session tracking tailored for DSA & placement preparation
- Spaced repetition / revision scheduling
- Productivity and preparation analytics
- Modularized components and state management
