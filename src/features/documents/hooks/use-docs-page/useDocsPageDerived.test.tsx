import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { IAccountingObject, IDocument } from '@/shared/types';
import type { DocumentStatusFilter } from './docs-page-types';
import { useDocsPageDerived } from './useDocsPageDerived';

function makeDocument(
  id: string,
  objectId: string,
  confirmed: boolean,
  provided: boolean = confirmed,
): IDocument {
  return {
    id,
    organization_id: 'org-1',
    accounting_object_id: objectId,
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
    provided,
    confirmed,
    payment_cancelled: false,
    is_deleted: false,
  };
}

const objects: IAccountingObject[] = [
  { id: 'obj-1', organization_id: 'org-1', name: 'Объект 1' },
  { id: 'obj-2', organization_id: 'org-1', name: 'Объект 2' },
];

function renderDerived(documents: IDocument[], statusFilter: DocumentStatusFilter | null = null) {
  return renderHook(() =>
    useDocsPageDerived({
      currentOrgId: 'org-1',
      accessibleObjects: objects,
      documentsData: documents,
      filesData: [],
      commentsData: [],
      debouncedSearch: '',
      filterCounterparty: '',
      filterResponsibleIds: [],
      matchingCommentIds: new Set(),
      statusFilter,
      filterObjectIds: [],
      filterPaymentDate: null,
      paymentDateRange: [null, null],
      invoiceDateRange: [null, null],
      invoiceDateById: {},
      sortOrder: null,
      pageSize: 15,
      pages: {},
      setStatusFilter: () => {},
      setSortOrder: () => {},
      setFilterObjectIds: () => {},
      setFilterPaymentDate: () => {},
      setFilterCounterparty: () => {},
      setFilterResponsibleIds: () => {},
      setPaymentDateRange: () => {},
      setInvoiceDateRange: () => {},
      setPages: () => {},
    }),
  );
}

describe('useDocsPageDerived', () => {
  it('считает неподтверждённые документы общего счётчика и каждой группы', () => {
    const { result } = renderDerived([
      makeDocument('doc-1', 'obj-1', true),
      makeDocument('doc-2', 'obj-1', false),
      makeDocument('doc-3', 'obj-2', false),
    ]);

    expect(result.current.unconfirmedCount).toBe(2);
    expect(result.current.groups.map((group) => [group.objectId, group.unconfirmed])).toEqual([
      ['obj-1', 1],
      ['obj-2', 1],
    ]);
  });

  it('фильтр «В работе» показывает все неподтверждённые документы независимо от provided', () => {
    const documents = [
      makeDocument('doc-none', 'obj-1', false, false),
      makeDocument('doc-provided', 'obj-1', false, true),
      makeDocument('doc-confirmed-only', 'obj-1', true, false),
      makeDocument('doc-both', 'obj-1', true, true),
    ];

    const { result } = renderDerived(documents, 'in_progress');

    expect(result.current.visibleDocuments.map((document) => document.id)).toEqual([
      'doc-none',
      'doc-provided',
    ]);
  });

  it('фильтры «Предоставлен» и «Подтверждён» не изменились', () => {
    const documents = [
      makeDocument('doc-none', 'obj-1', false, false),
      makeDocument('doc-provided', 'obj-1', false, true),
      makeDocument('doc-both', 'obj-1', true, true),
    ];

    expect(
      renderDerived(documents, 'provided').result.current.visibleDocuments.map(
        (document) => document.id,
      ),
    ).toEqual(['doc-provided']);
    expect(
      renderDerived(documents, 'confirmed').result.current.visibleDocuments.map(
        (document) => document.id,
      ),
    ).toEqual(['doc-both']);
  });
});
