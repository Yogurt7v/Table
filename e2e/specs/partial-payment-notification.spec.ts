import { test, expect, loginViaUi, logoutViaUi, uniqueMarker } from '../fixtures';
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

    const partials = (await notificationsOf()).filter((n) => n.type === 'invoice_partially_paid');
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

    const all = await notificationsOf();
    expect(all).toHaveLength(3);
    expect(all.map((n) => n.type)).toEqual([
      'invoice_partially_paid',
      'invoice_partially_paid',
      'payment_marked',
    ]);
    expect(all[0]?.amount).toBe(4000);
    expect(all[1]?.amount).toBe(3000);
    expect(String(all[2]?.event)).toContain('Счёт оплачен');
  });

  test('№6 оплата остатка уведомляет админа; правка остатка без изменения сумм молчит', async () => {
    test.setTimeout(120_000);

    const marker = uniqueMarker('ОстатокУвед');
    const today = new Date().toISOString().slice(0, 10);

    const userPb = await authAs('user');
    const invoice = await createInvoice(userPb, {
      date: today,
      counterparty: marker,
      amount: 10000,
    });
    const invoiceId = String(invoice.id);
    const moderatorPb = await authAs('moderator');
    const adminPb = await authAs('admin');

    // Остаток создаёт moderator (как syncInvoiceCopy после частичной оплаты):
    // его created_by — moderator, поэтому уведомления об оплате остатка ждут admin из orgUsers.
    const remainder = await createInvoice(moderatorPb, {
      date: today,
      counterparty: marker,
      amount: 6000,
      originalInvoiceId: invoiceId,
    });
    const remainderId = String(remainder.id);
    const adminNotificationsOf = () =>
      adminPb.collection('notifications').getFullList({
        filter: `invoice_id = "${remainderId}"`,
        sort: 'created',
      });

    expect(await adminNotificationsOf()).toHaveLength(0);

    // Правка без оплаты: хук обязан пропустить остаток целиком (без invoice_updated).
    await moderatorPb.collection('invoices').update(remainderId, { comment: 'уточнение' });

    // Частичная оплата остатка на 2000 из 6000.
    await moderatorPb.collection('invoices').update(remainderId, {
      paid: true,
      paid_date: today,
      paid_amount: 2000,
      payment_amounts: [2000],
    });
    await expect
      .poll(async () => (await adminNotificationsOf()).length, {
        timeout: 20_000,
        message: 'Ожидали ровно одно уведомление о частичной оплате остатка',
      })
      .toBe(1);

    const [partial] = await adminNotificationsOf();
    expect(partial?.type).toBe('invoice_partially_paid');
    expect(partial?.amount).toBe(2000);
    expect(String(partial?.event)).toContain('2000 ₽ (всего 6000)');

    // Полная оплата остатка: «Счёт оплачен», а не частичная с накопленной суммой.
    await moderatorPb.collection('invoices').update(remainderId, {
      paid_amount: 6000,
      payment_amounts: [2000, 4000],
    });
    await expect
      .poll(async () => (await adminNotificationsOf()).length, {
        timeout: 20_000,
        message: 'Ожидали второе уведомление о полной оплате остатка',
      })
      .toBe(2);

    const notifications = await adminNotificationsOf();
    expect(notifications[1]?.type).toBe('payment_marked');
    expect(String(notifications[1]?.event)).toContain('Счёт оплачен');
  });

  test('№8a повторный update с теми же суммами не дублирует частичную оплату', async () => {
    test.setTimeout(120_000);
    const marker = uniqueMarker('ЧастичнДубль');
    const today = new Date().toISOString().slice(0, 10);

    const userPb = await authAs('user');
    const invoice = await createInvoice(userPb, {
      date: today,
      counterparty: marker,
      amount: 10000,
    });
    const invoiceId = String(invoice.id);
    const moderatorPb = await authAs('moderator');

    const ofType = async (type: string) =>
      (
        await userPb
          .collection('notifications')
          .getFullList({ filter: `invoice_id = "${invoiceId}"` })
      ).filter((n) => n.type === type);

    await moderatorPb.collection('invoices').update(invoiceId, {
      paid: true,
      paid_date: today,
      paid_amount: 4000,
      payment_amounts: [4000],
    });
    await expect.poll(async () => (await ofType('invoice_partially_paid')).length).toBe(1);

    // Те же суммы + правка комментария: оплаты нет, хук уходит в invoice_updated, дубля быть не должно.
    await moderatorPb.collection('invoices').update(invoiceId, {
      paid_amount: 4000,
      payment_amounts: [4000],
      comment: 'комментарий после оплаты',
    });
    await expect
      .poll(async () => (await ofType('invoice_updated')).length, {
        timeout: 20_000,
        message: 'Ожидали invoice_updated от правки без изменения сумм',
      })
      .toBeGreaterThanOrEqual(1);

    expect(await ofType('invoice_partially_paid')).toHaveLength(1);
  });

  test('№8b переплата даёт «Счёт оплачен», а не частичную оплату', async () => {
    test.setTimeout(120_000);
    const marker = uniqueMarker('Переплата');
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
      paid_amount: 12000,
      payment_amounts: [12000],
    });

    await expect
      .poll(
        async () => {
          const list = await userPb.collection('notifications').getFullList({
            filter: `invoice_id = "${invoiceId}"`,
          });
          return list.some(
            (n) => n.type === 'payment_marked' && String(n.event).includes('Счёт оплачен'),
          );
        },
        { timeout: 20_000, message: 'Ожидали payment_marked при переплате' },
      )
      .toBe(true);

    const notifications = await userPb
      .collection('notifications')
      .getFullList({ filter: `invoice_id = "${invoiceId}"` });
    expect(notifications.some((n) => n.type === 'invoice_partially_paid')).toBe(false);
  });

  test('№8c частичная оплата только через paid_amount (без payment_amounts) уведомляет по fallback', async () => {
    test.setTimeout(120_000);
    const marker = uniqueMarker('ЧастичнФолбэк');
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
      payment_amounts: [],
    });

    await expect
      .poll(
        async () => {
          const list = await userPb.collection('notifications').getFullList({
            filter: `invoice_id = "${invoiceId}"`,
          });
          return list.some((n) => n.type === 'invoice_partially_paid');
        },
        { timeout: 20_000, message: 'Ожидали частичную оплату по paid_amount без payment_amounts' },
      )
      .toBe(true);

    const notifications = await userPb
      .collection('notifications')
      .getFullList({ filter: `invoice_id = "${invoiceId}"` });
    const partial = notifications.find((n) => n.type === 'invoice_partially_paid');
    expect(partial?.amount).toBe(4000);
    expect(String(partial?.event)).toContain('4000 ₽ (всего 10000)');
  });
});

