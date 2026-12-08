import { useCallback, useEffect, useMemo, useState } from 'react';
import type { DeliveryMethod } from '@/shared/types';
import { readLocalStorage, writeLocalStorage } from '@/shared/utils/local-storage';
import type { MailPeriodPreset } from '../../model/mail-date';
import { removeFilterChip } from './mail-filter-chips';
import { buildMailListQuery } from './mail-filter-query';
import {
  activeFilterGroups,
  createDefaultMailFilters,
  cycleAttachmentFilter,
  nextSortDirection,
  resetFilterGroup,
  toggleInList,
} from './mail-filter-state';
import {
  MAIL_FILTERS_STORAGE_KEY,
  type MailAttachmentFilter,
  type MailFilterChip,
  type MailFilterGroup,
  type MailFilterState,
  type UseMailFiltersResult,
} from './mail-filter-types';

/**
 * Состояние фильтров одного реестра. `MailSection` держит по одному такому
 * хуку на вкладку: у входящих и исходящих писем разные поля «контрагент» и
 * номера, а общий поиск живёт выше и передаётся в оба.
 */
const PERIODS = new Set(['all', 'today', 'week', 'month', 'custom']);
const ATTACHMENTS = new Set(['any', 'with', 'without']);
const DELIVERY_METHODS = new Set(['email', 'post', 'courier', 'personal', 'other']);

function sanitizeStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

function loadMailFilters(initial?: Partial<MailFilterState>): MailFilterState {
  const defaults = createDefaultMailFilters();
  const stored = readLocalStorage<Partial<MailFilterState>>(MAIL_FILTERS_STORAGE_KEY);
  const merged = { ...defaults, ...stored, ...initial };
  return {
    ...defaults,
    period: PERIODS.has(merged.period as string)
      ? (merged.period as MailFilterState['period'])
      : defaults.period,
    customFrom: typeof merged.customFrom === 'string' ? merged.customFrom : defaults.customFrom,
    customTo: typeof merged.customTo === 'string' ? merged.customTo : defaults.customTo,
    accountingObjectIds: sanitizeStringArray(merged.accountingObjectIds),
    withoutAccountingObject: Boolean(merged.withoutAccountingObject),
    deliveryMethods: sanitizeStringArray(merged.deliveryMethods).filter((m): m is DeliveryMethod =>
      DELIVERY_METHODS.has(m),
    ),
    withoutDeliveryMethod: Boolean(merged.withoutDeliveryMethod),
    responsibleIds: sanitizeStringArray(merged.responsibleIds),
    counterparty:
      typeof merged.counterparty === 'string' ? merged.counterparty : defaults.counterparty,
    attachments: ATTACHMENTS.has(merged.attachments as string)
      ? (merged.attachments as MailFilterState['attachments'])
      : defaults.attachments,
    hasRelations: Boolean(merged.hasRelations),
    search: typeof merged.search === 'string' ? merged.search : defaults.search,
    sortDirection:
      merged.sortDirection === 'asc' || merged.sortDirection === 'desc'
        ? merged.sortDirection
        : defaults.sortDirection,
  };
}

