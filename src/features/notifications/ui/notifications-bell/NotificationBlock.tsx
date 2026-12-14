import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { Badge, Box, Group, Paper, Text, UnstyledButton } from '@mantine/core';
import {
  IconBookmark,
  IconCheck,
  IconCoin,
  IconFileText,
  IconPencil,
  IconPlus,
  IconRotateClockwise,
  IconTrash,
} from '@tabler/icons-react';
import type { INotification } from '@/shared/types';
import {
  DocumentStatusIcon,
  type DocumentStatusKind,
} from '@/shared/components/DocumentStatusIcon';
import { formatDate } from './notifications-bell-utils';
import { formatAmountRub } from '@/shared/utils/format-currency';

/** Сумма в тексте события: целое или с копейками, разряды пробелом/NBSP, ₽ на конце. */
const AMOUNT_IN_TEXT_RE = /\d[\d\u00A0\s]*(?:[.,]\d{1,2})?\s*₽/g;
const PAID_PHRASE_RE = /счёт\s+оплачен/iu;
const DOCUMENT_STATUS_RE = /(Предоставлен|Подтверждён):\s*(да|нет)/giu;

interface EventStatus {
  label: string;
  color: string;
  icon: ReactNode;
}

interface TextParts {
  main: string;
  suffix: string;
  suffixOnNewLine: boolean;
}

/**
 * Определяет статус события по флагу оплаты и типу уведомления.
 * Приоритет: оплачен → удалён → восстановлен → отметка → частично оплачен → документ → изменён → создан.
 * Частичная оплата приходит с paid=false и своим текстом события, поэтому не должна
 * попадать в приоритетную ветку «Оплачен» (она срабатывает только по paid/фразе «счёт оплачен»).
 */
function getEventStatus(notification: INotification): EventStatus {
  // Оплачен важнее типа: «Счёт оплачен» приходит с type=invoice_updated,
  // а созданный уже оплаченный счёт должен читаться как оплаченный.
  if (notification.paid || PAID_PHRASE_RE.test(notification.event || '')) {
    return { label: 'Оплачен', color: 'green', icon: <IconCheck size={12} /> };
  }
  switch (notification.type) {
    case 'invoice_deleted':
      return { label: 'Удалён', color: 'red', icon: <IconTrash size={12} /> };
    case 'invoice_restored':
      return { label: 'Восстановлен', color: 'teal', icon: <IconRotateClockwise size={12} /> };
    case 'payment_marked':
      return { label: 'Отметка', color: 'amber', icon: <IconBookmark size={12} /> };
    case 'invoice_partially_paid':
      return { label: 'Частично оплачен', color: 'orange', icon: <IconCoin size={12} /> };
    case 'document_created':
    case 'document_assigned':
    case 'document_status':
    case 'document_file_added':
    case 'document_moved':
    case 'document_archived':
    case 'document_restored':
    case 'document_payment_cancelled':
    case 'document_comment_added':
    case 'document_comment_deleted':
      return { label: 'Документ', color: 'grape', icon: <IconFileText size={12} /> };
    case 'invoice_updated':
      return { label: 'Изменён', color: 'blue', icon: <IconPencil size={12} /> };
    default:
      return { label: 'Создан', color: 'blue', icon: <IconPlus size={12} /> };
  }
}

/**
 * Вырезает сумму из текста события, чтобы показать её отдельной строкой в едином формате.
 * Возвращает хвост после суммы и признак того, что он начинался с новой строки.
 */
function splitAmountFromText(text: string): TextParts {
  const matches = Array.from(text.matchAll(AMOUNT_IN_TEXT_RE));
  const last = matches[matches.length - 1];
  if (!last || last.index == null) {
    return { main: text, suffix: '', suffixOnNewLine: false };
  }
  const start = last.index;
  const end = start + last[0].length;
  const tail = text.slice(end);
  return {
    main: text.slice(0, start).replace(/[\s,]+$/, ''),
    suffix: tail.trim(),
    suffixOnNewLine: /^\s*\n/.test(tail),
  };
}

/**
 * Добавляет к хвосту события иконки статусов документа («Предоставлен: да» и т.п.).
 * Остальной текст (например, «(автоматически)») оставляет без изменений.
 */
function renderSuffixWithStatusIcons(suffix: string): ReactNode {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  for (const match of suffix.matchAll(DOCUMENT_STATUS_RE)) {
    const index = match.index;
    if (index == null) continue;
    if (index > lastIndex) nodes.push(suffix.slice(lastIndex, index).trimEnd());
    const kind: DocumentStatusKind =
      match[1]!.toLowerCase() === 'предоставлен' ? 'provided' : 'confirmed';
    const value = match[2]!.toLowerCase() === 'да';
    nodes.push(
      <Text span key={index} c={value ? (kind === 'confirmed' ? 'green' : 'blue') : 'red'}>
        <DocumentStatusIcon kind={kind} value={value} size={12} style={{ verticalAlign: '-2px' }} />{' '}
        {match[0]}
      </Text>,
    );
    lastIndex = index + match[0].length;
  }
  if (lastIndex < suffix.length) nodes.push(suffix.slice(lastIndex));
  return nodes.length > 0 ? <>{nodes}</> : suffix;
}

