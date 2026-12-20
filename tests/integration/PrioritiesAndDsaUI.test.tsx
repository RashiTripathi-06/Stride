import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/app/providers/ToastProvider';
import { PrioritiesCard } from '@/features/dashboard/PrioritiesCard';
import { DsaSessionModal } from '@/features/dsa/DsaSessionModal';
import type { DsaTopic, Priority } from '@/types/domain';

vi.mock('@/features/auth/AuthProvider', () => ({
  useAuth: () => ({ user: { id: 'user-1', email: 'test@example.com' } }),
}));

const mockRecordDsa = vi.fn().mockResolvedValue('new-session-id');
vi.mock('@/lib/supabase/api', () => ({
  recordDsaSession: (...args: unknown[]) => mockRecordDsa(...args),
  createPriority: vi.fn(),
  updatePriority: vi.fn(),
  deletePriority: vi.fn(),
}));

function renderWithProviders(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ToastProvider>{ui}</ToastProvider>
    </QueryClientProvider>
  );
}

describe('PrioritiesCard 3-priority limit & DsaSessionModal', () => {
  it('hides the add-priority form when 3 priorities already exist for the day', () => {
    const threePriorities: Priority[] = [1, 2, 3].map((pos) => ({
      id: `p-${pos}`,
      user_id: 'user-1',
      date: '2026-12-21',
      title: `Priority ${pos}`,
      position: pos,
      is_completed: false,
      completed_at: null,
      created_at: '',
      updated_at: '',
    }));

    renderWithProviders(<PrioritiesCard date="2026-12-21" priorities={threePriorities} />);
    expect(screen.getByText('Priority 1')).toBeInTheDocument();
    expect(screen.getByText('Priority 3')).toBeInTheDocument();
    expect(screen.queryByPlaceholderText('Add priority...')).not.toBeInTheDocument();
  });

  it('captures manual question count and session notes without individual question titles', async () => {
    const user = userEvent.setup();
    const topics: DsaTopic[] = [
      {
        id: 't-1',
        user_id: 'user-1',
        name: 'Sliding Window',
        slug: 'sliding-window',
        is_default: true,
        created_at: '',
      },
    ];
    const onClose = vi.fn();

    renderWithProviders(
      <DsaSessionModal open onClose={onClose} topics={topics} defaultDate="2026-12-21" />
    );

    const qInput = screen.getByLabelText(/How many questions did you complete\?/i);
    await user.clear(qInput);
    await user.type(qInput, '2');

    const notesInput = screen.getByLabelText(/Session Notes/i);
    await user.type(notesInput, 'Practised variable window templates.');

    await user.click(screen.getByRole('button', { name: 'Sliding Window' }));
    await user.click(screen.getByRole('button', { name: 'Save Session' }));

    expect(mockRecordDsa).toHaveBeenCalledWith(
      expect.objectContaining({
        session_date: '2026-12-21',
        questions_completed: 2,
        notes: 'Practised variable window templates.',
        topic_ids: ['t-1'],
      })
    );
  });
});
