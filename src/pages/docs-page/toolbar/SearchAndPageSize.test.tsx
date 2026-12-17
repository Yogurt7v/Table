import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider, createTheme } from '@mantine/core';
import { SearchAndPageSize } from './SearchAndPageSize';

const theme = createTheme({});

function renderSearch(onClearSearch: () => void) {
  return render(
    <MantineProvider theme={theme}>
      <SearchAndPageSize
        search="тест"
        onSearchChange={vi.fn()}
        onClearSearch={onClearSearch}
        pageSize={25}
        onPageSizeChange={vi.fn()}
        setPages={vi.fn()}
      />
    </MantineProvider>,
  );
}

describe('SearchAndPageSize', () => {
  it('Escape очищает поле поиска документов', () => {
    const onClearSearch = vi.fn();
    renderSearch(onClearSearch);

    fireEvent.keyDown(screen.getByLabelText('Поиск документов'), { key: 'Escape' });

    expect(onClearSearch).toHaveBeenCalledTimes(1);
  });

  it('другие клавиши не очищают поле', () => {
    const onClearSearch = vi.fn();
    renderSearch(onClearSearch);

    fireEvent.keyDown(screen.getByLabelText('Поиск документов'), { key: 'Enter' });

    expect(onClearSearch).not.toHaveBeenCalled();
  });
});
