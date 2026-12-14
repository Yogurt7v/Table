import { test, expect, loginViaUi, uniqueMarker } from '../fixtures';
import { authAs, createInvoice, findInvoiceByMarker, todayIso } from '../utils/pb';
import { openInvoiceMenu } from '../utils/human-ui';

/**
 * Авто-документы по оплаченным счетам с флагом «Постоплата»:
 * оплата не должна создавать (и не должна возобновлять) документ.
 * Позитивный контраст — `docs-create.spec.ts` («оплата автоматически создаёт документ»).
 */

/** Документы (не удалённые) по корневому счёту: source_invoice_id ставит хук lib-documents. */
async function documentsOfInvoice(pb: Awaited<ReturnType<typeof authAs>>, invoiceId: string) {
  return pb.collection('documents').getFullList({
    filter: `source_invoice_id = "${invoiceId}" && is_deleted != true`,
  });
}

/** Полная оплата через API под moderator (как в paid-invoice-notification.spec.ts). */
async function payFull(invoiceId: string) {
  const moderatorPb = await authAs('moderator');
  const today = todayIso();
  await moderatorPb.collection('invoices').update(invoiceId, {
    paid: true,
    paid_date: today,
    paid_amount: 0,
    payment_amounts: [],
  });
}

test.describe('Постоплата: авто-документ не создаётся', () => {
  test('№1 UI-создание с «Постоплатой» → полная оплата → документа нет ни в PB, ни в /docs', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const marker = uniqueMarker('Постопл1');

    await loginViaUi(page, 'moderator');
    await page.getByRole('button', { name: 'Добавить счёт' }).first().click();

    const table = page.locator('table');
    const counterpartyInput = table.locator('input[placeholder="Контрагент"]:visible');
    const purposeInput = table.locator('input[placeholder="Назначение"]:visible');
    const invoiceNoInput = table.locator('input[placeholder="Счет"]:visible');
    const amountInput = table.locator('input[placeholder="Сумма"]:visible');
    const postpaymentCheckbox = table.getByRole('checkbox', { name: /Постоплата/ }).first();

    // Черновик может закрыться из-за ре-рендера таблицы — повторяем заполнение целиком.
    await expect(async () => {
      if ((await counterpartyInput.count()) === 0) {
        await page.getByRole('button', { name: 'Добавить счёт' }).first().click();
      }
      await counterpartyInput.fill(marker);
      await purposeInput.fill('Оплата по договору');
      await invoiceNoInput.fill(uniqueMarker('№'));
      await expect(counterpartyInput).toHaveValue(marker);

      await amountInput.click();
      await amountInput.fill('');
      await amountInput.pressSequentially('10000', { delay: 10 });
      await expect(amountInput).toHaveValue('10 000');
      await amountInput.blur();

      await postpaymentCheckbox.check();
      await expect(postpaymentCheckbox).toBeChecked();
    }).toPass({ timeout: 60_000 });

    await page
      .getByRole('button', { name: 'Сохранить счёт' })
      .filter({ visible: true })
      .first()
      .click();
    await expect(page.getByRole('alert').filter({ hasText: 'Счёт добавлен' })).toBeVisible();

    const pb = await authAs('moderator');
    const invoice = await findInvoiceByMarker(pb, marker);
    expect(invoice).toBeTruthy();
    expect(invoice.postpayment).toBe(true);
    const invoiceId = String(invoice.id);

    await payFull(invoiceId);

    // Якорь завершённости хука: счёт реально оплачен в БД.
    await expect
      .poll(async () => {
        const fresh = await pb.collection('invoices').getOne(invoiceId);
        return fresh.paid === true;
      })
      .toBe(true);

    expect(await documentsOfInvoice(pb, invoiceId)).toHaveLength(0);

    // Навигация в /docs занимает секунды — у хука достаточно времени создать документ, если бы он собирался.
    await page.goto('http://localhost:5173/docs');
    await expect(page.getByText('Документы')).toBeVisible();
    await expect(page.locator('tr').filter({ hasText: marker })).toHaveCount(0);
    expect(await documentsOfInvoice(pb, invoiceId)).toHaveLength(0);
  });

  test('№2 «Постоплата» снята в редактировании до оплаты → документ создаётся', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const marker = uniqueMarker('Постопл2');
    const pb = await authAs('moderator');

    const invoice = await createInvoice(pb, {
      date: todayIso(),
      counterparty: marker,
      amount: 10000,
      postpayment: true,
    });
    const invoiceId = String(invoice.id);
    expect(invoice.postpayment).toBe(true);

    await loginViaUi(page, 'moderator');
    await openInvoiceMenu(page, marker, 'Редактировать');

    const modal = page.getByRole('dialog').filter({ hasText: 'Редактирование счёта' });
    await expect(modal).toBeVisible();
    const checkbox = modal.getByRole('checkbox', { name: /Постоплата/ });
    await expect(checkbox).toBeChecked();
    await checkbox.uncheck();
    await expect(checkbox).not.toBeChecked();
    await modal.getByRole('button', { name: 'Сохранить' }).click();
    await expect(modal).toBeHidden();

    const fresh = await pb.collection('invoices').getOne(invoiceId);
    expect(fresh.postpayment).toBe(false);

    await payFull(invoiceId);

    await expect
      .poll(async () => (await documentsOfInvoice(pb, invoiceId)).length, {
        timeout: 20_000,
        message: 'Ожидали авто-документ после оплаты счёта без постоплаты',
      })
      .toBe(1);
  });

  test('№4 частичная → полная оплата постоплатного (остаток) → документа нет', async ({ page }) => {
    test.setTimeout(180_000);
    const marker = uniqueMarker('Постопл4');
    const pb = await authAs('moderator');

    const invoice = await createInvoice(pb, {
      date: todayIso(),
      counterparty: marker,
      amount: 10000,
      postpayment: true,
    });
    const invoiceId = String(invoice.id);

    await loginViaUi(page, 'moderator');
    const row = page.locator('tr').filter({ hasText: marker }).first();
    await expect(row).toBeVisible();
    await row.getByRole('button', { name: 'Оплатить' }).first().click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Сумма к оплате').fill('4000');
    await dialog.getByRole('button', { name: 'Оплатить' }).click();
    await expect(page.getByText('Статус счёта обновлён')).toBeVisible();

    // Частичная оплата создаёт копию-остаток на 6000; флаг обязан наследоваться,
    // иначе оплата остатка создаст документ вопреки «Постоплате» оригинала.
    await expect
      .poll(
        async () =>
          (
            await pb
              .collection('invoices')
              .getFullList({ filter: `original_invoice_id = "${invoiceId}"` })
          ).length,
        { timeout: 20_000, message: 'Ожидали копию-остаток после частичной оплаты' },
      )
      .toBe(1);

    const copies = await pb
      .collection('invoices')
      .getFullList({ filter: `original_invoice_id = "${invoiceId}"` });
    const remainder = copies[0]!;
    expect(Number(remainder.amount)).toBe(6000);
    expect(remainder.postpayment).toBe(true);
    expect(await documentsOfInvoice(pb, invoiceId)).toHaveLength(0);

    await payFull(String(remainder.id));

    await expect
      .poll(async () => {
        const fresh = await pb.collection('invoices').getOne(String(remainder.id));
        return fresh.paid === true;
      })
      .toBe(true);

    expect(await documentsOfInvoice(pb, invoiceId)).toHaveLength(0);
    expect(await documentsOfInvoice(pb, String(remainder.id))).toHaveLength(0);

    await page.goto('http://localhost:5173/docs');
    await expect(page.getByText('Документы')).toBeVisible();
    await expect(page.locator('tr').filter({ hasText: marker })).toHaveCount(0);
  });

  test('№3 «Постоплата» включена в редактировании и переживает перезагрузку → оплаты без документа', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const marker = uniqueMarker('Постопл3');
    const pb = await authAs('moderator');

    const invoice = await createInvoice(pb, {
      date: todayIso(),
      counterparty: marker,
      amount: 10000,
    });
    const invoiceId = String(invoice.id);
    expect(invoice.postpayment).toBe(false);

    await loginViaUi(page, 'moderator');
    await openInvoiceMenu(page, marker, 'Редактировать');

    const modal = page.getByRole('dialog').filter({ hasText: 'Редактирование счёта' });
    await expect(modal).toBeVisible();
    const checkbox = modal.getByRole('checkbox', { name: /Постоплата/ });
    await expect(checkbox).not.toBeChecked();
    await checkbox.check();
    await modal.getByRole('button', { name: 'Сохранить' }).click();
    await expect(modal).toBeHidden();

    await page.reload();
    await openInvoiceMenu(page, marker, 'Редактировать');
    const modalAfterReload = page.getByRole('dialog').filter({ hasText: 'Редактирование счёта' });
    await expect(modalAfterReload).toBeVisible();
    await expect(modalAfterReload.getByRole('checkbox', { name: /Постоплата/ })).toBeChecked();
    await modalAfterReload.getByRole('button', { name: 'Отмена' }).click();
    await expect(modalAfterReload).toBeHidden();

    const fresh = await pb.collection('invoices').getOne(invoiceId);
    expect(fresh.postpayment).toBe(true);

    await payFull(invoiceId);
    await expect
      .poll(async () => {
        const paid = await pb.collection('invoices').getOne(invoiceId);
        return paid.paid === true;
      })
      .toBe(true);
    expect(await documentsOfInvoice(pb, invoiceId)).toHaveLength(0);
  });

  test('№5 отмена и повторная оплата постоплатного → документ не возобновляется', async () => {
    test.setTimeout(180_000);
    const marker = uniqueMarker('Постопл5');
    const pb = await authAs('moderator');

    const invoice = await createInvoice(pb, {
      date: todayIso(),
      counterparty: marker,
      amount: 10000,
      postpayment: true,
    });
    const invoiceId = String(invoice.id);

    await payFull(invoiceId);
    await expect
      .poll(async () => (await pb.collection('invoices').getOne(invoiceId)).paid === true)
      .toBe(true);
    expect(await documentsOfInvoice(pb, invoiceId)).toHaveLength(0);

    await pb.collection('invoices').update(invoiceId, { paid: false });
    await expect
      .poll(async () => (await pb.collection('invoices').getOne(invoiceId)).paid === false)
      .toBe(true);

    await payFull(invoiceId);
    await expect
      .poll(async () => (await pb.collection('invoices').getOne(invoiceId)).paid === true)
      .toBe(true);
    expect(await documentsOfInvoice(pb, invoiceId)).toHaveLength(0);
  });
});
