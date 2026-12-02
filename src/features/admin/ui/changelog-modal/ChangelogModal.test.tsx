import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/mocks/test-utils';
import { ChangelogModal } from './ChangelogModal';

const releases = [
  {
    date: '26 ноября 2026',
    changes: [
      {
        description: 'В календаре появилась кнопка возврата к сегодняшнему дню.',
        roles: ['все'],
      },
    ],
  },
  {
    date: '7 сентября 2026',
    changes: [
      {
        description: 'Исправлен поиск.',
        roles: ['администраторы'],
      },
    ],
  },
];

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ChangelogModal', () => {
  it('не читает файл, пока окно закрыто', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    renderWithProviders(<ChangelogModal opened={false} onClose={() => {}} />);

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('показывает версии от новой к старой и изменения с ролями', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => releases });
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();

    renderWithProviders(<ChangelogModal opened onClose={() => {}} />);

    const dialog = await screen.findByRole('dialog', { name: 'Что нового' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(within(dialog).getByRole('button', { name: '26 ноября 2026' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: '7 сентября 2026' })).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: '26 ноября 2026' }));

    expect(
      await within(dialog).findByText('В календаре появилась кнопка возврата к сегодняшнему дню.'),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('все')).toBeInTheDocument();
  });

  it('сообщает об ошибке, если файл недоступен', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));

    renderWithProviders(<ChangelogModal opened onClose={() => {}} />);

    expect(await screen.findByText('Файл с изменениями недоступен')).toBeInTheDocument();
  });
});
