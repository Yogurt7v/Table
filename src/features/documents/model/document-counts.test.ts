import { describe, expect, it } from 'vitest';
import type { IDocument } from '@/shared/types';
import { countUnconfirmedDocuments } from './document-counts';

function makeDocument(id: string, confirmed: boolean): IDocument {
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
    provided: confirmed,
    confirmed,
    payment_cancelled: false,
    is_deleted: false,
  };
}

describe('countUnconfirmedDocuments', () => {
  it('считает только документы без подтверждения', () => {
    expect(
      countUnconfirmedDocuments([
        makeDocument('doc-1', false),
        makeDocument('doc-2', true),
        makeDocument('doc-3', false),
      ]),
    ).toBe(2);
  });

  it('возвращает ноль для пустого списка', () => {
    expect(countUnconfirmedDocuments([])).toBe(0);
  });
});
