import { IconChecks, IconFileCheck, IconX, type IconProps } from '@tabler/icons-react';

/** Статус документа, для которого подбирается иконка. */
export type DocumentStatusKind = 'provided' | 'confirmed';

interface DocumentStatusIconProps extends IconProps {
  kind: DocumentStatusKind;
  value: boolean;
}

/**
 * Иконка статуса документа: файл предоставлен, подтверждён или не выполнено.
 * Одна карта используется в уведомлениях, таблице, мобильных карточках и карточке документа.
 */
export function DocumentStatusIcon({ kind, value, ...props }: DocumentStatusIconProps) {
  if (!value) return <IconX {...props} />;
  return kind === 'provided' ? <IconFileCheck {...props} /> : <IconChecks {...props} />;
}
