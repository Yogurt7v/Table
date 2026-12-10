import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/mocks/test-utils';
import { InvoiceDraftFilesDialog } from './InvoiceDraftFilesDialog';

describe('InvoiceDraftFilesDialog', () => {
  it('держит выбранные файлы в черновике и не загружает их на сервер', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup({ applyAccept: false });

    renderWithProviders(
      <InvoiceDraftFilesDialog opened files={[]} onChange={onChange} onClose={() => {}} />,
    );

    expect(screen.getByText('Файлы будут загружены после создания счёта')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Загрузить/ })).not.toBeInTheDocument();

    const input = document.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error('поле выбора файлов не найдено');
    const picked = new File(['данные'], 'Счёт.pdf', { type: 'application/pdf' });
    await user.upload(input, picked);

    expect(onChange).toHaveBeenCalledWith([picked]);
  });
});
