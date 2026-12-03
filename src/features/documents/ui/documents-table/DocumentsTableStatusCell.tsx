import { Tooltip } from '@mantine/core';
import {
  DocumentStatusIcon,
  type DocumentStatusKind,
} from '@/shared/components/DocumentStatusIcon';

/** Пропсы ячейки статуса документа. */
export interface DocumentsTableStatusCellProps {
  value: boolean;
  label: string;
  kind: DocumentStatusKind;
}

/**
 * Ячейка статуса «предоставлен / подтверждён».
 * Рендерит иконку статуса с тултипом, описывающим состояние.
 */
export function DocumentsTableStatusCell({ value, label, kind }: DocumentsTableStatusCellProps) {
  return value ? (
    <Tooltip label={label}>
      <DocumentStatusIcon
        kind={kind}
        value={value}
        size={24}
        color="var(--mantine-color-green-6)"
        aria-label={label}
      />
    </Tooltip>
  ) : (
    <Tooltip label={`Не ${label.toLowerCase()}`}>
      <DocumentStatusIcon
        kind={kind}
        value={value}
        size={24}
        color="var(--mantine-color-red-5)"
        aria-label={`Не ${label.toLowerCase()}`}
      />
    </Tooltip>
  );
}
