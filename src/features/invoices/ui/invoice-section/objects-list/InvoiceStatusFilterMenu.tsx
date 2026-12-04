import { Box, Button, Menu, MultiSelect } from '@mantine/core';
import { IconCheck, IconFilter, IconX } from '@tabler/icons-react';
import {
  ALL_INVOICE_FILTERS,
  INVOICE_FILTER_LABELS,
  REDUCED_INVOICE_FILTERS,
} from '@/features/invoices/utils/invoice-filter';
import type { InvoiceFilterType } from '@/features/invoices/utils/invoice-filter';

interface InvoiceStatusFilterMenuProps {
  isFullAccess: boolean;
  activeFilters: InvoiceFilterType[];
  onActiveFiltersChange: (filters: InvoiceFilterType[]) => void;
  responsibleOptions: { value: string; label: string }[];
  filterResponsibleIds: string[];
  onResponsibleIdsChange: (ids: string[]) => void;
}

/**
 * Меню фильтра счетов: статус, ответственный (мультивыбор), сброс.
 */
export function InvoiceStatusFilterMenu({
  isFullAccess,
  activeFilters,
  onActiveFiltersChange,
  responsibleOptions,
  filterResponsibleIds,
  onResponsibleIdsChange,
}: InvoiceStatusFilterMenuProps) {
  const activeCount = activeFilters.length + (filterResponsibleIds.length > 0 ? 1 : 0);

  return (
    <Menu shadow="md" width={280} closeOnItemClick={false}>
      <Menu.Target>
        <Button
          size="compact-sm"
          variant={activeCount > 0 ? 'light' : 'default'}
          style={{ padding: '0 20px' }}
          color={activeCount > 0 ? 'blue' : undefined}
          leftSection={<IconFilter size={16} />}
        >
          {activeCount > 0 ? `Фильтр (${activeCount})` : 'Фильтр'}
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        {/* Пункты статуса счёта */}
        <Menu.Label>Статус счёта</Menu.Label>
        {(isFullAccess ? ALL_INVOICE_FILTERS : REDUCED_INVOICE_FILTERS).map((filter) => {
          const isActive = activeFilters.includes(filter);
          return (
            <Menu.Item
              key={filter}
              leftSection={
                isActive ? (
                  <IconCheck size={16} color="var(--mantine-color-blue-filled)" />
                ) : (
                  <Box w={16} />
                )
              }
              color={isActive ? 'blue' : undefined}
              onClick={() =>
                onActiveFiltersChange(
                  isActive ? activeFilters.filter((f) => f !== filter) : [...activeFilters, filter],
                )
              }
            >
              {INVOICE_FILTER_LABELS[filter]}
            </Menu.Item>
          );
        })}

        <Menu.Divider />
        <Menu.Label>Ответственный</Menu.Label>
        <Box px="xs" pb={4}>
          <MultiSelect
            size="xs"
            placeholder="Выберите ответственных"
            aria-label="Ответственный"
            data={responsibleOptions}
            value={filterResponsibleIds}
            onChange={onResponsibleIdsChange}
            comboboxProps={{ withinPortal: false }}
            hidePickedOptions
            searchable
            clearable
          />
        </Box>

        {/* Сброс всех активных фильтров */}
        <Menu.Divider />
        <Menu.Item
          color="red"
          disabled={activeCount === 0}
          leftSection={<IconX size={16} />}
          closeMenuOnClick
          onClick={() => {
            onActiveFiltersChange([]);
            onResponsibleIdsChange([]);
          }}
        >
          Сбросить
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
