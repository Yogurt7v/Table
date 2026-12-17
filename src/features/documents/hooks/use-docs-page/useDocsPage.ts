import { useEffect, useMemo, useRef, useState } from 'react';
import { useDebouncedValue } from '@mantine/hooks';
import { useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { pb } from '@/api/client';
import type { DocumentColumnId, IDocument, IInvoice } from '@/shared/types';
import { useAuth } from '@/shared/context/AuthContext';
import { useOrg } from '@/shared/context/OrgContext';
import { useCurrentUserRole } from '@/shared/hooks/useCurrentUserRole';
import { useAccessibleObjects } from '@/features/accounts/hooks/useAccessibleObjects';
import { useAccountingObjects } from '@/features/accounts/hooks/useAccountingObjects';
import { useOrganizationUsers } from '@/features/admin/hooks/useOrganizationUsers';
import { useUserMap } from '@/features/admin/hooks/useUserMap';
import { useUsers } from '@/features/admin/hooks/useUsers';
import { useDocumentPermissions } from '@/features/documents/hooks/useDocumentPermissions';
import { useOrgCounterparties } from '@/features/mail/hooks/useOrgCounterparties';
import {
  useAllDocumentComments,
  useAllDocumentFiles,
  useDocumentCommentSearch,
  useDocuments,
} from '@/features/documents/hooks/useDocuments';
import { useDocumentsRealtime } from '@/features/documents/hooks/useDocumentsRealtime';
import {
  loadDocumentColumnSizing,
  loadDocumentColumns,
  saveDocumentColumnSizing,
  type DocumentColumnSizing,
} from '@/features/documents/model/document-columns';
import { dateKeyToLocalDate, localDateToDateKey } from '@/features/mail/model/mail-date';
import { readLocalStorage, writeLocalStorage } from '@/shared/utils/local-storage';
import {
  DOCUMENT_FILTERS_STORAGE_KEY,
  PAGE_SIZE_OPTIONS,
  PAGE_SIZE_STORAGE_KEY,
  type DocumentStatusFilter,
  type StoredDocumentFilters,
} from './docs-page-types';
import { useCollapsedDocumentObjects } from './useCollapsedDocumentObjects';
import { useDocsPageDerived } from './useDocsPageDerived';
import { useDocsPageHighlight } from './useDocsPageHighlight';
import { useDocsPageLocationFocus } from './useDocsPageLocationFocus';

/** Хук-контроллер страницы документов: данные, фильтры, состояние таблицы и модалок. */
export function useDocsPage() {
  const { currentOrgId, currentOrg, organizationsLoading } = useOrg();
  const { user } = useAuth();
  const role = useCurrentUserRole(currentOrgId);
  const documentPermissions = useDocumentPermissions(currentOrgId);
  const location = useLocation();
  const allObjectsQuery = useAccountingObjects(currentOrgId);
  const accessibleObjects = useAccessibleObjects(currentOrgId);
  const { data: orgUsers } = useOrganizationUsers();
  const userMap = useUserMap();
  const usersQuery = useUsers();
  const { counterpartyOptions } = useOrgCounterparties(currentOrgId);

  const documentsQuery = useDocuments(currentOrgId, role, user?.id);
  const filesQuery = useAllDocumentFiles(currentOrgId);
  const commentsQuery = useAllDocumentComments(currentOrgId);

  // Изменения других пользователей (файлы, статусы, новые документы) приходят
  // по realtime и сбрасывают кэш домена; без подписки таблица жила до перезагрузки.
  useDocumentsRealtime(currentOrgId, !!role && role !== 'guest' && documentPermissions.canView);

  const invoiceDatesQuery = useQuery({
    queryKey: ['invoiceDates', currentOrgId],
    queryFn: async () => {
      const list = await pb.collection('invoices').getFullList<IInvoice>({
        filter: `organization_id = "${currentOrgId}"`,
        fields: 'id,date',
        skipTotal: true,
      });
      const map: Record<string, string> = {};
      for (const invoice of list) {
        if (invoice.id && invoice.date) map[invoice.id] = invoice.date.slice(0, 10);
      }
      return map;
    },
    enabled: !!currentOrgId,
    staleTime: 5 * 60_000,
  });
  const invoiceDateById = useMemo(() => invoiceDatesQuery.data ?? {}, [invoiceDatesQuery.data]);

  const storedFilters = useMemo(
    () => readLocalStorage<StoredDocumentFilters>(DOCUMENT_FILTERS_STORAGE_KEY),
    [],
  );

  const SEARCH_MIN_LENGTH = 3;
  const [search, setSearch] = useState(storedFilters?.search ?? '');
  const [debouncedSearch] = useDebouncedValue(search, 400);
  const effectiveDebouncedSearch =
    debouncedSearch.trim().length >= SEARCH_MIN_LENGTH ? debouncedSearch : '';
  const [statusFilter, setStatusFilter] = useState<DocumentStatusFilter | null>(
    storedFilters?.statusFilter ?? null,
  );
  const [sortOrder, setSortOrder] = useState<'new' | 'old' | null>(
    storedFilters?.sortOrder ?? null,
  );
  const [filterObjectIds, setFilterObjectIds] = useState<string[]>(
    Array.isArray(storedFilters?.filterObjectIds) ? storedFilters.filterObjectIds : [],
  );
  const [filterPaymentDate, setFilterPaymentDate] = useState<string | null>(null);
  const [filterCounterparty, setFilterCounterparty] = useState(
    storedFilters?.filterCounterparty ?? '',
  );
  const [filterResponsibleIds, setFilterResponsibleIds] = useState<string[]>(
    Array.isArray(storedFilters?.filterResponsibleIds) ? storedFilters.filterResponsibleIds : [],
  );
  const [paymentDateRange, setPaymentDateRange] = useState<[Date | null, Date | null]>([
    dateKeyToLocalDate(storedFilters?.paymentDateRange?.[0] ?? null),
    dateKeyToLocalDate(storedFilters?.paymentDateRange?.[1] ?? null),
  ]);
  const [invoiceDateRange, setInvoiceDateRange] = useState<[Date | null, Date | null]>([
    dateKeyToLocalDate(storedFilters?.invoiceDateRange?.[0] ?? null),
    dateKeyToLocalDate(storedFilters?.invoiceDateRange?.[1] ?? null),
  ]);
  const [pageSize, setPageSize] = useState(() => {
    const stored = localStorage.getItem(PAGE_SIZE_STORAGE_KEY);
    return stored && PAGE_SIZE_OPTIONS.includes(stored as (typeof PAGE_SIZE_OPTIONS)[number])
      ? Number(stored)
      : 15;
  });
  const [pages, setPages] = useState<Record<string, number>>({});
  const [columns, setColumns] = useState<DocumentColumnId[]>(() =>
    loadDocumentColumns(currentOrgId),
  );
  const [sizing, setSizing] = useState<DocumentColumnSizing>(() =>
    loadDocumentColumnSizing(currentOrgId),
  );
  const [columnsOpened, setColumnsOpened] = useState(false);
  const [selectedDocumentId, setSelectedDocumentId] = useState<string | null>(null);
  const [selectedTab, setSelectedTab] = useState<'document' | 'files' | 'comments' | 'history'>(
    'document',
  );
  const [manualOpened, setManualOpened] = useState(false);
  const [filterOpened, setFilterOpened] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);
  const [collapsedIds, setCollapsedIds] = useCollapsedDocumentObjects(currentOrgId);
  const [printingTarget, setPrintingTarget] = useState<null | 'all' | string>(null);
  const [printDate, setPrintDate] = useState(() => dayjs().format('YYYY-MM-DD'));

  const { highlightDocumentId, highlightRequestId, requestHighlight, resetHighlight } =
    useDocsPageHighlight();

  useEffect(() => {
    // При смене организации сбрасываем настройки таблицы и локальное состояние страницы.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setColumns(loadDocumentColumns(currentOrgId));
    setSizing(loadDocumentColumnSizing(currentOrgId));
    setPages({});
    setSelectedDocumentId(null);
    resetHighlight();
  }, [currentOrgId, resetHighlight]);

  useEffect(() => {
    const payload: StoredDocumentFilters = {
      search,
      statusFilter,
      sortOrder,
      filterObjectIds,
      filterCounterparty,
      filterResponsibleIds,
      paymentDateRange: [
        localDateToDateKey(paymentDateRange[0]),
        localDateToDateKey(paymentDateRange[1]),
      ],
      invoiceDateRange: [
        localDateToDateKey(invoiceDateRange[0]),
        localDateToDateKey(invoiceDateRange[1]),
      ],
    };
    writeLocalStorage(DOCUMENT_FILTERS_STORAGE_KEY, payload);
  }, [
    search,
    statusFilter,
    sortOrder,
    filterObjectIds,
    filterCounterparty,
    filterResponsibleIds,
    paymentDateRange,
    invoiceDateRange,
  ]);

  useDocsPageLocationFocus({
    location,
    documents: documentsQuery.data,
    isDocumentsLoaded: documentsQuery.isSuccess,
    pageSize,
    sortOrder,
    setSearch,
    setStatusFilter,
    setFilterObjectIds,
    setFilterPaymentDate,
    setFilterCounterparty,
    setFilterResponsibleIds,
    setPaymentDateRange,
    setInvoiceDateRange,
    setPages,
    setCollapsedIds,
    requestHighlight,
  });

  useEffect(() => {
    saveDocumentColumnSizing(currentOrgId, sizing);
  }, [currentOrgId, sizing]);

  useEffect(() => {
    localStorage.setItem(PAGE_SIZE_STORAGE_KEY, String(pageSize));
  }, [pageSize]);

  const commentSearchQuery = useDocumentCommentSearch(
    currentOrgId,
    effectiveDebouncedSearch,
    effectiveDebouncedSearch.trim().length >= SEARCH_MIN_LENGTH,
  );
  const matchingCommentIds = useMemo(
    () => new Set(commentSearchQuery.data ?? []),
    [commentSearchQuery.data],
  );

  const responsibleOptions = useMemo(() => {
    if (!orgUsers || !currentOrgId) return [];
    const byId = new Map<string, string>();
    for (const membership of orgUsers) {
      if (membership.organization_id !== currentOrgId) continue;
      const user = userMap.get(membership.user_id);
      const name = user?.name || user?.login || membership.user_id;
      if (!byId.has(membership.user_id)) byId.set(membership.user_id, name);
    }
    return [...byId.entries()]
      .map(([id, name]) => ({ value: id, label: name }))
      .sort((a, b) => a.label.localeCompare(b.label, 'ru'));
  }, [orgUsers, userMap, currentOrgId]);

  const {
    objects,
    objectOptions,
    activeFilterCount,
    resetFilters,
    filesByDocument,
    commentsByDocument,
    visibleDocuments,
    unconfirmedCount,
    groups,
  } = useDocsPageDerived({
    currentOrgId,
    accessibleObjects,
    documentsData: documentsQuery.data,
    filesData: filesQuery.data,
    commentsData: commentsQuery.data,
    debouncedSearch: effectiveDebouncedSearch,
    filterCounterparty,
    filterResponsibleIds,
    matchingCommentIds,
    statusFilter,
    filterObjectIds,
    filterPaymentDate,
    paymentDateRange,
    invoiceDateRange,
    invoiceDateById,
    sortOrder,
    pageSize,
    pages,
    setStatusFilter,
    setSortOrder,
    setFilterObjectIds,
    setFilterPaymentDate,
    setFilterCounterparty,
    setFilterResponsibleIds,
    setPaymentDateRange,
    setInvoiceDateRange,
    setPages,
  });

  /** Очищает поиск и сбрасывает пагинацию по объектам. */
  const handleClearSearch = () => {
    setSearch('');
    setPages({});
  };

  /** Открывает карточку документа на выбранной вкладке. */
  const handleOpenDocument = (
    document: IDocument,
    tab: 'document' | 'files' | 'comments' | 'history' = 'document',
  ) => {
    setSelectedDocumentId(document.id);
    setSelectedTab(tab);
  };

  /** Переключает свёрнутость одной группы объектов. */
  const toggleCollapse = (objectId: string) => {
    setCollapsedIds((current) => {
      const next = new Set(current);
      if (next.has(objectId)) next.delete(objectId);
      else next.add(objectId);
      return next;
    });
  };

  /** Сворачивает или разворачивает все группы объектов. */
  const toggleCollapseAll = () => {
    setCollapsedIds((current) => {
      if (current.size === groups.length) return new Set();
      return new Set(groups.map((g) => g.objectId));
    });
  };

  const canCreate = role === 'admin' || role === 'moderator' || role === 'user';
  const isLoading = documentsQuery.isLoading || allObjectsQuery.isLoading;
  const isPrinting = printingTarget !== null;

  const handlePrint = (objectId?: string) => {
    setPrintDate(dayjs().format('YYYY-MM-DD'));
    setPrintingTarget(objectId ?? 'all');
  };

  useEffect(() => {
    if (!printingTarget) return;
    const timer = setTimeout(() => window.print(), 100);
    return () => clearTimeout(timer);
  }, [printingTarget]);

  useEffect(() => {
    const onAfterPrint = () => setPrintingTarget(null);
    window.addEventListener('afterprint', onAfterPrint);
    return () => window.removeEventListener('afterprint', onAfterPrint);
  }, []);

  return {
    currentOrgId,
    currentOrg,
    organizationsLoading,
    user,
    role,
    documentPermissions,
    usersQuery,
    counterpartyOptions,
    responsibleOptions,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    sortOrder,
    setSortOrder,
    filterObjectIds,
    setFilterObjectIds,
    filterPaymentDate,
    setFilterPaymentDate,
    filterCounterparty,
    setFilterCounterparty,
    filterResponsibleIds,
    setFilterResponsibleIds,
    paymentDateRange,
    setPaymentDateRange,
    invoiceDateRange,
    setInvoiceDateRange,
    pageSize,
    setPageSize,
    pages,
    setPages,
    columns,
    setColumns,
    sizing,
    setSizing,
    columnsOpened,
    setColumnsOpened,
    selectedDocumentId,
    setSelectedDocumentId,
    selectedTab,
    setSelectedTab,
    highlightDocumentId,
    highlightRequestId,
    manualOpened,
    setManualOpened,
    filterOpened,
    setFilterOpened,
    filterRef,
    collapsedIds,
    objects,
    objectOptions,
    activeFilterCount,
    resetFilters,
    filesByDocument,
    commentsByDocument,
    visibleDocuments,
    unconfirmedCount,
    groups,
    handleClearSearch,
    handleOpenDocument,
    toggleCollapse,
    toggleCollapseAll,
    handlePrint,
    isPrinting,
    printingTarget,
    printDate,
    canCreate,
    isLoading,
  };
}
