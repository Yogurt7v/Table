/** Находит видимый элемент подсветки: mobile и desktop рендерят один id, нужен видимый. */
export function findVisibleHighlightEl(id: string): Element | null {
  const sel = `[data-highlight-id="${CSS.escape(id)}"]`;
  for (const el of document.querySelectorAll(sel)) {
    if (el.getClientRects().length > 0) return el;
  }
  return null;
}

/** Добавляет CSS-класс вспышки строке и убирает его через 2.6 c. */
export function flashHighlightRow(id: string): void {
  const el = findVisibleHighlightEl(id);
  if (!el || el.classList.contains('row-flash')) return;
  el.classList.add('row-flash');
  window.setTimeout(() => {
    el.classList.remove('row-flash');
  }, 2600);
}
