import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { OfflineGate } from './OfflineGate';

function setOnline(value: boolean) {
  Object.defineProperty(window.navigator, 'onLine', {
    configurable: true,
    get: () => value,
  });
}

function renderGate() {
  return render(
    <MantineProvider defaultColorScheme="light">
      <OfflineGate>
        <div data-testid="data-content">Данные реестра</div>
      </OfflineGate>
    </MantineProvider>,
  );
}

describe('OfflineGate', () => {
  const originalOnline = window.navigator.onLine;

  afterEach(() => {
    setOnline(originalOnline);
  });

  it('показывает данные при соединении', () => {
    setOnline(true);
    renderGate();

    expect(screen.getByTestId('data-content')).toBeInTheDocument();
    expect(screen.queryByTestId('offline-stub')).not.toBeInTheDocument();
  });

  it('скрывает данные и показывает заглушку без соединения', () => {
    setOnline(false);
    renderGate();

    expect(screen.queryByTestId('data-content')).not.toBeInTheDocument();
    expect(screen.getByTestId('offline-stub')).toHaveTextContent(
      'Нет соединения с интернетом',
    );
  });

  it('возвращает данные после события online', () => {
    setOnline(false);
    renderGate();
    expect(screen.getByTestId('offline-stub')).toBeInTheDocument();

    setOnline(true);
    act(() => {
      window.dispatchEvent(new Event('online'));
    });

    expect(screen.getByTestId('data-content')).toBeInTheDocument();
    expect(screen.queryByTestId('offline-stub')).not.toBeInTheDocument();
  });

  it('показывает заглушку после события offline', () => {
    setOnline(true);
    renderGate();
    expect(screen.getByTestId('data-content')).toBeInTheDocument();

    setOnline(false);
    act(() => {
      window.dispatchEvent(new Event('offline'));
    });

    expect(screen.queryByTestId('data-content')).not.toBeInTheDocument();
    expect(screen.getByTestId('offline-stub')).toBeInTheDocument();
  });
});
