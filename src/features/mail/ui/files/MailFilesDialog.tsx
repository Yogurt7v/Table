import { useMemo, useState } from 'react';
import { notifications } from '@mantine/notifications';
import { useDeleteMailFile, useMailFiles, useUploadMailFiles } from '@/shared/hooks/useMail';
import { getMailFileUrl } from '@/api/mail';
import { FilesDialog, type FilesDialogFile } from '@/shared/components/FilesDialog';
import type { IMailFile, MailType } from '@/shared/types';
import { formatMailTimestamp } from '@/features/mail/model/mail-date';

/**
 * Ограничение на письмо: одна запись `mail_files` хранит до десяти файлов,
 * но записей может быть несколько — на письмо допускаем тридцать вложений.
 */
const MAX_FILES = 30;

/**
 * Достаёт оригинальное имя файла из записи, если бэкенд его отдаёт.
 * PocketBase переименовывает файлы при сохранении, поэтому `file.name`
 * может быть нормализованным. Поддерживаем несколько возможных имён поля,
 * чтобы компонент не ломался при смене бэкенда.
 */
function getOriginalFileName(file: IMailFile): string {
  const record = file as unknown as Record<string, unknown>;
  const candidates = ['originalName', 'original_name', 'originalFilename', 'original_filename'];
  for (const key of candidates) {
    const value = record[key];
    if (typeof value === 'string' && value.trim().length > 0) return value;
  }
  return file.name;
}

interface MailFilesDialogProps {
  mailId: string | null;
  mailType: MailType;
  mailLabel: string;
  orgId: string;
  opened: boolean;
  canManageFiles: boolean;
  onClose: () => void;
}

/**
 * Модалка вложений письма: список уже загруженных файлов с удалением и
 * универсальная зона выбора/загрузки новых. Загрузку и удаление выполняют
 * хуки почты, пишет и читает список сам диалог.
 */
export default function MailFilesDialog({
  mailId,
  mailType,
  mailLabel,
  orgId,
  opened,
  canManageFiles,
  onClose,
}: MailFilesDialogProps) {
  const id = opened && mailId ? mailId : '';
  const [picked, setPicked] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number | undefined>(undefined);
  const [uploadRemaining, setUploadRemaining] = useState<number | undefined>(undefined);

  const { data: files, isLoading } = useMailFiles(id, mailType);
  const upload = useUploadMailFiles(orgId);
  const remove = useDeleteMailFile(orgId);

  const existing = useMemo<FilesDialogFile[]>(
    () =>
      (files ?? []).map((file) => ({
        id: file.id,
        name: getOriginalFileName(file),
        url: getMailFileUrl(file),
        meta: file.created ? formatMailTimestamp(file.created) : undefined,
      })),
    [files],
  );

  const handleUpload = async () => {
    if (!mailId || picked.length === 0) return;
    const batch = picked.slice(0, Math.max(0, MAX_FILES - existing.length));
    if (batch.length === 0) return;
    // Кнопка заменяется прогресс-баром на время загрузки.
    setUploadProgress(0);
    setUploadRemaining(undefined);
    try {
      await upload.mutateAsync({
        mailId,
        mailType,
        files: batch,
        onProgress: (progress) => {
          setUploadProgress(progress.percent);
          setUploadRemaining(progress.remainingSeconds);
        },
      });
      setUploadProgress(100);
      setPicked([]);
      notifications.show({
        color: 'green',
        message: batch.length === 1 ? 'Вложение загружено' : `Загружено вложений: ${batch.length}`,
      });
    } catch {
      /* тост об ошибке показывает onError в useUploadMailFiles */
    } finally {
      setUploadProgress(undefined);
      setUploadRemaining(undefined);
    }
  };

  const handleDelete = async (target: FilesDialogFile) => {
    const record = files?.find((file) => file.id === target.id);
    if (!record) return;
    try {
      await remove.mutateAsync(record);
      notifications.show({ color: 'green', message: 'Вложение удалено' });
    } catch {
      /* тост об ошибке показывает onError в useDeleteMailFile */
    }
  };

  // Общий диалог получает уже подготовленные строки, а действия — хуки почты.
  return (
    <FilesDialog
      opened={opened}
      onClose={onClose}
      title={`Вложения: ${mailLabel}`}
      files={existing}
      isLoading={isLoading}
      canManageFiles={canManageFiles}
      maxFiles={MAX_FILES}
      picked={picked}
      onPickedChange={setPicked}
      onUpload={handleUpload}
      uploading={upload.isPending}
      uploadProgress={uploadProgress}
      uploadRemainingSeconds={uploadRemaining}
      onDelete={handleDelete}
      deleting={remove.isPending}
      readOnlyNote="Просмотр вложений доступен, изменение — только тем, кто может редактировать письма."
    />
  );
}
