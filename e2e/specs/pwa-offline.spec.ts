import { test, expect, loginViaUi } from '../fixtures';

test.describe('PWA: офлайн-режим', () => {
  test('№9 без сети данные скрыты и видна заглушка, после восстановления сети данные вернулись', async ({
    page,
  }) => {
    test.setTimeout(120_000);

    await loginViaUi(page, 'admin');
    const heading = page.getByRole('heading', { name: 'Счета', exact: true });
    await expect(heading).toBeVisible();

    await page.context().setOffline(true);
    await expect(page.getByTestId('offline-stub')).toBeVisible();
    await expect(page.getByText('Нет соединения с интернетом')).toBeVisible();
    await expect(heading).toBeHidden();

    await page.context().setOffline(false);
    await expect(page.getByTestId('offline-stub')).toBeHidden();
    await expect(heading).toBeVisible();
  });
});
