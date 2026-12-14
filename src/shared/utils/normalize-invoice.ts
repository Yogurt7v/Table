import dayjs from 'dayjs';
import type { IInvoice } from '@/shared/types';

export function normalizePbDate(value: string): string {
  if (!value) return '';
  return value.slice(0, 10);
}

export function normalizeRelationId(value: unknown): string {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value !== null && 'id' in value) {
    return String((value as { id: string }).id);
  }
  return String(value);
}

export function normalizeInvoice(record: IInvoice): IInvoice {
  return {
    ...record,
    date: normalizePbDate(record.date),
    paid_date: normalizePbDate(record.paid_date),
    accounting_object_id: normalizeRelationId(record.accounting_object_id),
    organization_id: normalizeRelationId(record.organization_id),
    seq: Number(record.seq) || 0,
    amount: Number(record.amount) || 0,
    paid: Boolean(record.paid),
    postpayment: Boolean(record.postpayment),
    paid_amount: record.paid_amount != null ? Number(record.paid_amount) : null,
    payment_amounts: Array.isArray(record.payment_amounts)
      ? record.payment_amounts.map(Number)
      : [],
    copy_comments:
      record.copy_comments && typeof record.copy_comments === 'object'
        ? (record.copy_comments as Record<string, string>)
        : {},
    original_invoice_id: record.original_invoice_id || undefined,
    created_by_name: record.created_by_name || '',
    updated_by_name: record.updated_by_name || '',
    source_paid_amount: Number(record.source_paid_amount) || 0,
    source_paid_date: normalizePbDate(record.source_paid_date),
  };
}

/** Фильтр PocketBase: все счета организации за календарный день. */
export function invoiceDateFilter(date: string): { start: string; end: string } {
  const start = normalizePbDate(date);
  const end = dayjs(start).add(1, 'day').format('YYYY-MM-DD');
  return { start, end };
}
