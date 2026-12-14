import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MantineProvider } from '@mantine/core';
import { NotificationBlock } from './NotificationBlock';
import type { INotification } from '@/shared/types';

const baseNotification: INotification = {
  id: 'n1',
  organization_id: 'org1',
  user_id: 'user1',
  invoice_id: 'inv1',
  type: 'invoice_created',
  event: 'Создан счёт: ООО Ромашка, 5000 ₽',
  message: 'Создан счёт: ООО Ромашка, 5000 ₽',
  actor_name: 'Админ',
  read: false,
  created: '2026-06-02T10:00:00Z',
};

function renderBlock(notification: INotification) {
  const onNavigate = vi.fn();
  const onMarkRead = vi.fn();
  render(
    <MantineProvider>
      <NotificationBlock
        notification={notification}
        onNavigate={onNavigate}
        onMarkRead={onMarkRead}
      />
    </MantineProvider>,
  );
  return { onNavigate, onMarkRead };
}

describe('NotificationBlock', () => {
  it('показывает сумму из поля amount, даже если в событии её нет', () => {
    renderBlock({
      ...baseNotification,
      event: 'Счёт оплачен: ООО Ромашка',
      message: 'Счёт оплачен: ООО Ромашка',
      amount: 5000,
      paid: true,
    });

    expect(screen.getByText(/5\s*000,00 ₽/)).toBeInTheDocument();
  });

  it('заменяет сырую сумму в тексте отформатированной и отделяет хвост', () => {
    renderBlock({
      ...baseNotification,
      type: 'document_created',
      event: 'Создан документ: ООО Ромашка, 5000 ₽ (автоматически)',
      message: 'Создан документ: ООО Ромашка, 5000 ₽ (автоматически)',
      amount: 5000,
    });

    expect(screen.getByText(/5\s*000,00 ₽/)).toBeInTheDocument();
    expect(screen.queryByText(/5000 ₽/)).not.toBeInTheDocument();
    expect(screen.getByTestId('notification-amount-suffix')).toHaveTextContent('(автоматически)');
  });

  it('показывает бейдж «Оплачен» и убирает зелёную вставку внутри события', () => {
    renderBlock({
      ...baseNotification,
      event: 'Счёт оплачен: ООО Ромашка',
      message: 'Счёт оплачен: ООО Ромашка',
      amount: 5000,
      paid: true,
    });

    expect(screen.getByText('Оплачен')).toBeInTheDocument();
    expect(screen.getByText('Счёт оплачен: ООО Ромашка')).toBeInTheDocument();
  });

  it('показывает бейдж «Частично оплачен» и сумму частичной оплаты', () => {
    renderBlock({
      ...baseNotification,
      type: 'invoice_partially_paid' as unknown as INotification['type'],
      event: 'Частично оплачен: ООО Ромашка, 4000 ₽ (всего 10000)',
      message: 'Частично оплачен: ООО Ромашка, 4000 ₽ (всего 10000)',
      amount: 4000,
      paid: false,
    });

    expect(screen.getByText('Частично оплачен')).toBeInTheDocument();
    expect(screen.queryByText('Оплачен')).not.toBeInTheDocument();
    expect(screen.getByText(/4\s*000,00 ₽/)).toBeInTheDocument();
    expect(screen.getByTestId('notification-amount-suffix')).toHaveTextContent('(всего 10000)');
  });

  it('показывает бейдж «Удалён» для удалённого счёта', () => {
    renderBlock({
      ...baseNotification,
      type: 'invoice_deleted',
      event: 'Счёт удалён',
      message: 'Счёт удалён',
    });

    expect(screen.getByText('Удалён')).toBeInTheDocument();
  });

  it('метка непрочитанности доступна, а карточку можно активировать с клавиатуры', async () => {
    const user = userEvent.setup();
    const { onMarkRead } = renderBlock(baseNotification);

    expect(screen.getByTestId('notification-unread-dot')).toHaveAttribute(
      'aria-label',
      'Непрочитано',
    );

    screen.getByTestId('notification-card').focus();
    await user.keyboard('{Enter}');
    expect(onMarkRead).toHaveBeenCalledWith('n1');
  });

  it('показывает разные иконки для «Предоставлен» и «Подтверждён» в хвосте события', () => {
    renderBlock({
      ...baseNotification,
      type: 'document_status',
      event: 'Статус документа: ООО Ромашка, 5000 ₽ — Предоставлен: да, Подтверждён: да',
      message: 'Статус документа: ООО Ромашка, 5000 ₽ — Предоставлен: да, Подтверждён: да',
      amount: 5000,
    });

    const suffix = screen.getByTestId('notification-amount-suffix');
    expect(suffix).toHaveTextContent('Предоставлен: да');
    expect(suffix).toHaveTextContent('Подтверждён: да');
    expect(suffix.querySelectorAll('svg')).toHaveLength(2);
  });

  it('показывает крестик для статуса «Предоставлен: нет»', () => {
    renderBlock({
      ...baseNotification,
      type: 'document_status',
      event: 'Статус документа: ООО Ромашка, 5000 ₽ — Предоставлен: нет',
      message: 'Статус документа: ООО Ромашка, 5000 ₽ — Предоставлен: нет',
      amount: 5000,
    });

    const suffix = screen.getByTestId('notification-amount-suffix');
    expect(suffix).toHaveTextContent('Предоставлен: нет');
    expect(suffix.querySelectorAll('svg')).toHaveLength(1);
  });

  it('переносит «Удалил(а)» на новую строку после суммы в раскрытом сообщении', async () => {
    const user = userEvent.setup();
    renderBlock({
      ...baseNotification,
      type: 'invoice_deleted',
      event: 'Счёт удалён: ООО Ромашка, 5000 ₽',
      message: 'Счёт удалён: ООО Ромашка, 5000 ₽\nУдалил(а): Пётр',
      amount: 5000,
    });

    await user.click(screen.getByRole('button', { name: 'Подробнее' }));

    const suffix = screen.getByTestId('notification-amount-suffix');
    expect(suffix).toHaveStyle({ display: 'block' });
    expect(suffix).toHaveTextContent('Удалил(а): Пётр');
  });
});
