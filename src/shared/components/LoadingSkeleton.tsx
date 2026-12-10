import { Skeleton, Stack } from '@mantine/core';

export type LoadingSkeletonVariant = 'page' | 'table' | 'lines' | 'cards' | 'inline';

interface LoadingSkeletonProps {
  /** Форма заглушки под загружаемый контент. */
  variant?: LoadingSkeletonVariant;
  /** Число строк для вариантов lines и cards. */
  lines?: number;
  /** Совместимость с бывшим Loader: xs -> inline, lg -> table, иначе lines. */
  size?: string;
}

/**
 * Скелетон вместо спиннера: повторяет форму контента, который ещё не загрузился.
 * Возвращает набор полос Mantine Skeleton, собранных в Stack.
 */
export function LoadingSkeleton({ variant, lines = 3, size }: LoadingSkeletonProps) {
  const resolvedVariant: LoadingSkeletonVariant =
    variant ?? (size === 'lg' ? 'table' : size === 'xs' ? 'inline' : 'lines');
  // Главный return: форма заглушки выбирается по контексту — страница, таблица,
  // текст, карточки или одна короткая строка для тесных мест.
  if (resolvedVariant === 'inline') {
    return <Skeleton height={16} width="60%" radius="sm" />;
  }

  if (resolvedVariant === 'lines' || resolvedVariant === 'cards') {
    const height = resolvedVariant === 'cards' ? 44 : 16;
    return (
      <Stack gap="xs">
        {Array.from({ length: lines }, (_, index) => (
          <Skeleton key={index} height={height} radius="sm" />
        ))}
      </Stack>
    );
  }

  if (resolvedVariant === 'table') {
    return (
      <Stack gap="xs">
        <Skeleton height={32} radius="sm" />
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} height={44} radius="sm" />
        ))}
      </Stack>
    );
  }

  return (
    <Stack gap="sm" py="xs">
      <Skeleton height={32} radius="sm" />
      <Skeleton height={140} radius="md" />
      <Skeleton height={140} radius="md" />
    </Stack>
  );
}
