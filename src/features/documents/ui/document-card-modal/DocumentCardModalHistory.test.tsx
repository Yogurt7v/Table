import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import type { IAccountingObject, IDocumentHistory, IUser } from '@/shared/types';
import { renderWithProviders } from '@/mocks/test-utils';
import { DocumentCardModalHistory } from './DocumentCardModalHistory';

function makeUser(overrides: Partial<IUser> = {}): IUser {
  return {
    id: 'u1',
    email: 'u1@test.com',
    login: 'u1',
    name: 'Администратор',
    avatar: '',
    verified: true,
    created: '',
    updated: '',
    ...overrides,
  };
}

function makeObject(overrides: Partial<IAccountingObject> = {}): IAccountingObject {
  return {
    id: 'obj-1',
    organization_id: 'org-1',
    name: 'Усово',
    ...overrides,
  };
}

function makeHistory(overrides: Partial<IDocumentHistory> = {}): IDocumentHistory {
  return {
    id: 'h1',
    document_id: 'doc-1',
    organization_id: 'org-1',
    author: 'u1',
    author_name: 'Администратор',
    changed_at: '2026-11-25T10:30:00.000Z',
    type: 'document_created',
    previous_data: {},
    ...overrides,
  };
}

describe('DocumentCardModalHistory', () => {
  it('показывает скелетон вместо ленты, пока история загружается', () => {
    const { container } = renderWithProviders(
      <DocumentCardModalHistory history={[]} loading users={[]} objects={[]} />,
    );

    expect(container.querySelectorAll('.mantine-Skeleton-root')).toHaveLength(3);
    expect(screen.queryByText('История пуста')).not.toBeInTheDocument();
  });

  it('показывает пустое состояние, когда истории нет и загрузка завершена', () => {
    renderWithProviders(
      <DocumentCardModalHistory history={[]} loading={false} users={[]} objects={[]} />,
    );

    expect(screen.getByText('История пуста')).toBeInTheDocument();
    expect(screen.queryByText('Документ создан вручную')).not.toBeInTheDocument();
  });

  it('рендерит ленту событий с читаемыми деталями legacy-записи и v2-изменения', () => {
    const users: IUser[] = [makeUser()];
    const objects: IAccountingObject[] = [makeObject()];
    const history: IDocumentHistory[] = [
      makeHistory({
        id: 'h-legacy',
        type: 'document_created',
        author_name: 'Администратор',
        changed_at: '2026-11-25T10:30:00',
        previous_data: {
          amount: 1500,
          counterparty: 'ООО Ромашка',
          creation_mode: 'manual',
          payment_date: '2026-11-25',
          responsible_id: 'u1',
          accounting_object_id: 'obj-1',
        },
      }),
      makeHistory({
        id: 'h-v2',
        type: 'document_updated',
        author_name: 'Система',
        changed_at: '2026-11-26T08:05:00',
        previous_data: {
          v: 2,
          source: 'ui',
          changes: [{ field: 'counterparty', from: 'ООО Ромашка', to: 'ООО Василёк' }],
          meta: {},
        },
      }),
    ];

    renderWithProviders(
      <DocumentCardModalHistory
        history={history}
        loading={false}
        users={users}
        objects={objects}
      />,
    );

    // Первая запись: заголовок, автор, время
    expect(screen.getByText('Документ создан вручную')).toBeInTheDocument();
    expect(screen.getByText('Администратор')).toBeInTheDocument();
    expect(screen.getByText('25.11.2026 10:30')).toBeInTheDocument();

    // Детали legacy-записи: имена вместо id, формат суммы/даты, скрытое служебное поле
    expect(screen.getByText(/Сумма: 1\s500 ₽/)).toBeInTheDocument();
    expect(screen.getAllByText(/Контрагент: ООО Ромашка/)).toHaveLength(2);
    expect(screen.getByText(/Дата оплаты: 25\.11\.2026/)).toBeInTheDocument();
    expect(screen.getByText(/Ответственный: Администратор/)).toBeInTheDocument();
    expect(screen.getByText(/Объект учёта: Усово/)).toBeInTheDocument();
    expect(screen.queryByText(/Режим создания/)).not.toBeInTheDocument();
    expect(screen.queryByText(/obj-1/)).not.toBeInTheDocument();

    // Вторая запись: другая метка/автор/время и детали v2
    expect(screen.getByText('Документ изменён')).toBeInTheDocument();
    expect(screen.getByText('Система')).toBeInTheDocument();
    expect(screen.getByText('26.11.2026 08:05')).toBeInTheDocument();
    expect(screen.getByText('Контрагент: ООО Ромашка → ООО Василёк')).toBeInTheDocument();
  });
});