export function useMailFilters(initial?: Partial<MailFilterState>): UseMailFiltersResult {
  const [filters, setFilters] = useState<MailFilterState>(() => loadMailFilters(initial));

  useEffect(() => {
    writeLocalStorage(MAIL_FILTERS_STORAGE_KEY, filters);
  }, [filters]);

  const patch = useCallback((next: Partial<MailFilterState>) => {
    setFilters((prev) => ({ ...prev, ...next }));
  }, []);

  const setSearch = useCallback((value: string) => patch({ search: value }), [patch]);

  const setPeriod = useCallback((preset: MailPeriodPreset) => patch({ period: preset }), [patch]);

  const setCustomRange = useCallback(
    (from: string, to: string) => patch({ period: 'custom', customFrom: from, customTo: to }),
    [patch],
  );

  const toggleAccountingObject = useCallback(
    (id: string) =>
      setFilters((prev) => ({
        ...prev,
        accountingObjectIds: toggleInList(prev.accountingObjectIds, id),
      })),
    [],
  );

  const toggleWithoutAccountingObject = useCallback(
    () =>
      setFilters((prev) => ({
        ...prev,
        withoutAccountingObject: !prev.withoutAccountingObject,
        // «Без объекта учёта» и конкретные объекты взаимоисключающи: `buildMailFilter`
        // отдаёт приоритет withoutAccountingObject, молча теряя выбранные id.
        accountingObjectIds: prev.withoutAccountingObject ? prev.accountingObjectIds : [],
      })),
    [],
  );

  const toggleDeliveryMethod = useCallback(
    (method: DeliveryMethod) =>
      setFilters((prev) => ({
        ...prev,
        deliveryMethods: toggleInList(prev.deliveryMethods, method),
      })),
    [],
  );

  const toggleWithoutDeliveryMethod = useCallback(
    () =>
      setFilters((prev) => ({
        ...prev,
        withoutDeliveryMethod: !prev.withoutDeliveryMethod,
        deliveryMethods: prev.withoutDeliveryMethod ? prev.deliveryMethods : [],
      })),
    [],
  );

  const toggleResponsible = useCallback(
    (id: string) =>
      setFilters((prev) => ({ ...prev, responsibleIds: toggleInList(prev.responsibleIds, id) })),
    [],
  );

  const setCounterparty = useCallback((value: string) => patch({ counterparty: value }), [patch]);

  const setAttachments = useCallback(
    (value: MailAttachmentFilter) => patch({ attachments: value }),
    [patch],
  );

  const cycleAttachments = useCallback(
    () => setFilters((prev) => ({ ...prev, attachments: cycleAttachmentFilter(prev.attachments) })),
    [],
  );

  const toggleHasRelations = useCallback(
    () => setFilters((prev) => ({ ...prev, hasRelations: !prev.hasRelations })),
    [],
  );

  const toggleSortDirection = useCallback(
    () => setFilters((prev) => ({ ...prev, sortDirection: nextSortDirection(prev.sortDirection) })),
    [],
  );

  const resetGroup = useCallback((group: MailFilterGroup) => {
    setFilters((prev) => resetFilterGroup(prev, group));
  }, []);

  /**
   * «Сбросить все фильтры» снимает отбор, но НЕ порядок показа.
   *
   * `search` здесь сохраняется по той же причине, что и `sortDirection`: оба
   * заданы не фильтром, а сверху — общий поиск живёт над вкладками, а порядок
   * выбирает пользователь. Сброс фильтра, возвращающий реестр к «новым
   * сверху», заставил бы `handleGoToRegister` в `MailSection` (переход из дерева
   * переписки к письму по дате) тихо отменить только что выбранный порядок.
   */
  const resetAll = useCallback(() => {
    setFilters((prev) => ({
      ...createDefaultMailFilters(),
      search: prev.search,
      sortDirection: prev.sortDirection,
    }));
  }, []);

  const removeChip = useCallback((chip: MailFilterChip) => {
    setFilters((prev) => removeFilterChip(prev, chip));
  }, []);

  const query = useMemo(() => buildMailListQuery(filters), [filters]);
  const activeGroups = useMemo(() => activeFilterGroups(filters), [filters]);

  return {
    filters,
    query,
    activeGroups,
    activeCount: activeGroups.length,
    hasSearch: filters.search.trim().length > 0,
    sortDirection: filters.sortDirection,
    setSearch,
    setPeriod,
    setCustomRange,
    toggleAccountingObject,
    toggleWithoutAccountingObject,
    toggleDeliveryMethod,
    toggleWithoutDeliveryMethod,
    toggleResponsible,
    setCounterparty,
    cycleAttachments,
    setAttachments,
    toggleHasRelations,
    toggleSortDirection,
    removeChip,
    resetGroup,
    resetAll,
  };
}

export type { MailFilterChip, MailFilterGroup };
