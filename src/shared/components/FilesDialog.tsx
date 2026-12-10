import { useState } from 'react';
import { LoadingSkeleton } from '@/shared/components/LoadingSkeleton';
import { ActionIcon, Anchor, Group, Modal, Paper, Stack, Text, Tooltip } from '@mantine/core';
import { IconTrash } from '@tabler/icons-react';
import { ConfirmModal } from '@/shared/components/ConfirmModal';
import { FilesDropZone, FileTypeIcon } from '@/shared/components/FilesDropZone';

/** Одна строка списка уже загруженных файлов в диалоге вложений. */
export interface FilesDialogFile {
  id: string;
  /** Имя для отображения — оригинальное имя файла, а не имя хранения. */
  name: string;
  /** URL скачивания; пустой, если запись есть, а файл недоступен. */
  url: string | null;
  /** Готоввая строка под именем, например дата загрузки. */
  meta?: string;
}

interface FilesDialogProps {
  opened: boolean;
  title: string;
  onClose: () => void;
  /** Уже загруженные файлы; для черновика передаётся пустой список. */
  files: FilesDialogFile[];
  showExisting?: boolean;
  isLoading?: boolean;
  canManageFiles: boolean;
  maxFiles?: number;
  /** Очередь выбранных файлов — состояние вызывающего. */
  picked: File[];
  onPickedChange: (files: File[]) => void;
  /** Без обработчика кнопки «Загрузить» нет: файлы остаются в браузере. */
  onUpload?: () => void | Promise<void>;
  uploading?: boolean;
  /** Прогресс загрузки 0-100 для индикации в зоне выбора. */
  uploadProgress?: number;
  /** Оставшееся время загрузки в секундах (оценка). */
  uploadRemainingSeconds?: number;
  onDelete?: (file: FilesDialogFile) => void | Promise<void>;
  deleting?: boolean;
  hint?: string;
  emptyText?: string;
  deleteLabel?: string;
  deleteTitle?: string;
  /** Слово в сообщении подтверждения: «вложение» или «файл». */
  deleteNoun?: string;
  limitNoun?: string;
  readOnlyNote?: string;
}

/** Лимит вложений по умолчанию: одна запись PocketBase хранит до десяти файлов. */
const DEFAULT_MAX_FILES = 30;

/**
 * Универсальный диалог вложений: список уже загруженных файлов с просмотром и
 * удалением, зона выбора новых и подтверждение удаления. Загрузка, удаление и
 * данные передаются вызывающим, поэтому диалог работает и с письмами, и со
 * счетами, и с черновиком, где файлы до создания счёта живут в браузере.
 */
