export type DocumentStatusFilter = 'in_progress' | 'provided' | 'confirmed';

export const PAGE_SIZE_OPTIONS = ['10', '15', '20', '30'] as const;
export const PAGE_SIZE_STORAGE_KEY = 'document-page-size';

export const DOCUMENT_FILTERS_STORAGE_KEY = 'document-filters';

export interface StoredDocumentFilters {
  search?: string;
  statusFilter?: DocumentStatusFilter | null;
  sortOrder?: 'new' | 'old' | null;
  filterObjectIds?: string[];
  filterCounterparty?: string;
  filterResponsibleIds?: string[];
  paymentDateRange?: [string | null, string | null];
  invoiceDateRange?: [string | null, string | null];
}
