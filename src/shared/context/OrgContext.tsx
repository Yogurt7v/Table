import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import { useOrganizations } from '@/features/admin/hooks/useOrganizations';
import { useOrganizationUsers } from '@/features/admin/hooks/useOrganizationUsers';
import { useCurrentOrgUser } from '@/shared/hooks/useCurrentOrgUser';
import { useAuth } from '@/shared/context/AuthContext';
import type { IOrganization } from '@/shared/types';

interface OrgContextValue {
  currentOrgId: string;
  setCurrentOrgId: (id: string) => void;
  currentOrg: IOrganization | undefined;
  organizations: IOrganization[];
  organizationsLoading: boolean;
  hiddenOrgsRevealed: boolean;
  revealHiddenOrgs: () => void;
}

const OrgContext = createContext<OrgContextValue | null>(null);

const STORAGE_KEY = 'currentOrgId';
const REVEAL_DURATION_MS = 30_000;

export function OrgProvider({ children }: { children: ReactNode }) {
  const [currentOrgId, setCurrentOrgIdState] = useState<string>(
    () => localStorage.getItem(STORAGE_KEY) || '',
  );
  const [hiddenOrgsRevealed, setHiddenOrgsRevealed] = useState(false);
  const revealTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setCurrentOrgId = useCallback((id: string) => {
    setCurrentOrgIdState(id);
    localStorage.setItem(STORAGE_KEY, id);
  }, []);

  const revealHiddenOrgs = useCallback(() => {
    setHiddenOrgsRevealed(true);
    if (revealTimeoutRef.current !== null) clearTimeout(revealTimeoutRef.current);
    revealTimeoutRef.current = setTimeout(() => {
      revealTimeoutRef.current = null;
      setHiddenOrgsRevealed(false);
    }, REVEAL_DURATION_MS);
  }, []);

  useEffect(
    () => () => {
      if (revealTimeoutRef.current !== null) clearTimeout(revealTimeoutRef.current);
    },
    [],
  );

  const { user } = useAuth();
  const { data: allOrganizations = [], isLoading: organizationsLoading } = useOrganizations();
  const { data: orgUsers } = useOrganizationUsers();

  const isAdmin = useCurrentOrgUser(currentOrgId)?.role === 'admin';

  const organizations = useMemo(() => {
    if (!user || !orgUsers) return allOrganizations.filter((org) => !org.hidden);
    const userOrgIds = new Set(
      orgUsers.filter((ou) => ou.user_id === user.id).map((ou) => ou.organization_id),
    );
    return allOrganizations.filter(
      (org) => userOrgIds.has(org.id) && (!org.hidden || (isAdmin && hiddenOrgsRevealed)),
    );
  }, [allOrganizations, user, orgUsers, isAdmin, hiddenOrgsRevealed]);

  useEffect(() => {
    if (!currentOrgId && organizations.length > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCurrentOrgId(organizations[0]!.id);
    }
  }, [organizations, currentOrgId, setCurrentOrgId]);

  useEffect(() => {
    if (
      currentOrgId &&
      organizations.length > 0 &&
      !organizations.some((o) => o.id === currentOrgId)
    ) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCurrentOrgId(organizations[0]!.id);
    }
  }, [currentOrgId, organizations, setCurrentOrgId]);

  const currentOrg = organizations.find((o) => o.id === currentOrgId);

  const value = useMemo(
    () => ({
      currentOrgId,
      setCurrentOrgId,
      currentOrg,
      organizations,
      organizationsLoading,
      hiddenOrgsRevealed,
      revealHiddenOrgs,
    }),
    [
      currentOrgId,
      setCurrentOrgId,
      currentOrg,
      organizations,
      organizationsLoading,
      hiddenOrgsRevealed,
      revealHiddenOrgs,
    ],
  );

  return <OrgContext.Provider value={value}>{children}</OrgContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useOrg() {
  const ctx = useContext(OrgContext);
  if (!ctx) throw new Error('useOrg must be used within OrgProvider');
  return ctx;
}
