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

    // Часть файлов может не загрузиться: убираем из очереди только загруженные.
    const results = await Promise.allSettled(
      batch.map((file) => createFile.mutateAsync({ invoiceId, file, name: file.name })),
    );
    const loadedIndexes = results.flatMap((result, index) =>
      result.status === 'fulfilled' ? [index] : [],
    );
    setPicked((prev) => prev.filter((_, index) => !loadedIndexes.includes(index)));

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
