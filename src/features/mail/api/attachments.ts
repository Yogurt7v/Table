/** Вложения писем: чтение, загрузка, удаление и построение URL. */

import { pb } from '@/api/client';
import type { IMailFile, MailType } from '@/shared/types';
import {
  uploadFormDataWithProgress,
  type UploadProgress,
} from '@/shared/utils/upload-with-progress';
import { MAIL_FILES_COLLECTION } from './constants.ts';
import { currentActorId, currentActorName, qTag } from './shared.ts';

/** Attachments of one mail, in upload order. Keyed by the polymorphic mail_id. */
export function getMailFiles(mailId: string, mailType: MailType) {
  return pb.collection(MAIL_FILES_COLLECTION).getFullList<IMailFile>({
    filter: `mail_id = "${qTag(mailId)}" && mail_type = "${mailType}"`,
    sort: 'created',
  });
}

/**
 * URL вложения. `pb.files.getURL` ждёт одно имя файла, а `mail_files.file` —
 * multiple-поле, поэтому берём первый элемент: `uploadMailFiles` создаёт по
 * одной записи на файл. `getURL` сам возвращает `''` на неполной записи, что
 * в `<Anchor href>` даёт битую ссылку, поэтому пустое приводим к `null`.
 */
export function getMailFileUrl(fileRecord: IMailFile): string | null {
  const filename = fileRecord.file?.[0];
  if (!filename) return null;
  return pb.files.getURL(fileRecord, filename) || null;
}

/**
 * Uploads attachments as one `mail_files` record per file. `name` is a single
 * text column while `file` allows up to 10 files, so batching several files
 * into one record has nowhere to put per-file names; the FormData field names
 * match createInvoiceFile's convention exactly.
 */
export async function uploadMailFiles(
  mailId: string,
  mailType: MailType,
  organizationId: string,
  files: File[],
  onProgress?: (progress: UploadProgress) => void,
) {
  const actorId = currentActorId();
  const actorName = currentActorName();
  const totalBytes = files.reduce((sum, file) => sum + file.size, 0) || 1;
  let uploadedBytes = 0;
  const result: IMailFile[] = [];

  // Загружаем по одному, чтобы отдавать реальный прогресс по байтам.
  for (const file of files) {
    const formData = new FormData();
    formData.append('mail_id', mailId);
    formData.append('mail_type', mailType);
    formData.append('organization_id', organizationId);
    formData.append('file', file);
    formData.append('name', file.name);
    formData.append('created_by', actorId);
    formData.append('created_by_name', actorName);

    const created = await uploadFormDataWithProgress<IMailFile>(
      MAIL_FILES_COLLECTION,
      formData,
      (progress) => {
        const loaded = uploadedBytes + (file.size * progress.percent) / 100;
        onProgress?.({
          loaded,
          total: totalBytes,
          percent: Math.min(99, Math.round((loaded / totalBytes) * 100)),
          remainingSeconds: progress.remainingSeconds,
        });
      },
    );
    uploadedBytes += file.size;
    onProgress?.({
      loaded: uploadedBytes,
      total: totalBytes,
      percent: Math.round((uploadedBytes / totalBytes) * 100),
    });
    result.push(created);
  }

  return result;
}

/** Удаляет запись вложения письма. */
export function deleteMailFile(id: string) {
  return pb.collection(MAIL_FILES_COLLECTION).delete(id);
}
