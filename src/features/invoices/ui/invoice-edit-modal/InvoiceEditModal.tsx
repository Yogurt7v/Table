import {
  Modal,
  Button,
  Stack,
  TextInput,
  NumberInput,
  Autocomplete,
  Group,
  Textarea,
  Select,
  Box,
  Checkbox,
} from '@mantine/core';
import { useState, useEffect, useMemo, useRef } from 'react';
import type { IInvoice } from '@/shared/types';
import { ConfirmModal } from '@/shared/components/ConfirmModal';
import { useBeforeUnloadGuard } from '@/shared/hooks/useBeforeUnloadGuard';
import { COMMENT_EMOJI_FONT_SIZE, COMMENT_EMOJIS } from '@/shared/model/comment-emojis';
import type { DraftFieldErrors, DraftInvoiceForm } from '../../model/invoice-field-access';
import { createEmptyDraft, validateDraftFields } from '../../model/invoice-field-access';

interface InvoiceEditModalProps {
  opened: boolean;
  onClose: () => void;
  invoice?: IInvoice | null;
  counterpartyResults?: string[];
  initiatorOptions?: { value: string; label: string }[];
  canEditInitiator?: boolean;
  onSave: (data: DraftInvoiceForm) => void;
  loading?: boolean;
}

export function InvoiceEditModal({
  opened,
  onClose,
  invoice,
  counterpartyResults = [],
  initiatorOptions = [],
  canEditInitiator = false,
  onSave,
  loading,
}: InvoiceEditModalProps) {
  const [form, setForm] = useState<DraftInvoiceForm>(createEmptyDraft());
  const [initialForm, setInitialForm] = useState<DraftInvoiceForm>(createEmptyDraft());
  const [errors, setErrors] = useState<DraftFieldErrors>({});
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);
  const commentRef = useRef<HTMLTextAreaElement>(null);
  const isEditMode = !!invoice;

  const insertCommentEmoji = (emoji: string) => {
    const textarea = commentRef.current;
    const current = form.comment ?? '';
    if (!textarea) {
      setForm((prev) => ({ ...prev, comment: current + emoji }));
      return;
    }
    const start = textarea.selectionStart ?? current.length;
    const end = textarea.selectionEnd ?? current.length;
    const next = current.slice(0, start) + emoji + current.slice(end);
    setForm((prev) => ({ ...prev, comment: next }));
    requestAnimationFrame(() => {
      textarea.focus();
      const pos = start + emoji.length;
      textarea.setSelectionRange(pos, pos);
    });
  };

  const isDirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(initialForm),
    [form, initialForm],
  );

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    if (opened) {
      let next: DraftInvoiceForm;
      if (invoice) {
        next = {
          counterparty: invoice.counterparty,
          purpose: invoice.purpose,
          contract_no: invoice.contract_no,
          invoice_no: invoice.invoice_no,
          amount: invoice.amount || 0,
          paid: invoice.paid || false,
          paid_date: invoice.paid_date ?? '',
          postpayment: invoice.postpayment ?? false,
          comment: invoice.comment ?? '',
          initiator: invoice.created_by ?? '',
          files: [],
        };
      } else {
        next = createEmptyDraft();
      }
      setForm(next);
      setInitialForm(next);
      setErrors({});
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [opened, invoice]);

  useBeforeUnloadGuard(opened && isDirty);

  const handleConfirm = () => {
    const fieldErrors = validateDraftFields(form);
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    onSave(form);
  };

  const handleClose = () => {
    setErrors({});
    onClose();
  };

  const requestClose = () => {
    if (isDirty) {
      setConfirmCloseOpen(true);
      return;
    }
    handleClose();
  };

  return (
    <Modal
      opened={opened}
      onClose={requestClose}
      title={isEditMode ? 'Редактирование счёта' : 'Добавление нового счёта'}
      size="lg"
    >
      <Stack
        gap="md"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA') {
            e.preventDefault();
            handleConfirm();
          }
        }}
      >
        <Autocomplete
          label="Контрагент"
          placeholder="Введите имя контрагента"
          value={form.counterparty}
          onChange={(v) => {
            setForm((prev) => ({ ...prev, counterparty: v }));
            setErrors((prev) => ({ ...prev, counterparty: undefined }));
          }}
          data={counterpartyResults}
          required
          error={errors.counterparty}
        />
        <Textarea
          label="Назначение платежа"
          placeholder="Введите назначение платежа"
          autosize
          value={form.purpose}
          onChange={(e) => {
            const value = e.currentTarget.value;
            setForm((prev) => ({ ...prev, purpose: value }));
            setErrors((prev) => ({ ...prev, purpose: undefined }));
          }}
          required
          error={errors.purpose}
        />
        <TextInput
          label="Договор"
          placeholder="Номер договора"
          value={form.contract_no}
          onChange={(e) => {
            const value = e.currentTarget.value;
            setForm((prev) => ({ ...prev, contract_no: value }));
          }}
        />
        <TextInput
          label="Номер счёта"
          placeholder="Введите номер счёта"
          value={form.invoice_no}
          onChange={(e) => {
            const value = e.currentTarget.value;
            setForm((prev) => ({ ...prev, invoice_no: value }));
            setErrors((prev) => ({ ...prev, invoice_no: undefined }));
          }}
          required
          error={errors.invoice_no}
        />
        <NumberInput
          label="Сумма"
          placeholder="0"
          value={form.amount}
          onChange={(v) => {
            setForm((prev) => ({ ...prev, amount: Number(v) || 0 }));
            setErrors((prev) => ({ ...prev, amount: undefined }));
          }}
          thousandSeparator=" "
          decimalSeparator=","
          min={0}
          required
          error={errors.amount}
        />
        <Checkbox
          label="Постоплата"
          description="При оплате документ не создаётся автоматически"
          checked={form.postpayment}
          onChange={(e) => {
            const checked = e.currentTarget.checked;
            setForm((prev) => ({ ...prev, postpayment: checked }));
          }}
        />
        <Box
          style={{
            border: '1px solid var(--mantine-color-default-border)',
            borderRadius: 'var(--mantine-radius-sm)',
            overflow: 'hidden',
          }}
        >
          <Group gap="xs" px="xs" pt="xs">
            {COMMENT_EMOJIS.map(({ emoji, label }) => (
              <Button
                key={emoji}
                type="button"
                variant="subtle"
                size="sm"
                px={6}
                onClick={() => insertCommentEmoji(emoji)}
                title={label}
                aria-label={label}
              >
                <span
                  role="img"
                  aria-label={label}
                  style={{ fontSize: COMMENT_EMOJI_FONT_SIZE, lineHeight: 1 }}
                >
                  {emoji}
                </span>
              </Button>
            ))}
          </Group>
          <Textarea
            ref={commentRef}
            variant="unstyled"
            placeholder="Введите комментарий"
            autosize
            minRows={2}
            maxLength={2000}
            value={form.comment ?? ''}
            onChange={(e) => {
              const value = e.currentTarget.value;
              setForm((prev) => ({ ...prev, comment: value }));
            }}
            styles={{
              label: { padding: '0 var(--mantine-spacing-xs)', marginBottom: 4 },
              input: { padding: 'var(--mantine-spacing-xs)' },
            }}
          />
        </Box>
        {isEditMode && canEditInitiator && (
          <Select
            label="Инициатор"
            placeholder="-"
            value={form.initiator || null}
            onChange={(v) => {
              const value = v ?? '';
              setForm((prev) => ({ ...prev, initiator: value }));
            }}
            data={initiatorOptions}
            clearable={false}
          />
        )}
        <Group justify="flex-end" gap="sm">
          <Button variant="default" onClick={requestClose}>
            Отмена
          </Button>
          <Button onClick={handleConfirm} loading={loading}>
            {isEditMode ? 'Сохранить' : 'Добавить'}
          </Button>
        </Group>
      </Stack>
      <ConfirmModal
        opened={confirmCloseOpen}
        onClose={() => setConfirmCloseOpen(false)}
        onConfirm={() => {
          setConfirmCloseOpen(false);
          handleClose();
        }}
        title="Несохранённые изменения"
        message="Закрыть без сохранения? Введённые данные будут потеряны."
        confirmLabel="Закрыть без сохранения"
      />
    </Modal>
  );
}
