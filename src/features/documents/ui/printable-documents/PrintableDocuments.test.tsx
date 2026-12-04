import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/mocks/test-utils';
import { PrintableDocuments } from './PrintableDocuments';
import type { DocumentColumnId, IAccountingObject, IDocument } from '@/shared/types';

vi.mock('@/shared/context/OrgContext', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/shared/context/OrgContext')>();
  return {
    ...actual,
    useOrg: () => ({
      currentOrgId: 'org1',
      setCurrentOrgId: () => {},
      currentOrg: { id: 'org1', name: 'ООО "Тест"', color: '#228be6' },
      organizations: [],
      organizationsLoading: false,
    }),
  };
});

const objects: IAccountingObject[] = [
  { id: 'obj1', organization_id: 'org1', name: 'Объект А', is_active: true },
  { id: 'obj2', organization_id: 'org1', name: 'Объект Б', is_active: true },
];

function makeDoc(overrides: Partial<IDocument> = {}): IDocument {
  return {
    id: 'doc1',
    organization_id: 'org1',
    accounting_object_id: 'obj1',
    seq: 1,
    payment_date: '2026-05-10',
    counterparty: 'ООО Ромашка',
    purpose: 'Аренда',
    contract_no: 'Д-1',
    invoice_no: 'С-1',
    amount: 1000,
    responsible_id: 'u1',
    responsible_name: 'Иванов',
    created_by: 'u1',
    created_by_name: 'Автор',
    creation_mode: 'manual',
    sync_locked: false,
    provided: false,
    confirmed: false,
    payment_cancelled: false,
    is_deleted: false,
    ...overrides,
  };
}

function renderPrintable(options?: {
  documents?: IDocument[];
  objects?: IAccountingObject[];
  visibleColumns?: DocumentColumnId[];
}) {
  renderWithProviders(
    <PrintableDocuments
      documents={options?.documents ?? [makeDoc()]}
      objects={options?.objects ?? objects}
      orgName='ООО "Тест"'
      printDate="2026-05-20"
      visibleColumns={options?.visibleColumns ?? ['seq', 'counterparty', 'amount', 'provided']}
      filesByDocument={{}}
      commentsByDocument={{}}
    />,
  );
}

describe('PrintableDocuments', () => {
  it('рендерит шапку и дату печати', () => {
    renderPrintable();
    const overlay = document.querySelector('.print-overlay');
    expect(overlay?.textContent).toContain('Документы');
    expect(overlay?.textContent).toContain('ООО "Тест"');
    expect(overlay?.textContent).toContain('20.05.2026');
  });

  it('печатает только переданные объекты и документы', () => {
    renderPrintable({
      documents: [
        makeDoc({ id: 'd1', accounting_object_id: 'obj1', counterparty: 'A' }),
        makeDoc({ id: 'd2', accounting_object_id: 'obj2', counterparty: 'B' }),
      ],
      objects: [objects[0]!],
    });
    const overlay = document.querySelector('.print-overlay');
    expect(overlay?.textContent).toContain('Объект А');
    expect(overlay?.textContent).not.toContain('Объект Б');
    expect(overlay?.textContent).toContain('A');
    expect(overlay?.textContent).not.toContain('B');
  });

  it('показывает только видимые колонки', () => {
    renderPrintable({ visibleColumns: ['seq', 'counterparty'] });
    const headers = Array.from(document.querySelectorAll('th')).map((th) => th.textContent);
    expect(headers).toContain('№');
    expect(headers).toContain('Контрагент');
    expect(headers).not.toContain('Сумма');
  });

  it('не показывает итоговые суммы', () => {
    renderPrintable({
      documents: [makeDoc({ amount: 12345 })],
      visibleColumns: ['seq', 'amount'],
    });
    const overlay = document.querySelector('.print-overlay');
    expect(overlay?.textContent).not.toContain('Итого');
    expect(overlay?.textContent).not.toContain('ИТОГО');
  });
});
