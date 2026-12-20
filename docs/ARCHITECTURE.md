# Stride Architecture

## System Overview

```mermaid
flowchart LR
    UI["React 19 + Tailwind CSS 4"] --> Router["React Router v7"]
    Router --> Pages["Today · Planner · DSA · Compare · Insights · History · Settings"]
    Pages --> TQ["TanStack Query v5"]
    Pages --> Timer["Timestamp Focus Timer (localStorage + Sync)"]
    TQ --> API["Typed Supabase API Layer (src/lib/supabase/api.ts)"]
    API --> Supa["Supabase (PostgreSQL + Auth + RLS)"]
```

## Folder Structure

```text
├── .github/workflows/ci.yml              # Typecheck, lint, test, and build CI
├── docs/
│   ├── ARCHITECTURE.md                   # System architecture and folder overview
│   └── DATABASE.md                       # Schema, ER diagram, RLS, and backup guide
├── src/
│   ├── app/providers/                    # ThemeProvider, ToastProvider
│   ├── components/
│   │   ├── layout/                       # AppShell (desktop sidebar + mobile nav)
│   │   └── ui/                           # Button, Card, Input, Dialog, Badge, EmptyState, Skeleton
│   ├── features/
│   │   ├── analytics/                    # InsightsPage (Recharts analytics)
│   │   ├── auth/                         # AuthProvider, AuthPage
│   │   ├── compare/                      # ComparePage, compareMath
│   │   ├── dashboard/                    # TodayPage, PrioritiesCard, DailyReflectionCard
│   │   ├── dsa/                          # DsaPage, DsaSessionModal, dsaAnalytics
│   │   ├── focus/                        # FocusTimerProvider, FocusTimerCard, FocusCompletionModal, timerMath
│   │   ├── history/                      # HistoryPage (calendar + daily detail)
│   │   ├── planner/                      # PlannerPage (daily/weekly + custom time blocks)
│   │   ├── productivity/                 # QuickLogModal
│   │   ├── settings/                     # SettingsPage, MigrationModal
│   │   └── tasks/                        # TasksCard
│   ├── hooks/                            # useStrideData (TanStack Query hooks & mutations)
│   ├── lib/
│   │   ├── supabase/                     # client.ts, api.ts
│   │   ├── utils/                        # date.ts (overlap-free math, streak), cn.ts
│   │   └── validation/                   # Centralized Zod schemas
│   └── types/                            # database.ts, domain.ts
├── supabase/
│   └── migrations/
│       └── 20261221000001_initial_schema.sql
└── tests/
    ├── unit/                             # Pure logic & Zod validation tests
    └── integration/                      # React Testing Library UI tests
```
