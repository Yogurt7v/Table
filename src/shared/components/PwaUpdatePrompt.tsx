import { Alert, Button, Group, Stack, Text } from '@mantine/core';
import { useRegisterSW } from 'virtual:pwa-register/react';

/** Показывает промпт обновления PWA и сообщение о готовности к офлайн-работе. */
export function PwaUpdatePrompt() {
  const {
    needRefresh: [needRefresh],
    offlineReady: [offlineReady],
    updateServiceWorker,
  } = useRegisterSW({ immediate: import.meta.env.PROD });

  // Обновление откладывается вручную: тихая перезагрузка потеряла бы данные в формах.
  if (!needRefresh && !offlineReady) return null;

  const isUpdate = needRefresh;

  return (
    <Alert
      data-testid="pwa-update-prompt"
      title={isUpdate ? 'Доступна новая версия' : 'Готово к работе офлайн'}
      color="blue"
      radius="md"
      style={{
        position: 'fixed',
        bottom: 16,
        right: 16,
        zIndex: 1000,
        maxWidth: 360,
        '--alert-bg': 'var(--mantine-color-blue-1)',
      }}
    >
      <Stack gap="xs">
        <Text size="sm">
          {isUpdate
            ? 'Перезагрузите страницу, чтобы применить обновление.'
            : 'Приложение открывается без соединения.'}
        </Text>
        {isUpdate && (
          <Group justify="flex-end" gap="xs">
            <Button size="xs" onClick={() => void updateServiceWorker(true)}>
              Обновить
            </Button>
          </Group>
        )}
      </Stack>
    </Alert>
  );
}
