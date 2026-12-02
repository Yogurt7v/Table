import { useEffect, useState } from 'react';
import { Accordion, Alert, List, Modal, Text } from '@mantine/core';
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
    setLoading(true);
    setError(null);

    loadChangelog()
      .then((data) => {
        if (active) setReleases(data);
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : 'Не удалось загрузить изменения');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [opened]);

  // Главный return: окно с ошибкой загрузки, аккордеоном дат и списком изменений.
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Что нового"
      size="lg"
      centered
      styles={{ body: { maxHeight: '70vh', overflowY: 'auto' } }}
    >
      {/* Ошибка чтения файла: показываем вместо списка, чтобы окно не выглядело пустым */}
      {error && (
        <Alert color="red" title="Не удалось открыть список изменений">
          {error}
        </Alert>
      )}

      {/* Аккордеон версий: даты от нового к старому, несколько секций можно открыть сразу */}
      {!error && (
        <Accordion multiple chevronPosition="left">
          {releases.map((release) => (
            <Accordion.Item key={release.date} value={release.date}>
              <Accordion.Control>{release.date}</Accordion.Control>
              <Accordion.Panel>
                <List size="sm" spacing="xs">
                  {release.changes.map((change, index) => (
                    <List.Item key={`${release.date}-${index}`}>
                      <Text size="sm">{change.description}</Text>
                      <Text size="xs" c="dimmed">
                        {change.roles.join(', ')}
                      </Text>
                    </List.Item>
                  ))}
                </List>
              </Accordion.Panel>
            </Accordion.Item>
          ))}
        </Accordion>
      )}

      {/* Индикатор чтения: данные подгружаются только при открытии окна */}
      {loading && !error && (
        <Text size="sm" c="dimmed">
          Загружаем изменения…
        </Text>
      )}
    </Modal>
  );
}
