import { createContext, useContext, useState, useCallback, useMemo, type ReactNode } from 'react';
import { dateKeyToLocalDate } from '@/features/mail/model/mail-date';

interface InvoiceNavigationContextValue {
  selectedDate: Date;
  setSelectedDate: (date: Date) => void;
  highlightedInvoiceId: string | null;
  highlightRequestId: number;
  highlightDateCandidates: string[];
  requestHighlight: (invoiceId: string, date: Date) => void;
  requestHighlightWithCandidates: (invoiceId: string, dates: string[]) => void;
  clearHighlight: () => void;
}

const InvoiceNavigationContext = createContext<InvoiceNavigationContextValue | null>(null);

export function InvoiceNavigationProvider({ children }: { children: ReactNode }) {
  const [selectedDate, setSelectedDateState] = useState<Date>(() => new Date());
  const [highlightedInvoiceId, setHighlightedInvoiceId] = useState<string | null>(null);
  const [highlightRequestId, setHighlightRequestId] = useState(0);
  const [highlightDateCandidates, setHighlightDateCandidates] = useState<string[]>([]);

  const setSelectedDate = useCallback((date: Date) => {
    setSelectedDateState(date);
  }, []);

  const requestHighlight = useCallback((invoiceId: string, date: Date) => {
    setHighlightDateCandidates([]);
    setSelectedDateState(date);
    setHighlightedInvoiceId(invoiceId);
    setHighlightRequestId((r) => r + 1);
  }, []);

  const requestHighlightWithCandidates = useCallback((invoiceId: string, dates: string[]) => {
    const [first] = dates;
    const candidate = dateKeyToLocalDate(first);
    if (candidate) setSelectedDateState(candidate);
    setHighlightDateCandidates(dates);
    setHighlightedInvoiceId(invoiceId);
    setHighlightRequestId((r) => r + 1);
  }, []);

  const clearHighlight = useCallback(() => {
    setHighlightedInvoiceId(null);
    setHighlightDateCandidates([]);
  }, []);

  const value = useMemo(
    () => ({
      selectedDate,
      setSelectedDate,
      highlightedInvoiceId,
      highlightRequestId,
      highlightDateCandidates,
      requestHighlight,
      requestHighlightWithCandidates,
      clearHighlight,
    }),
    [
      selectedDate,
      setSelectedDate,
      highlightedInvoiceId,
      highlightRequestId,
      highlightDateCandidates,
      requestHighlight,
      requestHighlightWithCandidates,
      clearHighlight,
    ],
  );

  return (
    <InvoiceNavigationContext.Provider value={value}>{children}</InvoiceNavigationContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useInvoiceNavigation() {
  const ctx = useContext(InvoiceNavigationContext);
  if (!ctx) throw new Error('useInvoiceNavigation must be used within InvoiceNavigationProvider');
  return ctx;
}
