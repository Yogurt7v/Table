import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MantineProvider, createTheme } from '@mantine/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DeletedMailHistoryModal } from '../archive/MailArchiveHistoryModal';
import type { IDeletedMailHistory, MailType } from '@/shared/types';

vi.mock('@/api/mail', () => ({
  getDeletedIncomingMailHistory: vi.fn(),
  getDeletedOutgoingMailHistory: vi.fn(),
}));

vi.mock('@/features/mail/model/mail-date', () => ({
  formatMailTimestamp: vi.fn((ts: string) => ts),
}));

vi.mock('@/features/mail/model/mail-labels', () => ({
  MAIL_HISTORY_TYPE_LABELS: { created: 'Создано', updated: 'Изменено', deleted: 'Удалено' },
}));

vi.mock('@/features/mail/model/mail-history', () => ({
  buildMailHistoryEntries: vi.fn((items: IDeletedMailHistory[]) =>
    items.map((item, i) => ({
      entryId: String(i),
      type: item.type,
      changedAt: item.changed_at,
      author: item.author,
    })),
  ),
}));

import { getDeletedIncomingMailHistory, getDeletedOutgoingMailHistory } from '@/api/mail';

const mockGetIncoming = vi.mocked(getDeletedIncomingMailHistory);
const mockGetOutgoing = vi.mocked(getDeletedOutgoingMailHistory);

const theme = createTheme({});

function renderWithProviders(ui: React.ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MantineProvider theme={theme}>{ui}</MantineProvider>
    </QueryClientProvider>,
  );
}

describe('DeletedMailHistoryModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('показывает Loader во время загрузки', () => {
    let resolve: (v: IDeletedMailHistory[]) => void = () => {};
    mockGetIncoming.mockImplementationOnce(
      () =>
        new Promise((r) => {
          resolve = r;
        }),
    );

    renderWithProviders(
      <DeletedMailHistoryModal
        deletedMailId="del1"
        mailType={'incoming' as MailType}
        mailLabel="Письмо 42"
        onClose={vi.fn()}
      />,
    );

    expect(document.querySelector('.mantine-Skeleton-root')).toBeInTheDocument();
    expect(screen.queryByText('Записей нет')).not.toBeInTheDocument();

    resolve([]);
  });

  it('показывает «Записей нет» при пустом результате', async () => {
    mockGetIncoming.mockResolvedValueOnce([]);

    renderWithProviders(
      <DeletedMailHistoryModal
        deletedMailId="del1"
        mailType={'incoming' as MailType}
        mailLabel="Письмо 42"
        onClose={vi.fn()}
      />,
    );

    expect(await screen.findByText('Записей нет')).toBeInTheDocument();
  });

  it('отображает записи истории', async () => {
    mockGetIncoming.mockResolvedValueOnce([
      {
        id: 'h1',
        organization_id: 'org1',
        type: 'created',
        changed_at: '2024-01-15',
        author: 'Иванов',
        previous_data: {},
      },
      {
        id: 'h2',
        organization_id: 'org1',
        type: 'updated',
        changed_at: '2024-01-16',
        author: 'Петров',
        previous_data: {},
      },
    ]);

    renderWithProviders(
      <DeletedMailHistoryModal
        deletedMailId="del1"
        mailType={'incoming' as MailType}
        mailLabel="Письмо 42"
        onClose={vi.fn()}
      />,
    );

    expect(await screen.findByText('Создано')).toBeInTheDocument();
    expect(screen.getByText('Изменено')).toBeInTheDocument();
  });

  it('для outgoing вызывает getDeletedOutgoingMailHistory', async () => {
    mockGetOutgoing.mockResolvedValueOnce([]);

    renderWithProviders(
      <DeletedMailHistoryModal
        deletedMailId="del1"
        mailType={'outgoing' as MailType}
        mailLabel="Письмо 42"
        onClose={vi.fn()}
      />,
    );

    await screen.findByText('Записей нет');
    expect(mockGetOutgoing).toHaveBeenCalledWith('del1');
  });

  it('заголовок содержит mailLabel', async () => {
    mockGetIncoming.mockResolvedValueOnce([]);

    renderWithProviders(
      <DeletedMailHistoryModal
        deletedMailId="del1"
        mailType={'incoming' as MailType}
        mailLabel="Письмо 42"
        onClose={vi.fn()}
      />,
    );

    expect(await screen.findByText(/История архива: Письмо 42/)).toBeInTheDocument();
  });
});
