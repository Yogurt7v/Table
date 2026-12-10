import { FilesDialog } from '@/shared/components/FilesDialog';

interface InvoiceDraftFilesDialogProps {
  opened: boolean;
  /** Очередь файлов черновика — состояние формы нового счёта. */
  files: File[];
  onChange: (files: File[]) => void;
  onClose: () => void;
}

/** Диалог вложений нового счёта: файлы остаются в черновике до создания счёта. */
export function InvoiceDraftFilesDialog({
  opened,
  files,
  onChange,
  onClose,
}: InvoiceDraftFilesDialogProps) {
  // Загрузки здесь нет: FilesDropZone только складывает файлы в состояние черновика.
  return (
    <FilesDialog
      opened={opened}
      onClose={onClose}
      title="Вложения: новый счёт"
      files={[]}
      showExisting={false}
      canManageFiles
      maxFiles={30}
      picked={files}
      onPickedChange={onChange}
      hint="Файлы будут загружены после создания счёта"
      emptyText="Файлов нет"
      deleteLabel="Удалить файл"
      deleteTitle="Удаление файла"
      deleteNoun="файл"
      limitNoun="файлов"
    />
  );
}
