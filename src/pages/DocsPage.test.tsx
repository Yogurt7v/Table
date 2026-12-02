import { MantineProvider } from '@mantine/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { IDocument } from '@/shared/types';
import { DocsPage } from './DocsPage';

const { mockUseDocsPage } = vi.hoisted(() => ({ mockUseDocsPage: vi.fn() }));

vi.mock('@/features/documents/hooks/use-docs-page/useDocsPage', () => ({
  useDocsPage: mockUseDocsPage,
}));

function makeDocument(id: string): IDocument {
  return {
    id,
    organization_id: 'org-1',
    accounting_object_id: 'obj-1',
    seq: 1,
    payment_date: '2026-01-01',
    counterparty: 'ООО Ромашка',
    purpose: 'назначение',
    contract_no: '',
    invoice_no: '',
    amount: 1000,
    responsible_id: 'user-1',
    created_by: 'user-1',
    creation_mode: 'manual',
    sync_locked: false,
    provided: false,
    confirmed: false,
    payment_cancelled: false,
    is_deleted: false,
  };
}

function renderPage(unconfirmedCount: number) {
  const noop = () => {};
  mockUseDocsPage.mockReturnValue({
    currentOrgId: 'org-1',
    organizationsLoading: false,
    role: 'admin',
    documentPermissions: { canView: true },
    user: { id: 'user-1' },
    visibleDocuments: [makeDocument('doc-1'), makeDocument('doc-2'), makeDocument('doc-3')],
    unconfirmedCount,
    groups: [],
    columns: [],
    sizing: {},
    filesByDocument: {},
    commentsByDocument: {},
    pageSize: 15,
    collapsedIds: new Set(),
    objects: [],
    objectOptions: [],
    activeFilterCount: 0,
    counterpartyOptions: [],
    responsibleOptions: [],
    isLoading: false,
    canCreate: true,
    paymentDateRange: [null, null],
    invoiceDateRange: [null, null],
    search: '',
    statusFilter: null,
    filterRef: { current: null },
    filterOpened: false,
    sortOrder: null,
    filterCounterparty: '',
    filterResponsibleIds: [],
    filterObjectIds: [],
    selectedDocumentId: null,
    selectedTab: 'document',
    columnsOpened: false,
    manualOpened: false,
    highlightDocumentId: null,
    usersQuery: { data: [] },
    setColumnsOpened: noop,
    setPaymentDateRange: noop,
    setInvoiceDateRange: noop,
    setSearch: noop,
    handleClearSearch: noop,
    setPageSize: noop,
    setFilterOpened: noop,
    setSortOrder: noop,
    setStatusFilter: noop,
    setFilterCounterparty: noop,
    setFilterResponsibleIds: noop,
    setFilterObjectIds: noop,
    resetFilters: noop,
    toggleCollapseAll: noop,
    setManualOpened: noop,
    setSelectedDocumentId: noop,
    setPages: noop,
    setSizing: noop,
    setColumns: noop,
    setCollapsedIds: noop,
    handleOpenDocument: noop,
    toggleCollapse: noop,
  });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <MantineProvider>
          <DocsPage />
        </MantineProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('DocsPage', () => {
  beforeEach(() => {
    mockUseDocsPage.mockReset();
  });

  it('показывает в заголовке число неподтверждённых документов', () => {
    renderPage(2);
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.queryByText('3')).not.toBeInTheDocument();
  });

  it('скрывает счётчик, когда неподтверждённых документов нет', () => {
    renderPage(0);
    expect(screen.queryByText('3')).not.toBeInTheDocument();
  });
});
