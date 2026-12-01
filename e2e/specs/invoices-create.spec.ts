import { test, expect } from '../fixtures';
import { loginViaUi } from '../utils/ui';
import { authAs, resolveTestOrgId, findInvoiceByMarker } from '../utils/pb';
import { uniqueMarker } from '../data';

test.describe('Счета: создание', () => {
  test('создание через UI-форму, маркер виден в реестре и в БД (seq авт.)', async ({ page }) => {
    await loginViaUi(page, 'moderator');
    const pb = await authAs('moderator');
    const orgId = await resolveTestOrgId(pb);
    const marker = uniqueMarker('Счёт');
    const invoiceNo = uniqueMarker('№');

    await page.getByRole('button', { name: 'Добавить счёт' }).first().click();

    // Локаторы вынесены в переменные — нужны и для fill, и для повторных проверок.
    const counterpartyInput = page.locator('input[placeholder="Контрагент"]:visible');
    const purposeInput = page.locator('input[placeholder="Назначение"]:visible');
    const invoiceNoInput = page.locator('input[placeholder="Счет"]:visible');
    const amountInput = page.locator('input[placeholder="Сумма"]:visible');

    // --- Заполнение обычных текстовых полей ---
    await counterpartyInput.fill(marker);
    await purposeInput.fill('Оплата по договору');
    await invoiceNoInput.fill(invoiceNo);

    // Синхронизация React-состояния: дожидаемся, что значения реально
    // попали в контролируемые инпуты, иначе validateDraftFields увидит пустые поля.
    await expect(counterpartyInput).toHaveValue(marker);
    await expect(purposeInput).toHaveValue('Оплата по договору');
    await expect(invoiceNoInput).toHaveValue(invoiceNo);

    // --- Заполнение суммы (NumberInput из Mantine) ---
    // fill() пишет в DOM мгновенно, а внутреннее состояние Mantine обновляется
    // асинхронно через onChange. Из-за этого перед сохранением (на blur/ре-рендере)
    // поле может сброситься на 0. pressSequentially генерирует настоящие
    // keystroke-события и даёт Mantine время обновить состояние на каждом символе.
    await amountInput.click();
    await amountInput.fill('');
    await amountInput.pressSequentially('125000', { delay: 10 });

    // NumberInput форматирует с thousandSeparator=" " → "125 000"
    await expect(amountInput).toHaveValue('125 000');

    // Снимаем фокус с поля суммы и убеждаемся, что после blur значение
    // не сбросилось. Это ключевая защита от сброса на 0 перед сохранением.
    await amountInput.blur();
    await expect(amountInput).toHaveValue('125 000');

    // Контрольная проверка прямо перед кликом: если сброс происходит
    // из-за useEffect/дебаунса в форме, тест упадёт здесь, а не после клика.
    await expect(amountInput).toHaveValue('125 000');

    await page
      .getByRole('button', { name: 'Сохранить счёт' })
      .filter({ visible: true })
      .first()
      .click();

    // --- Проверка тоста из Mantine ---
    // getByText('Счёт добавлен') матчит по подстроке и цепляет маркер в таблице.
    // getByRole('alert') находит именно уведомления Mantine, filter сужает до нужного.
    await expect(page.getByRole('alert').filter({ hasText: 'Счёт добавлен' })).toBeVisible();

    // --- Проверка в реестре ---
    await expect(page.locator('table').getByText(marker).first()).toBeVisible();

    // --- Проверка в БД ---
    const inv = await findInvoiceByMarker(pb, marker);
    expect(inv).toBeTruthy();
    expect(Number(inv.amount)).toBe(125000);
    expect(Number(inv.seq)).toBeGreaterThan(0);
    expect(inv.organization_id).toBe(orgId);
  });
});
