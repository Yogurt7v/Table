import { useState } from 'react';
import { ActionIcon, Anchor, Container, Group, Tabs, Text, Title } from '@mantine/core';
import { IconHistory } from '@tabler/icons-react';
import { BreadcrumbsNav } from '@/shared/components/BreadcrumbsNav';
import { useOrg } from '@/shared/context/OrgContext';
import { useUsers, useDeleteUser } from '@/features/admin/hooks/useUsers';
import { useUpdateOrganizationVisibility } from '@/features/admin/hooks/useOrganizations';
import { useOrganizationUsers } from '@/features/admin/hooks/useOrganizationUsers';
import { useCurrentOrgUser } from '@/shared/hooks/useCurrentOrgUser';
import { useCurrentUserRole } from '@/shared/hooks/useCurrentUserRole';
import { useAuth } from '@/shared/context/AuthContext';
import { useMailPermissions } from '@/shared/hooks/useMailPermissions';
import { OrganizationAdminTable } from '@/features/admin/ui/organization-admin-table/OrganizationAdminTable';
import { UserAdminTable } from '@/features/admin/ui/user-admin-table/UserAdminTable';
import { DeletedInvoicesSection } from '@/features/admin/ui/deleted-invoices-section/DeletedInvoicesSection';
import { DeletedMailsSection } from '@/features/admin/ui/deleted-mails-section/DeletedMailsSection';
import { DeletedDocumentsSection } from '@/features/admin/ui/deleted-documents-section/DeletedDocumentsSection';
import type { OrgDeleteStats } from '@/features/admin/ui/org-modals/DeleteOrgModal';
import { AdminUserModals } from '@/features/admin/ui/admin-page/AdminUserModals';
import { AdminOrgModals } from '@/features/admin/ui/admin-page/AdminOrgModals';
import { ChangelogModal } from '@/features/admin/ui/changelog-modal/ChangelogModal';
import { useAdminPageData } from '@/features/admin/ui/admin-page/useAdminPageData';
import { useAdminPageTabs } from '@/features/admin/ui/admin-page/useAdminPageTabs';
import { useAdminPageOrgs } from '@/features/admin/ui/admin-page/useAdminPageOrgs';
import type { AdminUserTarget } from '@/features/admin/ui/admin-page/admin-page-types';
import type { IUser } from '@/shared/types';
import { ORG_COLOR_NAME } from '@/shared/utils/org-colors';

/**
 * Страница администрирования: организации, пользователи и архивы.
 * Здесь только композиция: данные даёт `useAdminPageData`, вкладки и параметры
 * адреса — `useAdminPageTabs`, действия с организациями — `useAdminPageOrgs`,
 * модальные окна — `AdminUserModals`, `AdminOrgModals` и `ChangelogModal`.
 *
 * Вкладку архива писем гейтит почтовый флаг, а не строка роли: у `deleted_*`
 * пустой `listRule`, и скрыть вкладку — единственная клиентская проверка.
 */