test.describe('Уведомление о частичной оплате (UI)', () => {
  test('№7 модератор в UI платит 3000 из 10000 → автор в колокольчике видит частичную оплату и сумма доплаты, клик ведёт к счёту', async ({
    page,
  }) => {
    test.setTimeout(180_000);

    const marker = uniqueMarker('ЧастичнUI');
    const today = new Date().toISOString().slice(0, 10);

    const userPb = await authAs('user');
    const invoice = await createInvoice(userPb, {
      date: today,
      counterparty: marker,
      amount: 10000,
    });
    const invoiceId = String(invoice.id);

    // Реальный UI-путь: форма оплаты шлёт payment_amounts в своей форме JSON,
    // а фронт заодно создаёт копию-остаток — API-тесты выше эти ветки не исполняют.
    await loginViaUi(page, 'moderator');
    const row = page.locator('tr').filter({ hasText: marker }).first();
    await expect(row).toBeVisible();
    await row.getByRole('button', { name: 'Оплатить' }).first().click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Сумма к оплате').fill('3000');
    await dialog.getByRole('button', { name: 'Оплатить' }).click();
    await expect(page.getByText('Статус счёта обновлён')).toBeVisible();

    await logoutViaUi(page);
    await loginViaUi(page, 'user');

    await expect
      .poll(
        async () => {
          const list = await userPb.collection('notifications').getFullList({
            filter: `invoice_id = "${invoiceId}"`,
          });
          return list.some((n) => n.type === 'invoice_partially_paid');
        },
        { timeout: 20_000, message: 'Ожидали UI-уведомление invoice_partially_paid автору' },
      )
      .toBe(true);

    await page.getByRole('button', { name: /Уведомления/ }).click();
    const drawer = page.getByRole('dialog').filter({ hasText: 'Уведомления' });
    await expect(drawer).toBeVisible();

    // Сумма вынесена отдельной жирной строкой из поля amount (3000), а не из текста:
    // «(всего 10000)» остаётся приглушённым хвостом и не должна подмешиваться.
    const notificationText = drawer.getByText(`Частично оплачен: ${marker}`).first();
    await expect(notificationText).toBeVisible();
    await expect(drawer.getByText('3\u00a0000,00 ₽').first()).toBeVisible();
    await expect(drawer.getByText('(всего 10000)').first()).toBeVisible();
    await expect(drawer.getByText('Частично оплачен', { exact: true }).first()).toBeVisible();

    await notificationText.click();
    await expect(drawer).toBeHidden();
    await expect(page.locator('tr').filter({ hasText: marker }).first()).toBeVisible();
  });
});
