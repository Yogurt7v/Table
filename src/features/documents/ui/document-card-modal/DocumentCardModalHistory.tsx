import { Center, Group, Paper, ScrollArea, Stack, Text, ThemeIcon } from '@mantine/core';
import { LoadingSkeleton } from '@/shared/components/LoadingSkeleton';
import { IconHistory } from '@tabler/icons-react';
import dayjs from 'dayjs';
import type { IAccountingObject, IDocumentHistory, IUser } from '@/shared/types';
import { HISTORY_LABELS } from './document-card-modal-constants';
import { historyDetails } from './document-card-modal-utils';

/** Пропсы вкладки «История». */
export interface DocumentCardModalHistoryProps {
  history: IDocumentHistory[];
  loading: boolean;
  users: IUser[];
  objects: IAccountingObject[];
}

/**
 * Вкладка «История»: лента изменений документа с автором, временем
 * и деталями изменённых полей.
 */
export function DocumentCardModalHistory({
  history,
  loading,
  users,
  objects,
}: DocumentCardModalHistoryProps) {
  if (loading) {
    return <LoadingSkeleton size="sm" />;
  }

  if (history.length === 0) {
    return (
      <Center py="xl">
        <Stack align="center" gap="xs">
          <ThemeIcon size="xl" variant="light" color="gray" radius="xl">
            <IconHistory size={24} />
          </ThemeIcon>
          <Text c="dimmed" size="sm">
            История пуста
          </Text>
        </Stack>
      </Center>
    );
  }

  // Лента событий: каждая запись — заголовок события, автор, время и детали полей
  return (
    <ScrollArea.Autosize mah={520}>
      <Stack gap="xs">
        {history.map((record) => {
          const details = historyDetails(record.previous_data, record.type, users, objects);
          return (
            <Paper key={record.id} withBorder p="sm" radius="md">
              <Group justify="space-between" mb={4} align="flex-start" wrap="nowrap">
                <Stack gap={2} style={{ minWidth: 0 }}>
                  <Text size="sm" fw={500}>
                    {HISTORY_LABELS[record.type] || record.type || 'Изменение'}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {record.author_name || 'Система'}
                  </Text>
                </Stack>
                <Text size="xs" c="dimmed" style={{ whiteSpace: 'nowrap' }}>
                  {record.changed_at ? dayjs(record.changed_at).format('DD.MM.YYYY HH:mm') : ''}
                </Text>
              </Group>
              {details && (
                <Text size="xs" mt={6} style={{ whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>
                  {details}
                </Text>
              )}
            </Paper>
          );
        })}
      </Stack>
    </ScrollArea.Autosize>
  );
}