export function AdminPage() {
  const { organizations, currentOrgId, hiddenOrgsRevealed, revealHiddenOrgs } = useOrg();
  const { data: users } = useUsers();
  const { data: orgUsers } = useOrganizationUsers();
  const deleteUser = useDeleteUser();
  const toggleOrgVisibility = useUpdateOrganizationVisibility();
  const { user: currentUser } = useAuth();
  const currentRole = useCurrentUserRole(currentOrgId);
  const mailPermissions = useMailPermissions(currentOrgId);
  const canViewMailArchive = mailPermissions.canViewArchive;

  const orgs = useAdminPageOrgs({ organizations });
  const tabs = useAdminPageTabs({ canViewMailArchive });

  const [createOpened, setCreateOpened] = useState(false);
  const [editUserTarget, setEditUserTarget] = useState<IUser | null>(null);
  const [deleteUserTarget, setDeleteUserTarget] = useState<AdminUserTarget | null>(null);
  const [changelogOpened, setChangelogOpened] = useState(false);

  const data = useAdminPageData({
    editOrgId: orgs.editOrgId,
    deleteOrgTarget: orgs.deleteOrgTarget,
    deleteUserTarget,
    orgUsers,
    organizations,
  });

  const isRestricted = !!(currentOrgId && currentRole !== 'admin' && currentRole !== 'moderator');
  const canEditUsers = currentRole === 'admin' || currentRole === 'moderator';
  const canViewChangelog = currentRole === 'admin' || currentRole === 'moderator';
  const canDeleteUsers = currentRole === 'admin';
  const canManageMailPermissions = currentRole === 'admin' || currentRole === 'moderator';
  const isAdmin = currentRole === 'admin';
  const canDelete = isAdmin;
  const editOrgRole = useCurrentOrgUser(orgs.editOrgId)?.role;
  const canEditAccountingObjects = editOrgRole === 'admin' || editOrgRole === 'moderator';

  /** Счётчики удаляемой организации: счета, объекты, банковские счета и участники. */
  const deleteOrgTarget = orgs.deleteOrgTarget;
  const deleteOrgStats: OrgDeleteStats | undefined = deleteOrgTarget
    ? {
        invoicesCount: data.deleteOrgInvoicesCount ?? null,
        objectsCount: (data.objectsByOrg[deleteOrgTarget.id] ?? []).length,
        accountsCount: (data.accountsByOrg[deleteOrgTarget.id] ?? []).length,
        membersCount: (orgUsers ?? []).filter(
          (membership) => membership.organization_id === deleteOrgTarget.id,
        ).length,
      }
    : undefined;

  if (isRestricted) {
    return (
      <Container py="xl">
        <Title order={3} ta="center" c="red">
          Доступ запрещён
        </Title>
        <Text ta="center" mt="sm">
          У вас нет прав для просмотра этой страницы.
        </Text>
      </Container>
    );
  }

  return (
    <Container
      size="xl"
      py="md"
      mih="calc(100dvh - var(--app-shell-header-height, 0px) - 2 * var(--app-shell-padding, 0px))"
      style={{ display: 'flex', flexDirection: 'column' }}
    >
      {/* Заголовок страницы: хлебные крошки и название */}
      <Group justify="space-between" mb="lg">
        <BreadcrumbsNav />
        <Title order={3}>Администрирование</Title>
      </Group>

      {/* Вкладки администрирования: организации, пользователи и архивы */}
      <Tabs value={tabs.activeTab} onChange={tabs.handleTabChange}>
        <Tabs.List>
          <Tabs.Tab value="organizations">Организации</Tabs.Tab>
          <Tabs.Tab value="users">Пользователи</Tabs.Tab>
          <Tabs.Tab value="archive">Архив счетов</Tabs.Tab>
          <Tabs.Tab value="documents-archive">Архив документов</Tabs.Tab>
          {canViewMailArchive && <Tabs.Tab value="mail-archive">Архив писем</Tabs.Tab>}
        </Tabs.List>

        <Tabs.Panel value="organizations" pt="md">
          <OrganizationAdminTable
            organizations={organizations}
            accountsByOrg={data.accountsByOrg}
            objectsByOrg={data.objectsByOrg}
            colorName={ORG_COLOR_NAME}
            canDelete={canDelete}
            isAdmin={isAdmin}
            hiddenOrgsRevealed={hiddenOrgsRevealed}
            onRevealHiddenOrgs={revealHiddenOrgs}
            onToggleVisibility={(orgId, hidden) =>
              toggleOrgVisibility.mutate(
                { id: orgId, hidden },
                {
                  onSuccess: () => {
                    window.location.reload();
                  },
                },
              )
            }
            onAdd={() => orgs.setShowOrgForm(true)}
            onEdit={orgs.openEditOrg}
            onDelete={(org) => orgs.setDeleteOrgTarget({ id: org.id, name: org.name })}
          />
        </Tabs.Panel>

        <Tabs.Panel value="users" pt="md">
          <UserAdminTable
            users={users}
            orgUsers={orgUsers}
            currentUserId={currentUser?.id}
            accessibleOrgIds={organizations.map((org) => org.id)}
            canEdit={canEditUsers}
            canDelete={canDeleteUsers}
            canManageMailPermissions={canManageMailPermissions}
            onAdd={() => setCreateOpened(true)}
            onEdit={(user) => setEditUserTarget(user)}
            onDelete={(target) => setDeleteUserTarget(target)}
          />
        </Tabs.Panel>

        <Tabs.Panel value="archive" pt="md">
          {currentOrgId && (
            <DeletedInvoicesSection
              orgId={currentOrgId}
              highlightInvoiceId={tabs.highlightDeletedId}
              onHighlightConsumed={tabs.clearHighlightParam}
            />
          )}
        </Tabs.Panel>

        <Tabs.Panel value="documents-archive" pt="md">
          {currentOrgId && (
            <DeletedDocumentsSection
              orgId={currentOrgId}
              highlightDocumentId={
                tabs.activeTab === 'documents-archive' ? tabs.highlightDeletedId : null
              }
              onHighlightConsumed={tabs.clearHighlightParam}
            />
          )}
        </Tabs.Panel>

        {canViewMailArchive && (
          <Tabs.Panel value="mail-archive" pt="md">
            {currentOrgId && <DeletedMailsSection orgId={currentOrgId} />}
          </Tabs.Panel>
        )}
      </Tabs>

      {/* Подвал страницы: копирайт и кнопка просмотра изменений */}
      <Group justify="center" gap="xs" mt="auto" pt="xl" wrap="nowrap">
        <Text size="sm" c="dimmed" ta="center">
          © {new Date().getFullYear()} Реестры счетов ·{' '}
          <Anchor href="https://github.com/Yogurt7v/Table" target="_blank" rel="noreferrer">
            Исходный код
          </Anchor>
        </Text>
        {canViewChangelog && (
          <ActionIcon
            variant="light"
            aria-label="Что нового"
            title="Что нового"
            onClick={() => setChangelogOpened(true)}
          >
            <IconHistory size={16} stroke={1.8} />
          </ActionIcon>
        )}
      </Group>

      {/* Модальные окна пользователей: создание, редактирование, удаление */}
      <AdminUserModals
        createOpened={createOpened}
        onCloseCreate={() => setCreateOpened(false)}
        editUser={editUserTarget}
        onCloseEdit={() => setEditUserTarget(null)}
        deleteTarget={deleteUserTarget}
        deleteConsequences={data.deleteUserConsequences}
        deletePending={deleteUser.isPending}
        onCloseDelete={() => setDeleteUserTarget(null)}
        onConfirmDelete={() => {
          if (deleteUserTarget) {
            deleteUser.mutate(deleteUserTarget.id);
          }
          setDeleteUserTarget(null);
        }}
      />

      {/* Модальные окна организаций: создание, редактирование, удаление */}
      <AdminOrgModals
        create={{
          opened: orgs.showOrgForm,
          onClose: () => orgs.setShowOrgForm(false),
          onSave: orgs.handleCreateOrg,
        }}
        edit={{
          org: orgs.editOrg,
          orgId: orgs.editOrgId,
          name: orgs.editName,
          color: orgs.editColor,
          accounts: data.editAccounts,
          objects: data.editObjects,
          canEditObjects: canEditAccountingObjects,
          pending: orgs.updatePending,
          onClose: orgs.closeEditOrg,
          onNameChange: orgs.setEditName,
          onColorChange: orgs.setEditColor,
          onSave: orgs.handleSaveOrg,
        }}
        remove={{
          target: orgs.deleteOrgTarget,
          pending: orgs.deletePending,
          stats: deleteOrgStats,
          onClose: () => orgs.setDeleteOrgTarget(null),
          onConfirm: orgs.confirmDeleteOrg,
        }}
      />

      {/* Окно «Что нового»: читает changelog.txt только после нажатия кнопки */}
      <ChangelogModal opened={changelogOpened} onClose={() => setChangelogOpened(false)} />
    </Container>
  );
}
