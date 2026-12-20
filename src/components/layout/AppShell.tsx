import { NavLink, Outlet } from 'react-router-dom';
import {
  BarChart3,
  CalendarDays,
  Clock,
  Code2,
  GitCompareArrows,
  History,
  LayoutDashboard,
  LogOut,
  Moon,
  Settings,
  Sun,
} from 'lucide-react';
import { useTheme } from '@/app/providers/ThemeProvider';
import { useAuth } from '@/features/auth/AuthProvider';
import { useFocusTimer } from '@/features/focus/FocusTimerProvider';
import { formatClockSeconds } from '@/lib/utils/date';
import { cn } from '@/lib/utils/cn';
import { Button } from '@/components/ui/Button';

const NAV_ITEMS = [
  { to: '/', label: 'Today', icon: LayoutDashboard, end: true },
  { to: '/planner', label: 'Planner', icon: CalendarDays },
  { to: '/dsa', label: 'DSA', icon: Code2 },
  { to: '/compare', label: 'Compare', icon: GitCompareArrows },
  { to: '/insights', label: 'Insights', icon: BarChart3 },
  { to: '/history', label: 'History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell({ displayName }: { displayName?: string }) {
  const { resolved, toggle } = useTheme();
  const { signOut, user } = useAuth();
  const { state: timerState, remainingSeconds } = useFocusTimer();

  const timerActive = timerState.status === 'running' || timerState.status === 'paused';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-slate-200 bg-white lg:flex dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path
                d="M4 17L9.5 11L13.5 14.5L20 7"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
              Stride
            </p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Progress, one session at a time
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="flex-1">{label}</span>
              {label === 'Today' && timerActive && (
                <span className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-1.5 py-0.5 font-mono text-[10px] text-white">
                  <Clock className="h-2.5 w-2.5" />
                  {formatClockSeconds(remainingSeconds)}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-100 p-3 dark:border-slate-800">
          <div className="mb-2 flex items-center justify-between px-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                {displayName || user?.email?.split('@')[0] || 'Account'}
              </p>
              <p className="truncate text-[10px] text-slate-400">{user?.email}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggle}
              aria-label="Toggle theme"
              title={resolved === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {resolved === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void signOut()}
            className="w-full justify-start text-slate-600 dark:text-slate-400"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </Button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden dark:border-slate-800 dark:bg-slate-900/95">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path
                d="M4 17L9.5 11L13.5 14.5L20 7"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <span className="text-sm font-semibold">Stride</span>
        </div>

        <div className="flex items-center gap-2">
          {timerActive && (
            <span className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2 py-1 font-mono text-[11px] font-medium text-white">
              <Clock className="h-3 w-3" />
              {formatClockSeconds(remainingSeconds)}
            </span>
          )}
          <Button variant="ghost" size="icon" onClick={toggle} aria-label="Toggle theme">
            {resolved === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="pb-20 lg:pb-8 lg:pl-60">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white lg:hidden dark:border-slate-800 dark:bg-slate-900"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-7">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center py-2 text-[10px] font-medium transition-colors',
                  isActive
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-500 dark:text-slate-400'
                )
              }
            >
              <Icon className="h-4 w-4" />
              <span className="mt-0.5 truncate">{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
