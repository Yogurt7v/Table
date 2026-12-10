import { useEffect, useState } from 'react';
import { LoadingSkeleton } from '@/shared/components/LoadingSkeleton';
import { Accordion, Alert, Center, Group, Modal, Stack, Text, ThemeIcon } from '@mantine/core';
import { loadChangelog } from '@/features/admin/model/changelog';
import type { ChangelogRelease } from '@/features/admin/model/changelog';

interface ChangelogModalProps {
  opened: boolean;
  onClose: () => void;
}

/** Окно «Что нового»: по запросу читает changelog.txt и показывает версии аккордеоном. */
export function ChangelogModal({ opened, onClose }: ChangelogModalProps) {
  const [releases, setReleases] = useState<ChangelogRelease[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!opened) return;

    // Флаг не даёт записать результат запроса в уже закрытое окно.
    let active = true;
    void (async () => {
      await Promise.resolve();
      if (!active) return;
      setLoading(true);
      setError(null);

      try {
        const data = await loadChangelog();
        if (active) {
          setReleases(data);
        }
      } catch (reason: unknown) {
        if (active) {
          setError(reason instanceof Error ? reason.message : 'Не удалось загрузить изменения');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [opened]);

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <Text fw={600} size="lg">
          Что нового
        </Text>
      }
      size="lg"
      centered
      radius="md"
      styles={{
        body: { maxHeight: '70vh', overflowY: 'auto', paddingTop: 0 },
        header: { paddingBottom: 12, marginBottom: 0 },
      }}
    >
      {/* Ошибка чтения файла: показываем вместо списка, чтобы окно не выглядело пустым */}
      {error && (
        <Alert color="red" variant="light" radius="md" title="Не удалось открыть список изменений">
          {error}
        </Alert>
      )}

      {/* Индикатор загрузки — плавное появление вместо «пустого» модального окна */}
      {!error && loading && (
        <Center py="xl">
          <LoadingSkeleton size="sm" />
        </Center>
      )}

      {/* Аккордеон версий: даты от нового к старому, несколько секций можно открыть сразу */}
      {!error && !loading && (
        <Accordion multiple chevronPosition="right" variant="filled" radius="md">
          {releases.map((release) => (
            <Accordion.Item key={release.date} value={release.date}>
              <Accordion.Control>
                <Text fw={500}>{release.date}</Text>
              </Accordion.Control>
              <Accordion.Panel>
                <Stack gap="sm">
                  {release.changes.map((change, index) => (
                    <div key={`${release.date}-${index}`}>
                      <Group gap="xs" wrap="nowrap" align="flex-start">
                        <ThemeIcon
                          size={6}
                          radius="xl"
                          color="gray"
                          variant="filled"
                          mt={7}
                          style={{ flexShrink: 0 }}
                        />
                        <Stack gap={2}>
                          <Text size="sm">{change.description}</Text>
                          {change.roles.length > 0 && (
                            <Text size="xs" c="dimmed">
                              {change.roles.join(' · ')}
                            </Text>
                          )}
                        </Stack>
                      </Group>
                    </div>
                  ))}
                </Stack>
              </Accordion.Panel>
            </Accordion.Item>
          ))}
        </Accordion>
      )}
    </Modal>
  );
}
