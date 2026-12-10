import { useEffect, useState, type ReactNode } from 'react';
import { Button, Center, Stack, Text } from '@mantine/core';

interface OfflineGateProps {
  children: ReactNode;
}

/** Показывает заглушку вместо содержимого, когда нет соединения с сетью. */
export function OfflineGate({ children }: OfflineGateProps) {
  const [online, setOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (online) return <>{children}</>;

  return (
    <Center data-testid="offline-stub" h="100%">
      <Stack align="center" gap="sm">
        <Text fw={600} size="lg">
          Нет соединения с интернетом
        </Text>
        <Text c="dimmed" size="sm">
          Данные недоступны. Восстановите соединение, чтобы продолжить работу.
        </Text>
        <Button variant="light" onClick={() => setOnline(navigator.onLine)}>
          Повторить
        </Button>
      </Stack>
    </Center>
  );
}
