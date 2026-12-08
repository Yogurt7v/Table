import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures';
import { loginViaUi } from '../utils/ui';
import { uniqueMarker } from '../data';

/** Пять нажатий Ctrl+Shift+1 — порог, после которого в админке появляются глазки. */
async function pressRevealCombination(page: Page): Promise<void> {
  for (let press = 0; press < 5; press += 1) {
    await page.keyboard.press('Control+Shift+1');
  }
}

test.describe('Администрирование', () => {
  test('вкладки админки доступны admin', async ({ page }) => {
    await loginViaUi(page, 'admin');
    await page.goto('http://localhost:5173/admin');
    await expect(page.getByRole('tab', { name: /Организации/ })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Пользователи/ })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Архив счетов/ })).toBeVisible();
  });

  test('user не имеет доступа к /admin', async ({ page }) => {
    await loginViaUi(page, 'user');
    await page.goto('http://localhost:5173/admin');
    await expect(page.getByText(/Доступ запрещён|нет доступа/i).first()).toBeVisible();
  });

  test('админ скрывает организацию и возвращает её через секретную комбинацию', async ({
    page,
    client,
  }) => {
    const name = uniqueMarker('E2E-скрытая');
    const admin = await client.collection('users').getFirstListItem('login = "admin"');
    const org = await client.collection('organizations').create({ name, color: '#228be6' });
    await client.collection('organization_users').create({
      user_id: admin.id,
      organization_id: org.id,
      role: 'admin',
      objects: [],
      can_view_invoices: true,
      can_view_documents: true,
    });

    try {
      await loginViaUi(page, 'admin', name);
      await page.goto('http://localhost:5173/admin');
      await expect(page.getByRole('heading', { name: 'Администрирование' })).toBeVisible();

      const row = page.getByRole('row').filter({ hasText: name });
      await expect(row).toBeVisible();
      await expect(page.getByRole('button', { name: `Скрыть организацию «${name}»` })).toHaveCount(
        0,
      );

      // Комбинация открывает глазки; сокрытие убирает организацию из таблицы и перезагружает страницу.
      await pressRevealCombination(page);
      const reloadAfterHide = page.waitForEvent('load');
      await page.getByRole('button', { name: `Скрыть организацию «${name}»` }).click();
      await reloadAfterHide;
      await expect(page.getByRole('tab', { name: /Организации/ })).toBeVisible();

      await expect(
        page.getByRole('button', { name: /^(Скрыть|Показать) организацию «/ }),
      ).toHaveCount(0);
      await expect(row).toHaveCount(0);
      expect((await client.collection('organizations').getOne(org.id)).hidden).toBe(true);

      // Повторная комбинация возвращает скрытую организацию с пометкой «Скрыта».
      await pressRevealCombination(page);
      await expect(row).toBeVisible();
      await expect(row.getByText('Скрыта', { exact: true })).toBeVisible();
      const reloadAfterRestore = page.waitForEvent('load');
      await page.getByRole('button', { name: `Показать организацию «${name}»` }).click();
      await reloadAfterRestore;
      await expect(page.getByRole('tab', { name: /Организации/ })).toBeVisible();

      await expect(
        page.getByRole('button', { name: /^(Скрыть|Показать) организацию «/ }),
      ).toHaveCount(0);
      await expect(row).toBeVisible();
      await expect(row.getByText('Скрыта', { exact: true })).toHaveCount(0);
      expect((await client.collection('organizations').getOne(org.id)).hidden).toBe(false);
    } finally {
      await client.collection('organizations').delete(org.id);
    }
  });
});
