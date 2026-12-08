import { useCurrentOrgUser } from '@/shared/hooks/useCurrentOrgUser';

export function useCurrentUserRole(orgId: string) {
  const assignment = useCurrentOrgUser(orgId);
  return assignment?.role ?? null;
}
