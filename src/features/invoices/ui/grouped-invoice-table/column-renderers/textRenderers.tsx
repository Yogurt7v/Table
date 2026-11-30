import { Autocomplete, TextInput } from '@mantine/core';
import type { IInvoice } from '@/shared/types';
import { COMMENT_EMOJI_FONT_SIZE_TABLE } from '@/shared/model/comment-emojis';
import type { GroupedInvoiceTableColumnRenderersParams, InvoiceColumnRenderer } from './types';
import { DRAFT_INPUT_STYLE } from './types';

type TextColumnRenderers = Pick<
  Record<import('@/shared/types').InvoiceColumnId, InvoiceColumnRenderer>,
  'counterparty' | 'purpose' | 'contract_no' | 'invoice_no' | 'comment'
>;

/** Символы, выделяемые как эмодзи (размер у них свой, текст вокруг — обычный). */
const EMOJI_SPLIT = /(\p{Extended_Pictographic})/gu;
const IS_EMOJI = /\p{Extended_Pictographic}/u;

/** Рендереры текстовых колонок и полей черновика (контрагент, назначение, договор, счёт, комментарий). */
export function createTextColumnRenderers(
  params: Pick<
    GroupedInvoiceTableColumnRenderersParams,
    'draftForm' | 'draftErrors' | 'counterpartyResults' | 'handleDraftChange' | 'handleDraftKeyDown'
  >,
): TextColumnRenderers {
  const { draftForm, draftErrors, counterpartyResults, handleDraftChange, handleDraftKeyDown } =
    params;

  // Набор текстовых рендереров: контрагент, назначение, договор, счёт, комментарий
  return {
    counterparty: {
      width: 180,
      header: 'Контрагент',
      renderCell: () => null,
      renderDraft: () => (
        <div style={DRAFT_INPUT_STYLE} className="draft-input-cell">
          <Autocomplete
            size="xs"
            value={draftForm?.counterparty ?? ''}
            onChange={(v) => handleDraftChange('counterparty', v)}
            onKeyDown={handleDraftKeyDown}
            data={counterpartyResults || []}
            placeholder="Контрагент"
            error={draftErrors.counterparty}
          />
        </div>
      ),
    },
    purpose: {
      width: 200,
      header: 'Назначение платежа',
      renderCell: (invoice: IInvoice) => <>{invoice.purpose}</>,
      renderDraft: () => (
        <div style={DRAFT_INPUT_STYLE} className="draft-input-cell">
          <TextInput
            size="xs"
            value={draftForm?.purpose ?? ''}
            onChange={(e) => handleDraftChange('purpose', e.currentTarget.value)}
            onKeyDown={handleDraftKeyDown}
            placeholder="Назначение"
            error={draftErrors.purpose}
          />
        </div>
      ),
    },
    contract_no: {
      width: 150,
      header: 'Договор',
      renderCell: (invoice: IInvoice) => <>{invoice.contract_no || '—'}</>,
      renderDraft: () => (
        <div style={DRAFT_INPUT_STYLE} className="draft-input-cell">
          <TextInput
            size="xs"
            value={draftForm?.contract_no ?? ''}
            onChange={(e) => handleDraftChange('contract_no', e.currentTarget.value)}
            onKeyDown={handleDraftKeyDown}
            placeholder="Договор"
          />
        </div>
      ),
    },
    invoice_no: {
      width: 120,
      header: 'Счет',
      renderCell: (invoice: IInvoice) => <>{invoice.invoice_no}</>,
      renderDraft: () => (
        <div style={DRAFT_INPUT_STYLE} className="draft-input-cell">
          <TextInput
            size="xs"
            value={draftForm?.invoice_no ?? ''}
            onChange={(e) => handleDraftChange('invoice_no', e.currentTarget.value)}
            onKeyDown={handleDraftKeyDown}
            placeholder="Счет"
            error={draftErrors.invoice_no}
          />
        </div>
      ),
    },
    comment: {
      width: 180,
      header: 'Комментарий',
      renderCell: (invoice: IInvoice) => {
        const text = invoice.comment || '—';
        if (!invoice.comment) return <>{text}</>;
        const parts = text.split(EMOJI_SPLIT);
        return (
          <>
            {parts.map((part, index) => {
              if (IS_EMOJI.test(part)) {
                return (
                  <span
                    key={index}
                    style={{ fontSize: COMMENT_EMOJI_FONT_SIZE_TABLE, lineHeight: 1 }}
                    role="img"
                  >
                    {part}
                  </span>
                );
              }
              return <span key={index}>{part}</span>;
            })}
          </>
        );
      },
      renderDraft: () => (
        <div style={DRAFT_INPUT_STYLE} className="draft-input-cell">
          <TextInput
            size="xs"
            value={draftForm?.comment ?? ''}
            onChange={(e) => handleDraftChange('comment', e.currentTarget.value)}
            onKeyDown={handleDraftKeyDown}
            placeholder="Комментарий"
          />
        </div>
      ),
    },
  };
}
