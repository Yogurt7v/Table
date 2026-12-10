import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MantineProvider } from '@mantine/core';
import { PwaUpdatePrompt } from './PwaUpdatePrompt';

const sw = vi.hoisted(() => ({
  needRefresh: false,
  offlineReady: false,
  updateServiceWorker: vi.fn(),
  setNeedRefresh: vi.fn(),
  setOfflineReady: vi.fn(),
}));

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({
    needRefresh: [sw.needRefresh, sw.setNeedRefresh],
    offlineReady: [sw.offlineReady, sw.setOfflineReady],
    updateServiceWorker: sw.updateServiceWorker,
  }),
}));

function renderPrompt() {
  return render(
    <MantineProvider defaultColorScheme="light">
      <PwaUpdatePrompt />
    </MantineProvider>,
  );
}

describe('PwaUpdatePrompt', () => {
  beforeEach(() => {
    sw.needRefresh = false;
    sw.offlineReady = false;
    sw.updateServiceWorker.mockReset();
  });

  it('показывает промпт обновления и вызывает updateServiceWorker по кнопке', async () => {
    sw.needRefresh = true;
    const user = userEvent.setup();
    renderPrompt();

    expect(screen.getByTestId('pwa-update-prompt')).toHaveTextContent('Доступна новая версия');

    await user.click(screen.getByRole('button', { name: 'Обновить' }));

    expect(sw.updateServiceWorker).toHaveBeenCalledWith(true);
  });

  it('показывает сообщение о готовности к офлайн-работе', () => {
    sw.offlineReady = true;
    renderPrompt();

    expect(screen.getByTestId('pwa-update-prompt')).toHaveTextContent(
      'Готово к работе офлайн',
    );
  });

  it('не показывает промпт, когда обновлений нет', () => {
    renderPrompt();

    expect(screen.queryByTestId('pwa-update-prompt')).not.toBeInTheDocument();
  });

  it('скрывает промпт по кнопке «Позже»', async () => {
    sw.needRefresh = true;
    const user = userEvent.setup();
    renderPrompt();

    await user.click(screen.getByRole('button', { name: 'Позже' }));

    expect(screen.queryByTestId('pwa-update-prompt')).not.toBeInTheDocument();
  });
});
