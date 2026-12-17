import type { KeyboardEvent } from 'react';

/**
 * Универсальный слушатель Escape для поисковых полей: по нажатию Esc вызывает
 * переданную очистку. Срабатывает только в том поле, где нажата клавиша.
 */
export function clearOnEscape(event: KeyboardEvent<HTMLElement>, clear: () => void): void {
  if (event.key !== 'Escape') return;
  event.preventDefault();
  clear();
}
