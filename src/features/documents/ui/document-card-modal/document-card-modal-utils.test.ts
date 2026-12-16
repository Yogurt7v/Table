import { describe, expect, it } from 'vitest';
import type { IAccountingObject, IUser } from '@/shared/types';
import { historyDetails } from './document-card-modal-utils';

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

const users: IUser[] = [
  makeUser(),
  makeUser({ id: 'u2', login: 'u2', name: 'Старый ответственный', email: 'u2@test.com' }),
];

const objects: IAccountingObject[] = [
  {
    id: 'vu0uwndq2p847s0',
    organization_id: 'org1',
    name: 'Усово',
  },
];

describe('historyDetails', () => {
  it('shows user name instead of responsible_id in legacy records', () => {
    const details = historyDetails(
      {
        amount: 1500,
        counterparty: 'ДокРучной-1795591717403-825396',
        creation_mode: 'manual',
        payment_date: '2026-11-25',
        responsible_id: 'u1',
        accounting_object_id: 'vu0uwndq2p847s0',
        seq: 15,
      },
      'document_created',
      users,
      objects,
    );

    expect(details).toMatch(/Сумма: 1\s500 ₽/);
    expect(details).toContain('Ответственный: Администратор');
    expect(details).toContain('Дата оплаты: 25.11.2026');
    expect(details).toContain('Объект учёта: Усово');
    expect(details).not.toContain('vu0uwndq2p847s0');
    expect(details).not.toContain('Режим создания');
    expect(details).not.toContain('Ответственный: u1');
    expect(details).not.toContain('Сумма: Сумма');
  });

  it('resolves object name in v2 changes when no label snapshot is stored', () => {
    const details = historyDetails(
      {
        v: 2,
        source: 'system',
        changes: [{ field: 'accounting_object_id', to: 'vu0uwndq2p847s0', to_label: '' }],
        meta: {},
      },
      'document_auto_created',
      users,
      objects,
    );

    expect(details).toBe('Объект учёта: Усово');
  });

  it('keeps raw object id when the object is not in the list', () => {
    expect(
      historyDetails({ accounting_object_id: 'deleted-object' }, undefined, users, objects),
    ).toBe('Объект учёта: deleted-object');
  });

  it('resolves responsible_id in v2 changes when no label snapshot is stored', () => {
    const details = historyDetails(
      {
        v: 2,
        source: 'ui',
        changes: [{ field: 'responsible_id', from: 'u2', to: 'u1' }],
        meta: {},
      },
      'responsible_changed',
      users,
    );

    expect(details).toBe('Ответственный: Старый ответственный → Администратор');
  });

  it('keeps stored label snapshot over current user name in v2 changes', () => {
    const details = historyDetails(
      {
        v: 2,
        source: 'ui',
        changes: [{ field: 'responsible_id', to: 'u1', to_label: 'Имя на момент изменения' }],
        meta: {},
      },
      'responsible_changed',
      users,
    );

    expect(details).toBe('Ответственный: Имя на момент изменения');
  });

  it('falls back to raw value when responsible user is not in the list', () => {
    const details = historyDetails({ responsible_id: 'deleted-user' }, undefined, users);

    expect(details).toBe('Ответственный: deleted-user');
  });

  it.each([
    {
      name: 'причину',
      meta: { reason: 'удаление счёта' },
      type: undefined,
      expected: 'Причина: удаление счёта',
    },
    {
      name: 'известный триггер',
      meta: { trigger: 'invoice_paid' },
      type: undefined,
      expected: 'Триггер: счёт оплачен',
    },
    {
      name: 'неизвестный триггер как есть',
      meta: { trigger: 'unknown_event' },
      type: undefined,
      expected: 'Триггер: unknown_event',
    },
    {
      name: 'номер счёта-источника',
      meta: { source_invoice_no: 'СЧ-42' },
      type: undefined,
      expected: 'Счёт-источник: СЧ-42',
    },
    {
      name: 'отключение синхронизации только для синхронизации',
      meta: { sync_locked_set: true },
      type: 'document_synced',
      expected: 'Синхронизация со счётом: отключена',
    },
    {
      name: 'флаг синхронизации не показывается для других событий',
      meta: { sync_locked_set: true },
      type: 'document_updated',
      expected: '',
    },
    {
      name: 'автора и текст комментария',
      meta: { comment: { author_name: 'Иван', text: 'Текст комментария' } },
      type: undefined,
      expected: 'Автор комментария: Иван\nКомментарий: «Текст комментария»',
    },
    {
      name: 'имя добавленного файла',
      meta: { file: { name: 'Договор.pdf' } },
      type: undefined,
      expected: 'Файл: «Договор.pdf»',
    },
    {
      name: 'пустые значения meta не создают строк',
      meta: { reason: '', trigger: '', source_invoice_no: '' },
      type: undefined,
      expected: '',
    },
  ])('форматирует $name из meta v2-записи', ({ meta, type, expected }) => {
    const details = historyDetails({ v: 2, source: 'ui', changes: [], meta }, type, users, objects);

    expect(details).toBe(expected);
  });

  it.each(['file_added', 'file_removed'] as const)(
    'показывает только имя файла в legacy-записи %s',
    (type) => {
      expect(historyDetails({ name: 'Договор.pdf', amount: 1500 }, type)).toBe(
        'Файл «Договор.pdf»',
      );
    },
  );

  it('возвращает пустую строку для пустых previous_data', () => {
    expect(historyDetails({}, 'document_updated')).toBe('');
  });
});
