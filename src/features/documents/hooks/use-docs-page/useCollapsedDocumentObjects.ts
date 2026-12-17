import { useCallback, useState, type Dispatch, type SetStateAction } from 'react';
import { readLocalStorage, writeLocalStorage } from '@/shared/utils/local-storage';

const STORAGE_KEY_PREFIX = 'collapsed-document-objects:';

/** Читает свёрнутые группы организации; битые данные превращаются в пустой набор. */
function readStorage(orgId: string): Set<string> {
  const stored = readLocalStorage<unknown[]>(`${STORAGE_KEY_PREFIX}${orgId}`);
  return Array.isArray(stored) ? new Set(stored.map(String)) : new Set();
}

/** Сохраняет свёрнутые группы организации, не ломая страницу при недоступном хранилище. */
function writeStorage(orgId: string, ids: Set<string>) {
  writeLocalStorage(`${STORAGE_KEY_PREFIX}${orgId}`, [...ids]);
}

/**
 * Хранит свёрнутые группы документов отдельно для каждой организации.
 * Возвращает набор id и сеттер с поддержкой функциональных обновлений.
 */
export function useCollapsedDocumentObjects(orgId: string) {
  const [collapsedIds, setCollapsedIdsState] = useState<Set<string>>(() => readStorage(orgId));

  // orgId меняется при переключении организации без размонтирования страницы.
  // Подменяем состояние до коммита, чтобы не показать чужие группы ни на один кадр.
  const [prevOrgId, setPrevOrgId] = useState(orgId);
  if (prevOrgId !== orgId) {
    setPrevOrgId(orgId);
    setCollapsedIdsState(readStorage(orgId));
  }

  // Все обновления — в том числе из подсветки документа — проходят через запись в хранилище.
  const setCollapsedIds: Dispatch<SetStateAction<Set<string>>> = useCallback(
    (update) => {
      setCollapsedIdsState((current) => {
        const next = typeof update === 'function' ? update(current) : update;
        writeStorage(orgId, next);
        return next;
      });
    },
    [orgId],
  );

  return [collapsedIds, setCollapsedIds] as const;
}
