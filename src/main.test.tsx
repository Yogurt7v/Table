import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import { beforeAll, expect, it, vi } from 'vitest';

const captured = vi.hoisted(() => ({
  tree: null as ReactNode | null,
  throwInOrgProvider: true,
}));

vi.mock('react-dom/client', () => ({
  createRoot: () => ({
    render: (node: ReactNode) => {
      captured.tree = node;
    },
  }),
}));

vi.mock('./App.tsx', () => ({
  default: () => <div>Приложение</div>,
}));

vi.mock('@/shared/context/AuthContext', () => ({
  AuthProvider: ({ children }: { children: ReactNode }) => children,
}));

vi.mock('@/shared/context/OrgContext', () => ({
  OrgProvider: ({ children }: { children: ReactNode }) => {
    if (captured.throwInOrgProvider) throw new Error('Ошибка внутри OrgProvider');
    return children;
  },
}));

vi.mock('@/shared/components/OrgPrimaryProvider', () => ({
  OrgPrimaryProvider: ({ children }: { children: ReactNode }) => children,
}));

vi.mock('@/shared/context/SearchContext', () => ({
  SearchProvider: ({ children }: { children: ReactNode }) => children,
}));

vi.mock('@/shared/context/InvoiceNavigationContext', () => ({
  InvoiceNavigationProvider: ({ children }: { children: ReactNode }) => children,
}));

beforeAll(async () => {
  await import('./main');
});

it('показывает fallback ErrorBoundary, если ошибка возникла внутри провайдера', () => {
  render(captured.tree!);

  expect(screen.getByText('Произошла ошибка')).toBeInTheDocument();
});
