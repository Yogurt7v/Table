import { useState } from 'react';
import { notifications } from '@mantine/notifications';
import { useQuery } from '@tanstack/react-query';
import { getInvoiceFiles, getInvoiceFileUrl } from '@/api/collections';
import {
  useCreateInvoiceFile,
  useDeleteInvoiceFile,
} from '@/features/invoices/hooks/useInvoiceFiles';
import { FilesDialog, type FilesDialogFile } from '@/shared/components/FilesDialog';
import type { IInvoiceFile } from '@/shared/types';

/** Сколько вложений можно прикрепить к одному счёту. */
const MAX_FILES = 30;

interface InvoiceFilesModalProps {
  invoiceId: string | null;
  invoiceLabel: string;
  orgId: string;
  opened: boolean;
  canManageFiles: boolean;
  onClose: () => void;
}

/**
 * Диалог вложений счёта из меню действий: список файлов счёта, загрузка пачки
 * и мягкое удаление. Общий диалог отвечает за отображение, хуки — за данные.
 */
export function InvoiceFilesModal({
  invoiceId,
  invoiceLabel,
  orgId,
  opened,
  canManageFiles,
  onClose,
}: InvoiceFilesModalProps) {
  const [picked, setPicked] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number | undefined>(undefined);
  const [uploadRemaining, setUploadRemaining] = useState<number | undefined>(undefined);

  const { data: files, isLoading } = useQuery({
    queryKey: ['invoice_files_detail', invoiceId],
    queryFn: () => getInvoiceFiles(invoiceId!),
    enabled: opened && !!invoiceId,
  });

  const createFile = useCreateInvoiceFile(orgId);
  const deleteFile = useDeleteInvoiceFile(orgId);

  const existing: FilesDialogFile[] = (files ?? []).map((file) => ({
    id: file.id,
    name: file.name,
    url: getInvoiceFileUrl(file),
  }));
  const remaining = Math.max(0, MAX_FILES - existing.length);

  const handleUpload = async () => {
    if (!invoiceId || picked.length === 0) return;
    const batch = picked.slice(0, remaining);
    if (batch.length === 0) return;

    // Реальный прогресс: байты текущего файла + уже загруженные файлы.
    const totalBytes = batch.reduce((sum, file) => sum + file.size, 0) || 1;
    let uploadedBytes = 0;
    setUploadProgress(0);
    setUploadRemaining(undefined);

    const results: PromiseSettledResult<unknown>[] = [];
    for (const file of batch) {
      try {
        const value = await createFile.mutateAsync({
          invoiceId,
          file,
          name: file.name,
          onProgress: (progress) => {
            const loaded = uploadedBytes + (file.size * progress.percent) / 100;
            setUploadProgress(Math.min(99, Math.round((loaded / totalBytes) * 100)));
            setUploadRemaining(progress.remainingSeconds);
          },
        });
        uploadedBytes += file.size;
        setUploadProgress(Math.round((uploadedBytes / totalBytes) * 100));
        results.push({ status: 'fulfilled', value });
      } catch (reason) {
        uploadedBytes += file.size;
        setUploadProgress(Math.round((uploadedBytes / totalBytes) * 100));
        results.push({ status: 'rejected', reason });
      }
    }

    const loadedIndexes = results.flatMap((result, index) =>
      result.status === 'fulfilled' ? [index] : [],
    );
    setPicked((prev) => prev.filter((_, index) => !loadedIndexes.includes(index)));
    setUploadProgress(undefined);
    setUploadRemaining(undefined);

    if (loadedIndexes.length === batch.length) {
      notifications.show({
        color: 'green',
        message: batch.length === 1 ? 'Файл загружен' : `Загружено файлов: ${batch.length}`,
      });
    } else {
      notifications.show({
        color: 'yellow',
        message: `Загружено файлов: ${loadedIndexes.length} из ${batch.length}. Остальные попробуйте ещё раз`,
      });
    }
  };

  const handleDelete = async (target: FilesDialogFile) => {
    const record: IInvoiceFile | undefined = files?.find((file) => file.id === target.id);
    if (!record) return;
    try {
      await deleteFile.mutateAsync(record);
      notifications.show({ color: 'green', message: 'Файл удалён' });
    } catch {
      notifications.show({ color: 'red', message: 'Не удалось удалить файл' });
    }
  };

  // Общий диалог получает файлы счёта; загрузка и удаление идут через хуки счетов.
  return (
    <FilesDialog
      opened={opened}
      onClose={onClose}
      title={`Файлы: ${invoiceLabel}`}
      files={existing}
      isLoading={isLoading}
      canManageFiles={canManageFiles}
      maxFiles={MAX_FILES}
      picked={picked}
      onPickedChange={setPicked}
      onUpload={handleUpload}
      uploading={createFile.isPending}
      uploadProgress={uploadProgress}
      uploadRemainingSeconds={uploadRemaining}
      onDelete={handleDelete}
      deleting={deleteFile.isPending}
      emptyText="Файлов нет"
      deleteLabel="Удалить файл"
      deleteTitle="Удаление файла"
      deleteNoun="файл"
      limitNoun="файлов"
    />
  );
}
