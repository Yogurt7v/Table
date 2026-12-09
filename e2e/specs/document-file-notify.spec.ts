import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test, expect, loginViaUi, uniqueMarker } from '../fixtures';
import { authAs, createDocumentManually, todayIso } from '../utils/pb';
import { openDocumentsPage, openDocumentCard, uploadDocumentFile } from '../utils/ui';

const filePath = path.join(os.tmpdir(), `document-file-notify-${Date.now()}.txt`);

test.beforeAll(() => {
  fs.writeFileSync(filePath, 'файл для проверки уведомления о статусе документа');
});

test.afterAll(() => {
  fs.rmSync(filePath, { force: true });
});

/**
 * Уведомления document_status, адресованные модератору, по конкретному документу.
 * Читаем клиентом модератора: listRule уведомлений пускает только к своим записям.
 */
async function moderatorStatusNotifications(documentId: string) {
  const moderator = await authAs('moderator');
  const moderatorId = String(moderator.authStore.model?.id ?? '');
  return moderator.collection('notifications').getFullList({
    filter: `document_id = "${documentId}" && type = "document_status" && user_id = "${moderatorId}"`,
  });
}

/**
 * Уведомления указанного типа, адресованные ответственному пользователю role.
 * Читаем клиентом этой роли: listRule пускает только к своим записям.
 */
async function roleNotifications(
  documentId: string,
  role: 'user' | 'moderator' | 'admin',
  type: string,
) {
  const client = await authAs(role);
  const userId = String(client.authStore.model?.id ?? '');
  return client.collection('notifications').getFullList({
    filter: `document_id = "${documentId}" && type = "${type}" && user_id = "${userId}"`,
  });
}

test.describe('Документы: уведомления о статусе при загрузке файла', () => {
  test('пользователь загружает файл — модератор получает уведомление document_status', async ({
    page,
    orgId,
    objectId,
  }) => {
    test.setTimeout(120_000);

    const adminPb = await authAs('admin');
    const userPb = await authAs('user');
    const userId = String(userPb.authStore.model?.id ?? '');
    const marker = uniqueMarker('ФайлУведПользователь');
    const document = await createDocumentManually(adminPb, {
      orgId,
      objectId,
      paymentDate: todayIso(),
      counterparty: marker,
      amount: 1000,
      responsibleId: userId,
    });
    const documentId = String(document.id);

    // Загрузка идёт через UI: именно фронтенд помечает обновление статуса файловой операцией.
    await loginViaUi(page, 'user');
    await openDocumentsPage(page);
    await openDocumentCard(page, marker);
    await uploadDocumentFile(page, filePath);

    // Статус предоставления обновлён серверной операцией загрузки файла.
    const stored = await adminPb.collection('documents').getOne(documentId);
    expect(stored.provided).toBe(true);

    // Модератор — не автор действия, поэтому должен получить уведомление о статусе.
    await expect
      .poll(async () => (await moderatorStatusNotifications(documentId)).length)
      .toBeGreaterThanOrEqual(1);

    // Ответственный сам загрузил файл — отдельное уведомление ему не нужно.
    await expect
      .poll(async () => (await roleNotifications(documentId, 'user', 'document_file_added')).length)
      .toBe(0);
  });

  test('администратор загружает файл — модератор не получает уведомление document_status', async ({
    page,
    orgId,
    objectId,
  }) => {
    test.setTimeout(120_000);

    const adminPb = await authAs('admin');
    const userPb = await authAs('user');
    const userId = String(userPb.authStore.model?.id ?? '');
    const marker = uniqueMarker('ФайлУведАдмин');
    const document = await createDocumentManually(adminPb, {
      orgId,
      objectId,
      paymentDate: todayIso(),
      counterparty: marker,
      amount: 1000,
      responsibleId: userId,
    });
    const documentId = String(document.id);

    await loginViaUi(page, 'admin');
    await openDocumentsPage(page);
    await openDocumentCard(page, marker);
    await uploadDocumentFile(page, filePath);

    // Статус обновлён файловой операцией — но как действие администратора,
    // поэтому серверный хук не должен слать document_status модератору.
    const stored = await adminPb.collection('documents').getOne(documentId);
    expect(stored.provided).toBe(true);

    await expect.poll(async () => (await moderatorStatusNotifications(documentId)).length).toBe(0);

    await expect
      .poll(async () => (await roleNotifications(documentId, 'user', 'document_file_added')).length)
      .toBeGreaterThanOrEqual(1);

    await expect
      .poll(
        async () =>
          (await roleNotifications(documentId, 'moderator', 'document_file_added')).length,
      )
      .toBe(0);
  });

  test('модератор загружает файл — ответственный получает document_file_added, администратор не получает document_status', async ({
    page,
    orgId,
    objectId,
  }) => {
    test.setTimeout(120_000);

    const adminPb = await authAs('admin');
    const userPb = await authAs('user');
    const userId = String(userPb.authStore.model?.id ?? '');
    const marker = uniqueMarker('ФайлУведМодератор');
    const document = await createDocumentManually(adminPb, {
      orgId,
      objectId,
      paymentDate: todayIso(),
      counterparty: marker,
      amount: 1000,
      responsibleId: userId,
    });
    const documentId = String(document.id);

    await loginViaUi(page, 'moderator');
    await openDocumentsPage(page);
    await openDocumentCard(page, marker);
    await uploadDocumentFile(page, filePath);

    const stored = await adminPb.collection('documents').getOne(documentId);
    expect(stored.provided).toBe(true);

    await expect
      .poll(async () => (await roleNotifications(documentId, 'admin', 'document_status')).length)
      .toBe(0);

    await expect
      .poll(async () => (await roleNotifications(documentId, 'user', 'document_file_added')).length)
      .toBeGreaterThanOrEqual(1);
  });
});
