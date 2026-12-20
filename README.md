# Stride

Personal productivity and DSA placement preparation application featuring study session tracking, spaced revision and productivity analytics.

> **Current Repository State:** This repository is initialized with the baseline **Daily Planner** web application (a client-side React + TypeScript + Vite app persisted in `localStorage`). It serves as the starting foundation that will be evolved into **Stride**.

## Current Features

- **Onboarding & Local Profile**: First-run profile setup stored locally in the browser (`localStorage`).
- **Today Dashboard**:
  - **Priorities (MITs)**: Add, complete, and remove daily Most Important Tasks.
  - **Tasks**: Daily to-do list management.
  - **Focus Timer**: Built-in countdown timer (25-minute default) with custom session labels, completion audio chime, and browser notifications.
  - **Time Blocks**: Organize each day across four blocks (`Morning`, `Afternoon`, `Evening`, `Night`) for planning activities and logging actual durations across 10 activity modes (`Deep Work`, `Tasks`, `Meeting`, `Learning`, `Exercise`, `Break`, `Comms`, `Creative`, `Personal`, `Wasted`).
- **Compare View**: Compare planned activities against logged time for any selected date.
- **History View**: Review past logged activity and track daily logging streaks.
- **Settings**: Update profile name, export/import all local data as JSON, and clear local storage.
- **Theme Support**: Light and dark mode with system-preference detection.

## Tech Stack

- **Framework**: React 19
- **Language**: TypeScript 5.9
- **Build Tool**: Vite 7 (`vite-plugin-singlefile`)
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`), `clsx`, `tailwind-merge`
- **Date Utilities**: `date-fns`
- **Persistence**: Browser `localStorage` (offline-first, no backend required)

## Project Structure

```text
├── docs/
│   └── ARCHITECTURE.md   # Current architecture, data model, and planned roadmap
├── src/
│   ├── utils/
│   │   └── cn.ts         # Class name utility
│   ├── App.tsx           # Main application UI and views
│   ├── index.css         # Global styles and Tailwind CSS entry
│   ├── main.tsx          # React DOM entry point
│   ├── storage.ts        # localStorage persistence, export/import, streak logic
│   └── types.ts          # Domain types, time blocks, and activity modes
├── index.html            # HTML entry point
├── package.json          # Scripts and dependencies
├── tsconfig.json         # TypeScript configuration
└── vite.config.ts        # Vite and Tailwind plugin configuration
```

## Local Setup

### Prerequisites

- Node.js (v18+ recommended)
- npm

### Installation & Running

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. Build for production:
   ```bash
   npm run build
   ```

4. Preview the production build:
   ```bash
   npm run preview
   ```

> **Environment Variables:** No environment variables or API keys are required for the current application.

## Documentation

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for details on the current data model, storage layer, and planned Stride architecture.

## License

This project is licensed under the [MIT License](LICENSE).