export function FilesDialog({
  opened,
  title,
  onClose,
  files,
  showExisting = true,
  isLoading = false,
  canManageFiles,
  maxFiles = DEFAULT_MAX_FILES,
  picked,
  onPickedChange,
  onUpload,
  uploading = false,
  uploadProgress,
  uploadRemainingSeconds,
  onDelete,
  deleting = false,
  hint,
  emptyText = 'Вложений нет',
  deleteLabel = 'Удалить вложение',
  deleteTitle = 'Удаление вложения',
  deleteNoun = 'вложение',
  limitNoun = 'вложений',
  readOnlyNote,
}: FilesDialogProps) {
  const [fileToDelete, setFileToDelete] = useState<FilesDialogFile | null>(null);
  const remaining = Math.max(0, maxFiles - files.length);
  const totalCount = files.length + picked.length;

  /**
   * Скачивание с сохранением оригинального имени: атрибут `download` у ссылки
   * браузеры игнорируют для кросс-доменных URL, поэтому файл качаем через fetch
   * и blob-URL. При ошибке сети остаётся запасной путь — открыть в новой вкладке.
   */
  const handleDownload = async (url: string, filename: string) => {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(String(response.status));
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(objectUrl);
    } catch {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleDelete = () => {
    if (!fileToDelete) return;
    const target = fileToDelete;
    setFileToDelete(null);
    void onDelete?.(target);
  };

  // Список загруженного, зона выбора и диалог подтверждения удаления.
  return (
    <Modal opened={opened} onClose={onClose} title={title} size="md">
      {/* ── Уже загруженные файлы ─────────────────────────────── */}
      {showExisting &&
        (isLoading ? (
          <Group gap="xs" mb="md">
            <LoadingSkeleton size="xs" />
            <Text size="sm" c="dimmed">
              Загружаем список вложений…
            </Text>
          </Group>
        ) : files.length === 0 ? (
          <Text c="dimmed" mb="md">
            {emptyText}
          </Text>
        ) : (
          <Stack gap={6} mb="md">
            <Text size="xs" c="dimmed" fw={500}>
              Загружено · {files.length} из {maxFiles}
            </Text>
            {files.map((file) => {
              const url = file.url;
              return (
                <Paper key={file.id} withBorder p="xs" radius="sm">
                  <Group gap="sm" wrap="nowrap">
                    <FileTypeIcon name={file.name} />
                    <Stack gap={0} style={{ flex: 1, minWidth: 0 }}>
                      {url ? (
                        <Anchor
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          download={file.name}
                          onClick={(event) => {
                            event.preventDefault();
                            void handleDownload(url, file.name);
                          }}
                          size="sm"
                          truncate
                          title={file.name}
                        >
                          {file.name}
                        </Anchor>
                      ) : (
                        <Text size="sm" c="dimmed" truncate title={file.name}>
                          {file.name}
                        </Text>
                      )}
                      <Text size="xs" c={url ? 'dimmed' : 'orange'}>
                        {url ? 'Скачать' : 'Файл недоступен'}
                        {file.meta && ` · ${file.meta}`}
                      </Text>
                    </Stack>
                    {canManageFiles && onDelete && (
                      <Tooltip label={deleteLabel}>
                        <ActionIcon
                          size="sm"
                          color="red"
                          variant="subtle"
                          aria-label={deleteLabel}
                          onClick={() => setFileToDelete(file)}
                          disabled={deleting}
                        >
                          <IconTrash size={14} />
                        </ActionIcon>
                      </Tooltip>
                    )}
                  </Group>
                </Paper>
              );
            })}
          </Stack>
        ))}

      {/* ── Выбор новых файлов ────────────────────────────────── */}
      {canManageFiles && (
        <Stack gap="sm">
          {hint ? (
            <Text size="xs" c="dimmed">
              {hint}
            </Text>
          ) : (
            <Text size="xs" c="dimmed">
              {remaining === 0
                ? `Достигнут лимит: ${maxFiles} ${limitNoun}`
                : `Можно прикрепить ещё ${Math.max(0, remaining - picked.length)} из ${maxFiles}`}
            </Text>
          )}
          <FilesDropZone
            files={picked}
            onFilesChange={onPickedChange}
            maxFiles={remaining}
            onUpload={onUpload}
            uploading={uploading}
            uploadProgress={uploadProgress}
            uploadRemainingSeconds={uploadRemainingSeconds}
          />
        </Stack>
      )}

      {!canManageFiles && files.length > 0 && readOnlyNote && (
        <Text size="xs" c="dimmed" mt="sm">
          {readOnlyNote}
        </Text>
      )}

      {!canManageFiles && files.length === 0 && !isLoading && totalCount === 0 && (
        <Text size="xs" c="dimmed" mt="sm">
          {emptyText}.
        </Text>
      )}

      <ConfirmModal
        opened={!!fileToDelete}
        onClose={() => setFileToDelete(null)}
        onConfirm={handleDelete}
        title={deleteTitle}
        message={`Удалить ${deleteNoun} «${fileToDelete?.name ?? ''}»?`}
        loading={deleting}
      />
    </Modal>
  );
}
