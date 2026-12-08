import { fireEvent, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useOrgVisibilityReveal } from './useOrgVisibilityReveal';

/** Одно нажатие секретной комбинации: физическая клавиша 1 + Ctrl + Shift. */
function pressSecret(repeat = false) {
  fireEvent.keyDown(window, {
    code: 'Digit1',
    key: '!',
    ctrlKey: true,
    shiftKey: true,
    repeat,
  });
}

/** Любое другое нажатие, которое должно сбрасывать счётчик комбинации. */
function pressOther(key = 'a') {
  fireEvent.keyDown(window, { code: `Key${key.toUpperCase()}`, key });
}

describe('useOrgVisibilityReveal', () => {
  it('вызывает onReveal после пяти нажатий Ctrl+Shift+1 подряд', () => {
    const onReveal = vi.fn();
    renderHook(() => useOrgVisibilityReveal(true, onReveal));

    pressSecret();
    pressSecret();
    pressSecret();
    pressSecret();
    expect(onReveal).not.toHaveBeenCalled();

    pressSecret();
    expect(onReveal).toHaveBeenCalledOnce();
  });

  it('сбрасывает счётчик при любом другом нажатии', () => {
    const onReveal = vi.fn();
    renderHook(() => useOrgVisibilityReveal(true, onReveal));

    pressSecret();
    pressSecret();
    pressSecret();
    pressSecret();
    pressOther();
    pressSecret();
    pressSecret();
    pressSecret();
    pressSecret();

    expect(onReveal).not.toHaveBeenCalled();
  });

  it('не сбрасывает счётчик на нажатиях самих модификаторов', () => {
    const onReveal = vi.fn();
    renderHook(() => useOrgVisibilityReveal(true, onReveal));

    fireEvent.keyDown(window, { code: 'ControlLeft', key: 'Control', ctrlKey: true });
    pressSecret();
    fireEvent.keyDown(window, { code: 'ShiftLeft', key: 'Shift', ctrlKey: true, shiftKey: true });
    pressSecret();
    fireEvent.keyDown(window, { code: 'ControlLeft', key: 'Control', ctrlKey: true });
    pressSecret();
    pressSecret();
    pressSecret();

    expect(onReveal).toHaveBeenCalledOnce();
  });

  it('игнорирует автоповтор клавиши', () => {
    const onReveal = vi.fn();
    renderHook(() => useOrgVisibilityReveal(true, onReveal));

    pressSecret();
    pressSecret(true);
    pressSecret(true);

    expect(onReveal).not.toHaveBeenCalled();
  });

  it('не реагирует на комбинацию, когда доступ запрещён', () => {
    const onReveal = vi.fn();
    renderHook(() => useOrgVisibilityReveal(false, onReveal));

    pressSecret();
    pressSecret();
    pressSecret();
    pressSecret();
    pressSecret();

    expect(onReveal).not.toHaveBeenCalled();
  });

  it('снимает слушатель при размонтировании', () => {
    const onReveal = vi.fn();
    const { unmount } = renderHook(() => useOrgVisibilityReveal(true, onReveal));

    pressSecret();
    pressSecret();
    unmount();
    pressSecret();

    expect(onReveal).not.toHaveBeenCalled();
  });

  it('сбрасывает счётчик при выключении доступа', () => {
    const onReveal = vi.fn();
    const { rerender } = renderHook(({ enabled }) => useOrgVisibilityReveal(enabled, onReveal), {
      initialProps: { enabled: true },
    });

    pressSecret();
    pressSecret();
    pressSecret();
    pressSecret();
    rerender({ enabled: false });
    rerender({ enabled: true });
    pressSecret();

    expect(onReveal).not.toHaveBeenCalled();
  });
});
