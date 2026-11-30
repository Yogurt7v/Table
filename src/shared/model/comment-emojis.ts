/** Иконки-эмодзи для комментариев (письма, счета).
 *
 * Перечень вынесен сюда, чтобы переиспользовать в разных блоках комментариев:
 * добавьте/удалите элементы массива — пикеры подхватят их автоматически.
 * `emoji` — сам символ, `label` — подпись для aria/tooltip.
 */
export interface CommentEmoji {
  emoji: string;
  label: string;
}

/** Размер эмодзи в кнопках пикера и в поле ввода комментария. */
export const COMMENT_EMOJI_FONT_SIZE = '1.5rem';

/** Размер эмодзи в ячейках таблиц (письма, счета) — как в почте. */
export const COMMENT_EMOJI_FONT_SIZE_TABLE = '1.25rem';

export const COMMENT_EMOJIS: CommentEmoji[] = [
  { emoji: '📌', label: 'Важно' },
  { emoji: '❗', label: 'Внимание' },
  { emoji: '❓', label: 'Вопрос' },
  { emoji: '✅', label: 'Сделано' },
  { emoji: '🚫', label: 'Неважно' },
  { emoji: 'ℹ️', label: 'Инфо' },
  // { emoji: '🔴', label: 'Срочно' },
];
