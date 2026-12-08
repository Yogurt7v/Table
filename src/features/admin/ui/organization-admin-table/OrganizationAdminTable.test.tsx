import { describe, it, expect, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/mocks/test-utils';
import { OrganizationAdminTable } from './OrganizationAdminTable';
import { org1, org2, bankAcc1, bankAcc2, accObj1, accObj2 } from '@/mocks/seed';
import type { IBankAccount, IAccountingObject } from '@/shared/types';

vi.mock('@/api/client');

const accountsByOrg: Record<string, IBankAccount[]> = {
  org1: [bankAcc1, bankAcc2],
  org2: [],
};

const objectsByOrg: Record<string, IAccountingObject[]> = {
  org1: [accObj1, accObj2],
  org2: [],
};

describe('OrganizationAdminTable', () => {
  it('renders organizations with accounts and objects', () => {
    renderWithProviders(
      <OrganizationAdminTable
        organizations={[org1, org2]}
        accountsByOrg={accountsByOrg}
        objectsByOrg={objectsByOrg}
        colorName={{ '#228be6': 'Синий' }}
        canDelete
        isAdmin
        hiddenOrgsRevealed={false}
        onRevealHiddenOrgs={() => {}}
        onToggleVisibility={() => {}}
        onAdd={() => {}}
        onEdit={() => {}}
        onDelete={() => {}}
      />,
    );

    expect(screen.getByText('Организации')).toBeInTheDocument();
    expect(screen.getByText('ООО "Тест"')).toBeInTheDocument();
    expect(screen.getByText('ООО "Демо"')).toBeInTheDocument();
    expect(screen.getByText('4070281012345')).toBeInTheDocument();
    expect(screen.getByText('Основная деятельность')).toBeInTheDocument();
  });

  it('calls onAdd when add button clicked', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();

    renderWithProviders(
      <OrganizationAdminTable
        organizations={[org1]}
        accountsByOrg={accountsByOrg}
        objectsByOrg={objectsByOrg}
        colorName={{}}
        canDelete
        isAdmin
        hiddenOrgsRevealed={false}
        onRevealHiddenOrgs={() => {}}
        onToggleVisibility={() => {}}
        onAdd={onAdd}
        onEdit={() => {}}
        onDelete={() => {}}
      />,
    );

    await user.click(screen.getByText('Добавить организацию'));

    expect(onAdd).toHaveBeenCalledOnce();
  });

  describe('Скрытый переключатель видимости организации', () => {
    function pressSecret() {
      fireEvent.keyDown(window, {
        code: 'Digit1',
        key: '!',
        ctrlKey: true,
        shiftKey: true,
      });
    }

    function renderTable({
      isAdmin = true,
      hiddenOrgsRevealed = false,
      onRevealHiddenOrgs = vi.fn(),
      onToggleVisibility = vi.fn(),
      organizations = [org1, org2],
    } = {}) {
      renderWithProviders(
        <OrganizationAdminTable
          organizations={organizations}
          accountsByOrg={accountsByOrg}
          objectsByOrg={objectsByOrg}
          colorName={{}}
          canDelete
          isAdmin={isAdmin}
          hiddenOrgsRevealed={hiddenOrgsRevealed}
          onRevealHiddenOrgs={onRevealHiddenOrgs}
          onToggleVisibility={onToggleVisibility}
          onAdd={() => {}}
          onEdit={() => {}}
          onDelete={() => {}}
        />,
      );
      return { onRevealHiddenOrgs, onToggleVisibility };
    }

    it('не показывает переключатель, пока скрытые организации не раскрыты', () => {
      renderTable();

      expect(
        screen.queryByRole('button', { name: /^(Скрыть|Показать) организацию «/ }),
      ).not.toBeInTheDocument();
    });

    it('после пяти нажатий запрашивает показ скрытых организаций', () => {
      const { onRevealHiddenOrgs } = renderTable();

      pressSecret();
      pressSecret();
      pressSecret();
      pressSecret();
      expect(onRevealHiddenOrgs).not.toHaveBeenCalled();

      pressSecret();
      expect(onRevealHiddenOrgs).toHaveBeenCalledOnce();
    });

    it('показывает глазок у каждой организации, когда скрытые раскрыты', () => {
      renderTable({ hiddenOrgsRevealed: true });

      expect(
        screen.getByRole('button', { name: `Скрыть организацию «${org1.name}»` }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: `Скрыть организацию «${org2.name}»` }),
      ).toBeInTheDocument();
    });

    it('клик вызывает сокрытие организации', () => {
      const { onToggleVisibility } = renderTable({ hiddenOrgsRevealed: true });

      fireEvent.click(screen.getByRole('button', { name: `Скрыть организацию «${org1.name}»` }));

      expect(onToggleVisibility).toHaveBeenCalledWith(org1.id, true);
    });

    it('скрытая организация помечена и предлагает показать её', () => {
      const { onToggleVisibility } = renderTable({
        hiddenOrgsRevealed: true,
        organizations: [{ ...org1, hidden: true }, org2],
      });

      expect(screen.getByText('Скрыта')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: `Показать организацию «${org1.name}»` }));
      expect(onToggleVisibility).toHaveBeenCalledWith(org1.id, false);
    });

    it('не-админ не видит глазок и не может вызвать показ скрытых', () => {
      const { onRevealHiddenOrgs } = renderTable({
        isAdmin: false,
        hiddenOrgsRevealed: true,
      });

      pressSecret();
      pressSecret();
      pressSecret();

      expect(onRevealHiddenOrgs).not.toHaveBeenCalled();
      expect(
        screen.queryByRole('button', { name: /^(Скрыть|Показать) организацию «/ }),
      ).not.toBeInTheDocument();
    });
  });
});
