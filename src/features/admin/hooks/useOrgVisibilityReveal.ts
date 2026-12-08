import { useEffect, useRef } from 'react';

const REQUIRED_PRESSES = 5;
const MODIFIER_KEYS = new Set(['Control', 'Shift', 'Alt', 'Meta']);

/**
 * Распознаёт Ctrl+Shift+1, нажатый пять раз подряд, и вызывает `onReveal`.
 * Само состояние показа живёт в `OrgContext`: от него зависит, видны ли
 * скрытые организации во всех списках приложения.
 */
export function useOrgVisibilityReveal(enabled: boolean, onReveal: () => void) {
  const pressCount = useRef(0);
  const handleReveal = useRef(onReveal);

  useEffect(() => {
    handleReveal.current = onReveal;
  }, [onReveal]);

  useEffect(() => {
    pressCount.current = 0;
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;

    const onKeyDown = (event: KeyboardEvent) => {
      // Нажатия самих модификаторов приходят отдельными событиями и не должны
      // обнулять счётчик — иначе комбинация никогда не соберётся в браузере.
      if (MODIFIER_KEYS.has(event.key)) return;

      const isSecret =
        event.ctrlKey &&
        event.shiftKey &&
        !event.altKey &&
        !event.metaKey &&
        !event.repeat &&
        (event.code === 'Digit1' || event.key === '1' || event.key === '!');

      if (!isSecret) {
        pressCount.current = 0;
        return;
      }

      event.preventDefault();
      pressCount.current += 1;
      if (pressCount.current >= REQUIRED_PRESSES) {
        pressCount.current = 0;
        handleReveal.current();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enabled]);
}
