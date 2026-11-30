import { useCallback, useEffect, useRef, useState } from 'react';
import { findVisibleHighlightEl, flashHighlightRow } from '@/shared/utils/highlight-row';

/** Управляет подсветкой и автопрокруткой к документу, открытому из навигации. */
export function useDocsPageHighlight() {
  const [highlightDocumentId, setHighlightDocumentId] = useState<string | null>(null);
  const [highlightRequestId, setHighlightRequestId] = useState(0);
  const pollIntervalRef = useRef<number | null>(null);

  const stopHighlightPolling = useCallback(() => {
    if (pollIntervalRef.current != null) {
      window.clearTimeout(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
  }, []);

  const requestHighlight = useCallback(
    (documentId: string) => {
      stopHighlightPolling();
      setHighlightDocumentId(documentId);
      setHighlightRequestId((value) => value + 1);
    },
    [stopHighlightPolling],
  );

  const resetHighlight = useCallback(() => {
    stopHighlightPolling();
    setHighlightDocumentId(null);
  }, [stopHighlightPolling]);

  useEffect(() => () => stopHighlightPolling(), [stopHighlightPolling]);

  useEffect(() => {
    if (!highlightDocumentId) return;
    stopHighlightPolling();

    const startPolling = () => {
      const startedAt = Date.now();
      pollIntervalRef.current = window.setInterval(() => {
        const el = findVisibleHighlightEl(highlightDocumentId);
        if (el) {
          stopHighlightPolling();
          flashHighlightRow(highlightDocumentId);
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setHighlightDocumentId(null);
          return;
        }
        if (Date.now() - startedAt > 5000) {
          stopHighlightPolling();
          setHighlightDocumentId(null);
        }
      }, 100);
    };

    pollIntervalRef.current = window.setTimeout(startPolling, 300);
  }, [highlightDocumentId, highlightRequestId, stopHighlightPolling]);

  return {
    highlightDocumentId,
    highlightRequestId,
    requestHighlight,
    resetHighlight,
  };
}
