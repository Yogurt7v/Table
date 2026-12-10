import { ActionIcon, Anchor, Stack, Text, Tooltip } from '@mantine/core';
import { IconPaperclip } from '@tabler/icons-react';
import { getInvoiceFileUrl } from '@/api/collections';
import { shortenFileName } from '@/shared/utils/shorten-file-name';
import type { GroupedInvoiceTableColumnRenderersParams, InvoiceColumnRenderer } from './types';

/** Рендерер колонки файлов: список вложений и кнопка прикрепления в черновике. */
export function createFilesColumnRenderer(
  params: Pick<
    GroupedInvoiceTableColumnRenderersParams,
    'filesByInvoice' | 'draftForm' | 'onOpenDraftFiles'
  >,
): InvoiceColumnRenderer {
  const { filesByInvoice, draftForm, onOpenDraftFiles } = params;
  const pickedCount = draftForm?.files.length ?? 0;

  // Рендерер колонки «Файлы»: вложения + кнопка открытия диалога в черновике
  return {
    width: 40,
    header: 'Файлы',
    renderCell: (invoice) => {
      const invoiceFiles = filesByInvoice?.[invoice.id];
      if (invoiceFiles?.length) {
        return (
          <Stack gap={2}>
            {invoiceFiles.map((f) => (
              <Anchor
                key={f.id}
                href={getInvoiceFileUrl(f)}
                target="_blank"
                rel="noopener noreferrer"
                size="xs"
              >
                {shortenFileName(f.name)}
              </Anchor>
            ))}
          </Stack>
        );
      }
      return (
        <Text size="xs" c="dimmed">
          —
        </Text>
      );
    },
    renderDraft: () => (
      <Tooltip label={pickedCount > 0 ? `Файлов в черновике: ${pickedCount}` : 'Прикрепить файл'}>
        <ActionIcon
          variant={pickedCount > 0 ? 'light' : 'subtle'}
          color={pickedCount > 0 ? 'blue' : 'gray'}
          size="sm"
          aria-label="Прикрепить файл"
          onClick={() => onOpenDraftFiles?.()}
        >
          <IconPaperclip size={16} />
        </ActionIcon>
      </Tooltip>
    ),
  };
}
