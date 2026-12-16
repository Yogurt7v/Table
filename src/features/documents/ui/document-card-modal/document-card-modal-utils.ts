import dayjs from 'dayjs';
import type { IAccountingObject, IDocument, IUser } from '@/shared/types';
import {
  DOCUMENT_FIELD_LABELS,
  HIDDEN_FIELDS,
  HISTORY_TRIGGER_LABELS,
} from './document-card-modal-constants';
import type { DocumentForm } from './document-card-modal-types';
import type { DocumentHistoryChange, DocumentHistoryPayloadV2 } from '../../model/types';

/** Пустая копия реквизитов документа — состояние формы редактирования по умолчанию. */
export function emptyForm(document: IDocument): DocumentForm {
  return {
    accounting_object_id: document.accounting_object_id,
    payment_date: document.payment_date,
    counterparty: document.counterparty,
    purpose: document.purpose,
    contract_no: document.contract_no,
    invoice_no: document.invoice_no,
    amount: document.amount,
    responsible_id: document.responsible_id,
  };
}

function isHistoryV2(data: object): data is DocumentHistoryPayloadV2 {
  return (
    'v' in data &&
    data.v === 2 &&
    'changes' in data &&
    Array.isArray(data.changes) &&
    'meta' in data &&
    typeof data.meta === 'object' &&
    data.meta !== null
  );
}

function formatDate(value: unknown): string {
  if (typeof value !== 'string' || !value) return '—';
  const parsed = dayjs(value);
  return parsed.isValid() ? parsed.format('DD.MM.YYYY') : value;
}

function formatDocumentHistoryValue(
  key: string,
  value: unknown,
  label?: string,
  users?: IUser[],
  objects?: IAccountingObject[],
): string {
  if (label) return label;
  if (value == null || value === '') return '—';
  if (key === 'amount') {
    const n = Number(value);
    return Number.isFinite(n) ? n.toLocaleString('ru-RU') + ' ₽' : String(value);
  }
  if (typeof value === 'boolean') return value ? 'да' : 'нет';
  if (key === 'payment_date' || key === 'deleted_at') return formatDate(value);
  if (key === 'trigger' && typeof value === 'string') return HISTORY_TRIGGER_LABELS[value] ?? value;
  if (key === 'responsible_id' && users && typeof value === 'string') {
    const user = users.find((candidate) => candidate.id === value);
    return user ? user.name || user.login || user.email : String(value);
  }
  // В старых записях хранится сырой id объекта — подставляем название из справочника
  if (key === 'accounting_object_id' && objects && typeof value === 'string') {
    const object = objects.find((candidate) => candidate.id === value);
    return object ? object.name || String(value) : String(value);
  }
  return String(value);
}

function formatChange(
  change: DocumentHistoryChange,
  users?: IUser[],
  objects?: IAccountingObject[],
): string {
  const label = DOCUMENT_FIELD_LABELS[change.field] ?? change.field;
  const from = formatDocumentHistoryValue(change.field, change.from, change.from_label, users, objects);
  const to = formatDocumentHistoryValue(change.field, change.to, change.to_label, users, objects);
  if (change.from === undefined) return `${label}: ${to}`;
  if (change.to === undefined) return `${label}: ${from}`;
  return `${label}: ${from} → ${to}`;
}

function formatMeta(meta: Record<string, unknown>, type?: string): string[] {
  const lines: string[] = [];
  const reason = meta['reason'];
  if (typeof reason === 'string' && reason) lines.push(`Причина: ${reason}`);

  const trigger = meta['trigger'];
  if (typeof trigger === 'string' && trigger) {
    lines.push(`Триггер: ${HISTORY_TRIGGER_LABELS[trigger] ?? trigger}`);
  }

  const sourceInvoiceNo = meta['source_invoice_no'];
  if (typeof sourceInvoiceNo === 'string' && sourceInvoiceNo) {
    lines.push(`Счёт-источник: ${sourceInvoiceNo}`);
  }

  if (type === 'document_synced' && meta['sync_locked_set'] === true) {
    lines.push('Синхронизация со счётом: отключена');
  }

  const comment = meta['comment'];
  if (comment && typeof comment === 'object') {
    const c = comment as Record<string, unknown>;
    const author = c['author_name'];
    if (typeof author === 'string' && author) lines.push(`Автор комментария: ${author}`);
    const text = c['text'];
    if (typeof text === 'string' && text) lines.push(`Комментарий: «${text}»`);
  }

  const file = meta['file'];
  if (file && typeof file === 'object') {
    const f = file as Record<string, unknown>;
    const name = f['name'];
    if (typeof name === 'string' && name) lines.push(`Файл: «${name}»`);
  }

  return lines;
}

function formatLegacyDetails(
  data: Record<string, unknown>,
  type?: string,
  users?: IUser[],
  objects?: IAccountingObject[],
): string {
  const lines: string[] = [];
  if ((type === 'file_added' || type === 'file_removed') && data['name']) {
    lines.push(`Файл «${String(data['name'])}»`);
    return lines.join('\n');
  }
  for (const [key, value] of Object.entries(data)) {
    if (HIDDEN_FIELDS.has(key) || key === 'automatic') continue;
    const label = DOCUMENT_FIELD_LABELS[key] ?? key;
    lines.push(`${label}: ${formatDocumentHistoryValue(key, value, undefined, users, objects)}`);
  }
  return lines.join('\n');
}

/** Текст деталей события истории: v2 changes/meta с fallback для старых записей; id пользователей и объектов заменяются именами. */
export function historyDetails(
  data: Record<string, unknown>,
  type?: string,
  users?: IUser[],
  objects?: IAccountingObject[],
): string {
  if (!data || Object.keys(data).length === 0) return '';

  if (isHistoryV2(data)) {
    const lines: string[] = [];
    lines.push(...formatMeta(data.meta, type));
    for (const change of data.changes) {
      lines.push(formatChange(change, users, objects));
    }
    return lines.join('\n');
  }

  return formatLegacyDetails(data, type, users, objects);
}
