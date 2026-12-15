import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test, expect, loginViaUi, uniqueMarker } from '../fixtures';
import { authAs, findInvoiceByMarker } from '../utils/pb';

test.describe('Счета: файлы черновика до создания', () => {
  test('№10 несколько файлов, прикреплённых в черновике, загружаются после создания счёта', async ({
    page,
  }) => {
    test.setTimeout(180_000);

    const stamp = Date.now();
    const name1 = `draft-a-${stamp}.txt`;
    const name2 = `draft-b-${stamp}.txt`;
    const file1 = path.join(os.tmpdir(), name1);
    const file2 = path.join(os.tmpdir(), name2);
    fs.writeFileSync(file1, 'первый файл черновика');
    fs.writeFileSync(file2, 'второй файл черновика');

    try {
      const marker = uniqueMarker('ДрафтФайл');
      await loginViaUi(page, 'moderator');

      const table = page.locator('table');
      const counterpartyInput = table.locator('input[placeholder="Контрагент"]:visible');
      const purposeInput = table.locator('input[placeholder="Назначение"]:visible');
      const invoiceNoInput = table.locator('input[placeholder="Счет"]:visible');
      const amountInput = table.locator('input[placeholder="Сумма"]:visible');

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
        await amountInput.pressSequentially('5000', { delay: 10 });
        await expect(amountInput).toHaveValue('5 000');
        await amountInput.blur();
      }).toPass({ timeout: 60_000 });

      await table.getByRole('button', { name: 'Прикрепить файл' }).click();
      const dialog = page.getByRole('dialog').filter({ hasText: 'Вложения: новый счёт' });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByText('Файлы будут загружены после создания счёта')).toBeVisible();

      await dialog.locator('input[type="file"]').setInputFiles([file1, file2]);
      await expect(dialog.getByText(name1)).toBeVisible();
      await expect(dialog.getByText(name2)).toBeVisible();

      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();

      await page
        .getByRole('button', { name: 'Сохранить счёт' })
        .filter({ visible: true })
        .first()
        .click();
      await expect(page.getByRole('alert').filter({ hasText: 'Счёт добавлен' })).toBeVisible({
        timeout: 30_000,
      });

      const pb = await authAs('moderator');
      const invoice = await findInvoiceByMarker(pb, marker);
      expect(invoice).toBeTruthy();

      await expect
        .poll(
          async () => {
            const files = await pb.collection('invoice_files').getFullList({
              filter: `invoice_id = "${String(invoice.id)}" && is_deleted != true`,
            });
            return files.map((f) => f.name).sort();
          },
          { timeout: 20_000, message: 'Ожидали оба файла черновика у созданного счёта' },
        )
        .toEqual([name1, name2].sort());

      const files = await pb.collection('invoice_files').getFullList({
        filter: `invoice_id = "${String(invoice.id)}" && is_deleted != true`,
      });
      expect(files).toHaveLength(2);
      expect(files.map((f) => f.name).sort()).toEqual([name1, name2].sort());
    } finally {
      fs.rmSync(file1, { force: true });
      fs.rmSync(file2, { force: true });
    }
  });
});
