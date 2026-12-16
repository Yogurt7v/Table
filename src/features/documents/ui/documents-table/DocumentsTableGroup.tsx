import {
  ActionIcon,
  Box,
  Group,
  Pagination,
  Paper,
  ScrollArea,
  Stack,
  Table,
  Text,
  Title,
  Tooltip,
  useMantineTheme,
} from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { IconChevronDown, IconChevronRight, IconPrinter } from '@tabler/icons-react';
import {
  getDocumentColumnWidth,
  type DocumentColumnDefinition,
} from '@/features/documents/model/document-columns';
import { DocumentMobileCards } from '@/features/documents/ui/document-mobile-cards/DocumentMobileCards';
import { DocumentsTableResizableHeader } from './DocumentsTableResizableHeader';
import { DocumentsTableRow } from './DocumentsTableRow';
import type {
  DocumentGroup,
  DocumentsTableData,
  DocumentsTableHandlers,
} from './documents-table-types';

/** Пропсы группы документов одного объекта учёта. */
export interface DocumentsTableGroupProps {
  group: DocumentGroup;
  columns: DocumentColumnDefinition[];
  data: DocumentsTableData;
  handlers: DocumentsTableHandlers;
  pageSize: number;
  collapsed: boolean;
}

/**
 * Группа документов одного объекта учёта.
 * Рендерит сворачиваемый заголовок, таблицу на десктопе, карточки на мобильных
 * и пагинацию группы.
 */
export function DocumentsTableGroup({
  group,
  columns,
  data,
  handlers,
  pageSize,
  collapsed,
}: DocumentsTableGroupProps) {
  const theme = useMantineTheme();
  const isMobile = useMediaQuery(`(max-width: ${theme.breakpoints.sm})`) ?? false;
  const totalPages = Math.max(1, Math.ceil(group.total / pageSize));
  const totalWidth = columns.reduce(
    (sum, column) => sum + getDocumentColumnWidth(column, data.sizing),
    0,
  );

  return (
    <Paper
      withBorder
      p="sm"
      style={{
        boxShadow: 'var(--mantine-shadow-sm)',
        borderLeft: '3px solid var(--org-color, #228be6)',
      }}
    >
      {/* Заголовок группы: имя объекта, действия и число неподтверждённых документов */}
      <Group justify="space-between" mb="xs" wrap="nowrap">
        <Group
          gap="xs"
          wrap="nowrap"
          onClick={() => handlers.onToggleCollapse(group.objectId)}
          style={{ cursor: 'pointer', flex: 1, minWidth: 0 }}
        >
          {collapsed ? <IconChevronRight size={16} /> : <IconChevronDown size={16} />}
          <Title order={5}>{group.objectName}</Title>
        </Group>
        <Group gap="xs" wrap="nowrap">
          {handlers.onPrint && !isMobile && (
            <Tooltip label="Печать">
              <ActionIcon
                size="sm"
                variant="subtle"
                color="gray"
                aria-label={`Печать «${group.objectName}»`}
                onClick={(event) => {
                  event.stopPropagation();
                  handlers.onPrint?.(group.objectId);
                }}
              >
                <IconPrinter size={16} />
              </ActionIcon>
            </Tooltip>
          )}
          {group.unconfirmed > 0 && (
            <Text size="sm" c="dimmed">
              {group.unconfirmed}
            </Text>
          )}
        </Group>
      </Group>

      {!collapsed && (
        <>
          {/* Табличное (десктоп) или карточки (мобильные): монтируем только активную ветку */}
          {isMobile ? (
            <Stack gap="sm">
              <DocumentMobileCards
                documents={group.documents}
                visibleColumns={data.visibleColumns}
                filesByDocument={data.filesByDocument}
                commentsByDocument={data.commentsByDocument}
                onOpenDocument={handlers.onOpenDocument}
                highlightDocumentId={data.highlightDocumentId}
              />
            </Stack>
          ) : (
            <Box>
              <ScrollArea type="auto" offsetScrollbars>
                <Table
                  highlightOnHover
                  withTableBorder
                  withColumnBorders
                  style={{ minWidth: totalWidth, tableLayout: 'fixed' }}
                >
                  <Table.Thead>
                    <Table.Tr>
                      {columns.map((column) => (
                        <DocumentsTableResizableHeader
                          key={column.id}
                          column={column}
                          width={getDocumentColumnWidth(column, data.sizing)}
                          onWidthChange={handlers.onWidthChange}
                          onWidthCommit={handlers.onWidthCommit}
                        />
                      ))}
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {group.documents.length === 0 ? (
                      <Table.Tr>
                        <Table.Td colSpan={columns.length} ta="center" c="dimmed">
                          Документов нет
                        </Table.Td>
                      </Table.Tr>
                    ) : (
                      group.documents.map((document) => (
                        <DocumentsTableRow
                          key={document.id}
                          document={document}
                          columns={columns}
                          files={data.filesByDocument[document.id] ?? []}
                          comments={data.commentsByDocument[document.id] ?? []}
                          highlight={
                            Boolean(data.highlightDocumentId) &&
                            document.id === data.highlightDocumentId
                          }
                          onOpen={(tab) => handlers.onOpenDocument(document, tab)}
                        />
                      ))
                    )}
                  </Table.Tbody>
                </Table>
              </ScrollArea>
            </Box>
          )}

          {/* Пагинация группы: только если страниц больше одной */}
          {group.total > pageSize && (
            <Group justify="center" mt="sm">
              <Pagination
                size="sm"
                total={totalPages}
                value={group.page}
                onChange={(page) => handlers.onPageChange(group.objectId, page)}
              />
            </Group>
          )}
        </>
      )}
    </Paper>
  );
}
