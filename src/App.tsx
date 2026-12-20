import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { ToastProvider } from '@/app/providers/ToastProvider';
import { AppShell } from '@/components/layout/AppShell';
import { PageSkeleton } from '@/components/ui/Skeleton';
import { InsightsPage } from '@/features/analytics/InsightsPage';
import { AuthPage } from '@/features/auth/AuthPage';
import { AuthProvider, useAuth } from '@/features/auth/AuthProvider';
import { ComparePage } from '@/features/compare/ComparePage';
import { TodayPage } from '@/features/dashboard/TodayPage';
import { DsaPage } from '@/features/dsa/DsaPage';
import { FocusCompletionModal } from '@/features/focus/FocusCompletionModal';
import { FocusTimerProvider } from '@/features/focus/FocusTimerProvider';
import { HistoryPage } from '@/features/history/HistoryPage';
import { PlannerPage } from '@/features/planner/PlannerPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { useStrideQueries } from '@/hooks/useStrideData';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function AuthenticatedApp() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl p-8">
        <PageSkeleton />
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return <ProtectedShell />;
}

function ProtectedShell() {
  const { profile, categories, dsaTopics } = useStrideQueries();

  return (
    <FocusTimerProvider>
      <Routes>
        <Route element={<AppShell displayName={profile?.full_name} />}>
          <Route path="/" element={<TodayPage />} />
          <Route path="/planner" element={<PlannerPage />} />
          <Route path="/dsa" element={<DsaPage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/insights" element={<InsightsPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      <FocusCompletionModal categories={categories} dsaTopics={dsaTopics} />
    </FocusTimerProvider>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <AuthenticatedApp />
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
