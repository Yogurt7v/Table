import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OrgProvider, useOrg } from './OrgContext';
import type { IOrganization } from '@/shared/types';

const data = vi.hoisted(() => ({
  organizations: [] as IOrganization[],
  orgUsers: [] as Array<{ user_id: string; organization_id: string; role: string }>,
  user: { id: 'u1' } as { id: string } | null,
}));

vi.mock('@/shared/context/AuthContext', () => ({
  useAuth: () => ({ user: data.user }),
}));

vi.mock('@/features/admin/hooks/useOrganizations', () => ({
  useOrganizations: () => ({ data: data.organizations, isLoading: false }),
}));

vi.mock('@/features/admin/hooks/useOrganizationUsers', () => ({
  useOrganizationUsers: () => ({ data: data.orgUsers }),
}));

function OrgProbe() {
  const { organizations, currentOrgId, hiddenOrgsRevealed, revealHiddenOrgs } = useOrg();
  return (
    <div>
      <span data-testid="orgs">{organizations.map((org) => org.id).join(',')}</span>
      <span data-testid="current">{currentOrgId}</span>
      <span data-testid="revealed">{String(hiddenOrgsRevealed)}</span>
      <button type="button" onClick={revealHiddenOrgs}>
        Показать скрытые
      </button>
    </div>
  );
}

function renderOrgProvider() {
  return render(
    <OrgProvider>
      <OrgProbe />
    </OrgProvider>,
  );
}

describe('OrgContext: скрытые организации', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    data.user = { id: 'u1' };
    data.organizations = [
      { id: 'org1', name: 'Первая', color: '#000000' },
      { id: 'org2', name: 'Вторая', color: '#000000', hidden: true },
    ];
    data.orgUsers = [
      { user_id: 'u1', organization_id: 'org1', role: 'admin' },
      { user_id: 'u1', organization_id: 'org2', role: 'admin' },
    ];
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('скрытая организация отсутствует в списке до введения комбинации', () => {
    renderOrgProvider();

    expect(screen.getByTestId('orgs')).toHaveTextContent('org1');
    expect(screen.getByTestId('orgs')).not.toHaveTextContent('org2');
  });

  it('админ видит скрытую организацию после revealHiddenOrgs', () => {
    renderOrgProvider();

    act(() => screen.getByRole('button', { name: 'Показать скрытые' }).click());

    expect(screen.getByTestId('orgs')).toHaveTextContent('org1,org2');
    expect(screen.getByTestId('revealed')).toHaveTextContent('true');
  });

  it('через 30 секунд скрытая организация снова исчезает из списка админа', () => {
    renderOrgProvider();
    act(() => screen.getByRole('button', { name: 'Показать скрытые' }).click());

    act(() => {
      vi.advanceTimersByTime(30_000);
    });

    expect(screen.getByTestId('orgs')).toHaveTextContent('org1');
    expect(screen.getByTestId('orgs')).not.toHaveTextContent('org2');
  });

  it('не-админ не видит скрытую организацию даже после revealHiddenOrgs', () => {
    data.orgUsers = [{ user_id: 'u1', organization_id: 'org1', role: 'user' }];
    renderOrgProvider();

    act(() => screen.getByRole('button', { name: 'Показать скрытые' }).click());

    expect(screen.getByTestId('orgs')).toHaveTextContent('org1');
    expect(screen.getByTestId('orgs')).not.toHaveTextContent('org2');
  });

  it('текущая организация переключается на первую доступную, если скрыта', () => {
    localStorage.setItem('currentOrgId', 'org2');
    renderOrgProvider();

    expect(screen.getByTestId('current')).toHaveTextContent('org1');
  });

  it('повторный reveal перезапускает таймер показа', () => {
    renderOrgProvider();
    act(() => screen.getByRole('button', { name: 'Показать скрытые' }).click());
    act(() => {
      vi.advanceTimersByTime(20_000);
    });
    act(() => screen.getByRole('button', { name: 'Показать скрытые' }).click());
    act(() => {
      vi.advanceTimersByTime(20_000);
    });

    expect(screen.getByTestId('orgs')).toHaveTextContent('org1,org2');
  });
});