/**
 * Рендерит текст уведомления: основной текст и сумму отдельной жирной строкой
 * с приглушённым хвостом («(автоматически)», «Удалил(а): …»).
 */
function renderNotificationText(text: string, amount: number | undefined): ReactNode {
  if (!text) return text;

  // Ноль означает «суммы нет» (бэкенд пишет 0 для документов без суммы).
  const hasAmount = typeof amount === 'number' && Number.isFinite(amount) && amount !== 0;
  if (!hasAmount) return text;

  const { main, suffix, suffixOnNewLine } = splitAmountFromText(text);
  return (
    <>
      {main}
      <Text span display="block" mt={2} style={{ fontVariantNumeric: 'tabular-nums' }}>
        <Text span fw={700}>
          {formatAmountRub(amount)}
        </Text>
        {suffix && (
          <Text
            span
            size="xs"
            c="dimmed"
            display={suffixOnNewLine ? 'block' : undefined}
            data-testid="notification-amount-suffix"
          >
            {renderSuffixWithStatusIcons(suffix)}
          </Text>
        )}
      </Text>
    </>
  );
}

interface NotificationBlockProps {
  notification: INotification;
  onNavigate: (n: INotification) => void;
  onMarkRead: (id: string) => void;
}

/**
 * Карточка одного уведомления: клик или Enter/Space отмечает прочитанным и ведёт
 * к счёту/документу, кнопка «Подробнее» раскрывает полное сообщение.
 */
export function NotificationBlock({
  notification,
  onNavigate,
  onMarkRead,
}: NotificationBlockProps) {
  const [expanded, setExpanded] = useState(false);
  const isRead = notification.read;
  const hasExtra = Boolean(notification.message && notification.message !== notification.event);
  const status = getEventStatus(notification);
  const canNavigate = Boolean(notification.invoice_id || notification.document_id);

  const handleClick = () => {
    if (!isRead) onMarkRead(notification.id);
    if (canNavigate) onNavigate(notification);
  };

  // Реагируем только на саму карточку, чтобы не перехватывать Enter у «Подробнее».
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleClick();
    }
  };
  // Рендер: шапка (статус, автор, непрочитанность, дата, раскрытие), событие с суммой,
  // раскрытое сообщение и подпись объекта внизу.
  return (
    <Paper
      withBorder
      radius="sm"
      p="xs"
      w="100%"
      bg={isRead ? 'gray.0' : 'blue.0'}
      data-testid="notification-card"
      role="button"
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      style={{
        borderColor: isRead ? 'var(--mantine-color-gray-3)' : 'var(--mantine-color-blue-3)',
        borderLeft: isRead ? undefined : '3px solid var(--mantine-color-blue-5)',
        cursor: canNavigate ? 'pointer' : 'default',
      }}
    >
      {/* Шапка: статус, автор, индикатор непрочитанного, дата и раскрытие деталей */}
      <Group justify="space-between" mb={4} wrap="nowrap">
        <Group gap={6} wrap="nowrap" style={{ minWidth: 0 }}>
          <Badge
            size="xs"
            variant="light"
            color={status.color}
            leftSection={status.icon}
            style={{ flexShrink: 0 }}
          >
            {status.label}
          </Badge>
          {!isRead && (
            <Box
              w={7}
              h={7}
              bg="blue"
              role="img"
              aria-label="Непрочитано"
              data-testid="notification-unread-dot"
              style={{ borderRadius: '50%', flexShrink: 0 }}
            />
          )}
          <Text size="sm" fw={isRead ? 500 : 700} truncate>
            {notification.actor_name}
          </Text>
        </Group>
        <Group gap={6} wrap="nowrap" style={{ flexShrink: 0 }}>
          <Text size="xs" c="dimmed">
            {formatDate(notification.created)}
          </Text>
          {hasExtra && (
            <UnstyledButton
              size="xs"
              c="dimmed"
              onClick={(e) => {
                e.stopPropagation();
                setExpanded((x) => !x);
              }}
            >
              {expanded ? 'Свернуть' : 'Подробнее'}
            </UnstyledButton>
          )}
        </Group>
      </Group>

      {/* Событие: текст и сумма отдельной строкой в формате ₽ */}
      <Text size="sm">{renderNotificationText(notification.event, notification.amount)}</Text>

      {/* Раскрытое сообщение: полный текст события с той же суммой */}
      {expanded && hasExtra && (
        <Text size="sm" c="dimmed" mt={4} style={{ whiteSpace: 'pre-wrap' }}>
          {renderNotificationText(notification.message, notification.amount)}
        </Text>
      )}

      {/* Подпись объекта: имя объекта мелким шрифтом внизу карточки */}
      {notification.object_name && (
        <Text size="xs" c="dimmed" mt={4} truncate data-testid="notification-object-name">
          {notification.object_name}
        </Text>
      )}
    </Paper>
  );
}
