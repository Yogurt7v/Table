import { test, expect, uniqueMarker } from '../fixtures';
import { authAs, createInvoice } from '../utils/pb';

test.describe('Уведомление о частичной оплате (backend)', () => {
  test('автор получает invoice_partially_paid на 4000 ₽, а не полный «Счёт оплачен»', async () => {
    test.setTimeout(120_000);

    const marker = uniqueMarker('ЧастичнОпл');
    const today = new Date().toISOString().slice(0, 10);

    const userPb = await authAs('user');
    const invoice = await createInvoice(userPb, {
      date: today,
      counterparty: marker,
      amount: 10000,
    });
    const invoiceId = String(invoice.id);

    const moderatorPb = await authAs('moderator');
    await moderatorPb.collection('invoices').update(invoiceId, {
      paid: true,
      paid_date: today,
      paid_amount: 4000,
      payment_amounts: [4000],
    });

    // Хук пишет уведомление асинхронно относительно ответа update — ждём появления записи.
    await expect
      .poll(
        async () => {
          const list = await userPb.collection('notifications').getFullList({
            filter: `invoice_id = "${invoiceId}"`,
          });
          return list.some((n) => n.type === 'invoice_partially_paid');
        },
        { timeout: 20_000, message: 'Ожидали уведомление invoice_partially_paid' },
      )
      .toBe(true);

    const notifications = await userPb.collection('notifications').getFullList({
      filter: `invoice_id = "${invoiceId}"`,
      sort: '-created',
    });
    const partial = notifications.find((n) => n.type === 'invoice_partially_paid');
    expect(partial).toBeDefined();

    const event = String(partial?.event ?? '');
    expect(partial?.type).toBe('invoice_partially_paid');
    expect(event).toContain('Частично оплачен');
    expect(partial?.amount).toBe(4000);
    expect(partial?.paid).toBe(false);
    expect(event).not.toContain('Счёт оплачен');
  });

  test('доплата по частично оплаченному счёту снова уведомляет, а закрытие даёт «Счёт оплачен»', async () => {
    test.setTimeout(120_000);

    const marker = uniqueMarker('Доплата');
    const today = new Date().toISOString().slice(0, 10);

    const userPb = await authAs('user');
    const invoice = await createInvoice(userPb, {
      date: today,
      counterparty: marker,
      amount: 10000,
    });
    const invoiceId = String(invoice.id);
    const moderatorPb = await authAs('moderator');
    const notificationsOf = () =>
      userPb.collection('notifications').getFullList({
        filter: `invoice_id = "${invoiceId}"`,
        sort: 'created',
      });

    await moderatorPb.collection('invoices').update(invoiceId, {
      paid: true,
      paid_date: today,
      paid_amount: 4000,
      payment_amounts: [4000],
    });
    await expect.poll(async () => (await notificationsOf()).length).toBe(1);

    // Доплата при уже выставленном paid=true: флаг не меняется, меняется только сумма оплат.
    await moderatorPb.collection('invoices').update(invoiceId, {
      paid_amount: 7000,
      payment_amounts: [4000, 3000],
    });
    await expect
      .poll(
        async () => {
          const list = await notificationsOf();
          return list.filter((n) => n.type === 'invoice_partially_paid').length;
        },
        { timeout: 20_000, message: 'Ожидали повторное уведомление о частичной оплате' },
      )
      .toBe(2);

    const partials = (await notificationsOf()).filter(
      (n) => n.type === 'invoice_partially_paid',
    );
    const lastPartial = partials[partials.length - 1];
    expect(lastPartial?.amount).toBe(3000);
    expect(String(lastPartial?.event)).toContain('3000 ₽');
    expect(String(lastPartial?.event)).not.toContain('7000 ₽');

    await moderatorPb.collection('invoices').update(invoiceId, {
      paid_amount: 10000,
      payment_amounts: [4000, 3000, 3000],
    });
    await expect
      .poll(
        async () => {
          const list = await notificationsOf();
          return list.some(
            (n) => n.type === 'payment_marked' && String(n.event).includes('Счёт оплачен'),
          );
        },
        { timeout: 20_000, message: 'Ожидали уведомление «Счёт оплачен»' },
      )
      .toBe(true);
  });
});
