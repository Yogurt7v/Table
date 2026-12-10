import { useState } from 'react';
import { Alert, Button, Group, Stack, Text } from '@mantine/core';
import { useRegisterSW } from 'virtual:pwa-register/react';

/** Показывает промпт обновления PWA и сообщение о готовности к офлайн-работе. */
export function PwaUpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({ immediate: import.meta.env.PROD });

  const [dismissed, setDismissed] = useState(false);

  // Обновление откладывается вручную: тихая перезагрузка потеряла бы данные в формах.
  if (dismissed || (!needRefresh && !offlineReady)) return null;

  const isUpdate = needRefresh;

  return (
    <Alert
      data-testid="pwa-update-prompt"
      title={isUpdate ? 'Доступна новая версия' : 'Готово к работе офлайн'}
      color="blue"
      radius="md"
      style={{ position: 'fixed', bottom: 16, right: 16, zIndex: 1000, maxWidth: 360 }}
    >
      <Stack gap="xs">
        <Text size="sm">
          {isUpdate
            ? 'Перезагрузите страницу, чтобы применить обновление.'
            : 'Приложение открывается без соединения.'}
        </Text>
        <Group justify="flex-end" gap="xs">
          {isUpdate && (
            <Button size="xs" onClick={() => void updateServiceWorker(true)}>
              Обновить
            </Button>
          )}
          <Button
            size="xs"
            variant="subtle"
            onClick={() => {
              setNeedRefresh(false);
              setOfflineReady(false);
              setDismissed(true);
            }}
          >
            Позже
          </Button>
        </Group>
      </Stack>
    </Alert>
  );
}
