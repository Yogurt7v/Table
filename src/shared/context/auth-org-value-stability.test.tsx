import type { ReactNode } from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from './AuthContext';
import { OrgProvider, useOrg } from './OrgContext';

vi.mock('@/api/client', () => ({
  pb: {
    authStore: {
      token: '',
      model: null,
      onChange: () => () => {},
      clear: () => {},
    },
    collection: () => ({
      authWithPassword: async () => ({ record: null }),
    }),
  },
}));

const data = vi.hoisted(() => ({
  organizations: [{ id: 'org1', name: 'Организация', color: '#228be6' }],
  orgUsers: [] as unknown[],
}));

vi.mock('@/features/admin/hooks/useOrganizations', () => ({
  useOrganizations: () => ({ data: data.organizations, isLoading: false }),
}));

vi.mock('@/features/admin/hooks/useOrganizationUsers', () => ({
  useOrganizationUsers: () => ({ data: data.orgUsers }),
}));

const values: unknown[] = [];

function capture<T>(value: T): T {
  values.push(value);
  return value;
}

function OrgProbe() {
  capture(useOrg());
  return null;
}

function AuthProbe() {
  capture(useAuth());
  return null;
}

function orgTree() {
  return (
    <MemoryRouter initialEntries={['/']}>
      <AuthProvider>
        <OrgProvider>
          <OrgProbe />
        </OrgProvider>
      </AuthProvider>
    </MemoryRouter>
  );
}

function authTree(): ReactNode {
  return (
    <MemoryRouter initialEntries={['/']}>
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    </MemoryRouter>
  );
}

function expectStableValue(tree: () => ReactNode) {
  const view = render(tree());
  const before = values.at(-1);

  view.rerender(tree());

  expect(values.at(-1)).toBe(before);
}

describe('стабильность значения контекстов Auth и Org', () => {
  beforeEach(() => {
    values.length = 0;
    localStorage.clear();
    localStorage.setItem('currentOrgId', 'org1');
  });

  it('OrgProvider сохраняет ссылку на value при повторном рендере', () => {
    expectStableValue(orgTree);
  });

  it('AuthProvider сохраняет ссылку на value при повторном рендере', () => {
    expectStableValue(authTree);
  });
});
