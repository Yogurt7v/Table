import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useDebouncedValue } from '@mantine/hooks';

interface SearchContextValue {
  searchText: string;
  setSearchText: (text: string) => void;
  debouncedSearchText: string;
  searchAll: boolean;
  setSearchAll: (all: boolean) => void;
}

const SearchContext = createContext<SearchContextValue | null>(null);

const SEARCH_MIN_LENGTH = 3;
const SEARCH_DEBOUNCE_MS = 400;

export function SearchProvider({ children }: { children: ReactNode }) {
  const [searchText, setSearchText] = useState('');
  const [debouncedSearchText] = useDebouncedValue(searchText, SEARCH_DEBOUNCE_MS);
  const effectiveDebouncedSearchText =
    debouncedSearchText.trim().length >= SEARCH_MIN_LENGTH ? debouncedSearchText : '';
  const [searchAll, setSearchAll] = useState(false);

  const value = useMemo(
    () => ({
      searchText,
      setSearchText,
      debouncedSearchText: effectiveDebouncedSearchText,
      searchAll,
      setSearchAll,
    }),
    [searchText, effectiveDebouncedSearchText, searchAll],
  );

  return <SearchContext.Provider value={value}>{children}</SearchContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSearch() {
  const ctx = useContext(SearchContext);
  if (!ctx) throw new Error('useSearch must be used within SearchProvider');
  return ctx;
}
