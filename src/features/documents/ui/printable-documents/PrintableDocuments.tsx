import { Fragment, useMemo } from 'react';
import { createPortal } from 'react-dom';
import dayjs from 'dayjs';
import type {
  DocumentColumnId,
  IAccountingObject,
  IDocument,
  IDocumentComment,
  IDocumentFile,
} from '@/shared/types';
import { DOCUMENT_COLUMNS } from '@/features/documents/model/document-columns';
import { formatAmountRub } from '@/shared/utils/format-currency';

interface PrintableDocumentsProps {
  documents: IDocument[];
  objects: IAccountingObject[];
  orgName: string;
  printDate: string;
  visibleColumns: DocumentColumnId[];
  filesByDocument: Record<string, IDocumentFile[]>;
  commentsByDocument: Record<string, IDocumentComment[]>;
}

const COLUMN_LABELS = new Map(DOCUMENT_COLUMNS.map((column) => [column.id, column.label]));

function formatDocumentCell(
  columnId: DocumentColumnId,
  document: IDocument,
  files: IDocumentFile[],
  comments: IDocumentComment[],
): string {
  switch (columnId) {
    case 'seq':
      return document.seq != null ? String(document.seq) : '—';
    case 'payment_date':
      return document.payment_date ? dayjs(document.payment_date).format('DD.MM.YYYY') : '—';
    case 'counterparty':
      return document.counterparty || '—';
    case 'purpose':
      return document.purpose || '—';
    case 'contract_no':
      return document.contract_no || '—';
    case 'invoice_no':
      return document.invoice_no || '—';
    case 'amount':
      return document.amount ? formatAmountRub(document.amount) : '—';
    case 'responsible':
      return document.responsible_name || '—';
    case 'author':
      return document.created_by_name || '—';
    case 'provided':
      return document.provided ? 'Да' : 'Нет';
    case 'confirmed':
      return document.confirmed ? 'Да' : 'Нет';
    case 'files':
      return files.length > 0 ? String(files.length) : '—';
    case 'comments':
      return comments.length > 0 ? String(comments.length) : '—';
    case 'source_file':
      return document.source_invoice_id ? document.source_invoice_no || 'Счёт' : '—';
    default:
      return '';
  }
}

/**
 * Печатная форма документов: портал в body, на печати скрывает остальной UI.
 * Показывает отфильтрованные документы по объектам учёта без пагинации и без итогов.
 */
export function PrintableDocuments({
  documents,
  objects,
  orgName,
  printDate,
  visibleColumns,
  filesByDocument,
  commentsByDocument,
}: PrintableDocumentsProps) {
  const printColumns = useMemo(
    () => visibleColumns.filter((columnId) => COLUMN_LABELS.has(columnId)),
    [visibleColumns],
  );

  const objectBlocks = useMemo(
    () =>
      objects
        .map((object) => ({
          object,
          documents: documents.filter((document) => document.accounting_object_id === object.id),
        }))
        .filter((block) => block.documents.length > 0),
    [documents, objects],
  );

  return createPortal(
    <div className="print-root">
      <style>{`
        @media print {
          @page { margin: 10mm; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          html, body { height: auto; overflow: visible; }
          body > *:not(.print-root) { display: none !important; }
          .print-root { display: block !important; }
        }
        .print-root { all: initial; }
        .print-root .print-overlay {
          position: fixed;
          inset: 0;
          z-index: 9999;
          background: #fff;
          overflow: auto;
          padding: 10mm 8mm;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          font-size: 10pt;
          line-height: 1.4;
          color: #000;
        }
        .print-root .print-overlay h1 {
          font-size: 16pt;
          font-weight: 700;
          margin: 0 0 4pt 0;
          text-align: center;
        }
        .print-root .print-overlay .print-org {
          text-align: center;
          font-size: 11pt;
          margin: 0 0 2pt 0;
        }
        .print-root .print-overlay .print-date {
          text-align: center;
          font-size: 10pt;
          color: #555;
          margin: 0 0 16pt 0;
        }
        .print-root .print-overlay .print-obj-header {
          font-size: 12pt;
          font-weight: 600;
          margin: 20pt 0 8pt 0;
          padding-bottom: 4pt;
          border-bottom: 2px solid #000;
        }
        .print-root .print-overlay table {
          width: 100%;
          border-collapse: collapse;
          font-size: 9pt;
        }
        .print-root .print-overlay th {
          background: #f0f0f0;
          font-weight: 600;
          text-align: left;
          padding: 4pt 6pt;
          border: 1px solid #000;
        }
        .print-root .print-overlay td {
          padding: 3pt 6pt;
          border: 1px solid #000;
          vertical-align: top;
        }
        @media print {
          .print-root .print-overlay {
            position: static;
            padding: 5mm;
            overflow: visible;
          }
        }
      `}</style>
      <div className="print-overlay">
        <h1>Документы</h1>
        <p className="print-org">{orgName}</p>
        <p className="print-date">{dayjs(printDate).format('DD.MM.YYYY')}</p>

        {objectBlocks.map(({ object, documents: objectDocuments }) => (
          <div key={object.id}>
            <div className="print-obj-header">{object.name}</div>

            <table>
              <thead>
                <tr>
                  <th style={{ width: 30 }}>№</th>
                  {printColumns.map((columnId) => (
                    <th key={columnId}>{COLUMN_LABELS.get(columnId) ?? columnId}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {objectDocuments.map((document, index) => (
                  <Fragment key={document.id}>
                    <tr>
                      <td>{index + 1}</td>
                      {printColumns.map((columnId) => (
                        <td key={columnId}>
                          {formatDocumentCell(
                            columnId,
                            document,
                            filesByDocument[document.id] ?? [],
                            commentsByDocument[document.id] ?? [],
                          )}
                        </td>
                      ))}
                    </tr>
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </div>,
    document.body,
  );
}
