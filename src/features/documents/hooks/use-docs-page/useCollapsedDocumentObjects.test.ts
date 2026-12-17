import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useCollapsedDocumentObjects } from './useCollapsedDocumentObjects';

describe('useCollapsedDocumentObjects', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('восстанавливает свёрнутые группы после перезагрузки страницы', () => {
    const first = renderHook(() => useCollapsedDocumentObjects('org1'));

    act(() => {
      first.result.current[1]((prev) => new Set(prev).add('ao1'));
    });
    first.unmount();

    const second = renderHook(() => useCollapsedDocumentObjects('org1'));

    expect(second.result.current[0].has('ao1')).toBe(true);
  });

  it('при смене организации загружает её свёрнутые группы и не переносит чужие', () => {
    const seed = renderHook(() => useCollapsedDocumentObjects('org2'));
    act(() => {
      seed.result.current[1](new Set(['ao2']));
    });
    seed.unmount();

    const view = renderHook(({ orgId }) => useCollapsedDocumentObjects(orgId), {
      initialProps: { orgId: 'org1' },
    });
    act(() => {
      view.result.current[1](new Set(['ao1']));
    });

    view.rerender({ orgId: 'org2' });

    expect(view.result.current[0].has('ao2')).toBe(true);
    expect(view.result.current[0].has('ao1')).toBe(false);
  });
});
