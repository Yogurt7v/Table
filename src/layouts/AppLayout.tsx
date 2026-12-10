import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  AppShell,
  Group,
  Text,
  Select,
  Anchor,
  ActionIcon,
  Box,
  Stack,
  Tooltip,
  Collapse,
} from '@mantine/core';
import { IconHome, IconChevronUp, IconSettings, IconLogout } from '@tabler/icons-react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '@/shared/context/AuthContext';
import { useOrg } from '@/shared/context/OrgContext';
import { useCurrentUserRole } from '@/shared/hooks/useCurrentUserRole';
import { DatePinnedProvider, useDatePinned } from '@/shared/context/DatePinnedContext';
import { useSearch } from '@/shared/context/SearchContext';
import { InvoiceSearch } from '@/features/invoices/ui/invoice-search/InvoiceSearch';
import { NotificationsBell } from '@/features/notifications/NotificationsBell';
import { MainDatePicker } from '@/shared/components/MainDatePicker';
import { OfflineGate } from '@/shared/components/OfflineGate';

export function AppLayout() {
  return (
    <DatePinnedProvider>
      <AppLayoutContent />
    </DatePinnedProvider>
  );
}

function AppLayoutContent() {
  const { user, logout } = useAuth();
  const { currentOrgId, setCurrentOrgId, organizations, currentOrg } = useOrg();
  const currentRole = useCurrentUserRole(currentOrgId);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const { pinned } = useDatePinned();
  const { searchText } = useSearch();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 200);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isHomePage = pathname === '/';
  const isMailPage = pathname === '/mail';
  const isDocsName = pathname === '/docs';
  // Режим «Наверх» нужен страницам с длинными списками; в админке кнопка остаётся переходом на главную.
  const showScrollUp = scrolled && (isHomePage || isMailPage || isDocsName);

  useEffect(() => {
    if (currentOrg?.color) {
      document.body.style.setProperty('--org-color', currentOrg.color);
    }
  }, [currentOrg]);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const handleHomeClick = () => {
    if (showScrollUp || isHomePage) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    } else {
      navigate('/');
    }
  };

  return (
    <AppShell header={{ height: { base: pinned ? 132 : 88, sm: 56 } }} padding="md">
      <AppShell.Header
        style={{
          borderBottom: '3px solid var(--org-color, #228be6)',
          boxShadow: '0 3px 10px color-mix(in srgb, var(--org-color, #228be6) 35%, transparent)',
        }}
      >
        {/* Mobile layout */}
        <Box hiddenFrom="sm" h="100%" px="md">
          <Stack h="100%" gap={4} justify="center">
            <Group justify="space-between" wrap="nowrap">
              <Group gap={4} wrap="nowrap" style={{ flex: 1, minWidth: 0 }}>
                <Tooltip label={showScrollUp ? 'Наверх' : 'На главную'}>
                  <ActionIcon
                    variant="subtle"
                    color="gray"
                    size="lg"
                    aria-label={showScrollUp ? 'Наверх' : 'На главную'}
                    onClick={handleHomeClick}
                    style={{ position: 'relative' }}
                  >
                    <span
                      style={{
                        opacity: showScrollUp ? 0 : 1,
                        transition: 'opacity 0.2s',
                        position: 'absolute',
                      }}
                    >
                      <IconHome size={22} />
                    </span>
                    <span
                      style={{
                        opacity: showScrollUp ? 1 : 0,
                        transition: 'opacity 0.2s',
                        position: 'absolute',
                      }}
                    >
                      <IconChevronUp size={22} />
                    </span>
                  </ActionIcon>
                </Tooltip>
                <Select
                  data={organizations.map((o) => ({ value: o.id, label: o.name, color: o.color }))}
                  value={currentOrgId || null}
                  onChange={(v) => v && setCurrentOrgId(v)}
                  placeholder="Выберите организацию"
                  clearable={false}
                  size="sm"
                  style={{ flex: 1, minWidth: 0 }}
                  leftSection={
                    currentOrg ? (
                      <div
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: '50%',
                          backgroundColor: currentOrg.color,
                        }}
                      />
                    ) : undefined
                  }
                  leftSectionPointerEvents="none"
                  renderOption={({ option }) => (
                    <Group gap="xs">
                      <div
                        style={{
                          width: 12,
                          height: 12,
                          borderRadius: '50%',
                          backgroundColor: (option as { color?: unknown }).color as string,
                        }}
                      />
                      <Text>{option.label}</Text>
                    </Group>
                  )}
                />
              </Group>
              <Group gap={4} wrap="nowrap">
                {currentOrgId &&
                  (currentRole === 'admin' ||
                    currentRole === 'moderator' ||
                    currentRole === 'user') && <NotificationsBell />}
                {currentOrgId && (currentRole === 'admin' || currentRole === 'moderator') && (
                  <Tooltip label="Панель администратора">
                    <ActionIcon
                      variant="subtle"
                      color="gray"
                      aria-label="Панель администратора"
                      onClick={() => navigate('/admin')}
                    >
                      <IconSettings size={22} />
                    </ActionIcon>
                  </Tooltip>
                )}
                <Tooltip label="Выйти">
                  <ActionIcon
                    variant="subtle"
                    color="gray"
                    aria-label="Выйти"
                    onClick={handleLogout}
                  >
                    <IconLogout size={22} />
                  </ActionIcon>
                </Tooltip>
              </Group>
            </Group>
            {!isMailPage && !isDocsName && <InvoiceSearch stretch />}
            <Collapse in={pinned} transitionDuration={200}>
              <Box className="date-pinned-row" py={2}>
                <MainDatePicker variant="header" />
              </Box>
            </Collapse>
          </Stack>
        </Box>

        {/* Desktop layout */}
        <Box visibleFrom="sm" h="100%" px="md">
          <Group h="100%" justify="space-between">
            <Group>
              <Tooltip label={showScrollUp ? 'Наверх' : 'На главную'}>
                <ActionIcon
                  variant="subtle"
                  color="gray"
                  size="lg"
                  aria-label={showScrollUp ? 'Наверх' : 'На главную'}
                  onClick={handleHomeClick}
                  style={{ position: 'relative' }}
                >
                  <span
                    style={{
                      opacity: showScrollUp ? 0 : 1,
                      transition: 'opacity 0.2s',
                      position: 'absolute',
                    }}
                  >
                    <IconHome size={22} />
                  </span>
                  <span
                    style={{
                      opacity: showScrollUp ? 1 : 0,
                      transition: 'opacity 0.2s',
                      position: 'absolute',
                    }}
                  >
                    <IconChevronUp size={22} />
                  </span>
                </ActionIcon>
              </Tooltip>
              <Select
                data={organizations.map((o) => ({ value: o.id, label: o.name, color: o.color }))}
                value={currentOrgId || null}
                onChange={(v) => v && setCurrentOrgId(v)}
                placeholder="Выберите организацию"
                w={280}
                clearable={false}
                size="sm"
                leftSection={
                  currentOrg ? (
                    <div
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        backgroundColor: currentOrg.color,
                      }}
                    />
                  ) : undefined
                }
                leftSectionPointerEvents="none"
                renderOption={({ option }) => (
                  <Group gap="xs">
                    <div
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: '50%',
                        backgroundColor: (option as { color?: unknown }).color as string,
                      }}
                    />
                    <Text>{option.label}</Text>
                  </Group>
                )}
              />
              {!isMailPage && !isDocsName && <InvoiceSearch />}
            </Group>
            <Group>
              {currentOrgId &&
                (currentRole === 'admin' ||
                  currentRole === 'moderator' ||
                  currentRole === 'user') && <NotificationsBell />}
              {currentOrgId && (currentRole === 'admin' || currentRole === 'moderator') && (
                <Anchor
                  size="sm"
                  component={Link}
                  to="/admin"
                  onClick={(event) => {
                    event.preventDefault();
                    navigate('/admin');
                  }}
                >
                  Панель администратора
                </Anchor>
              )}
              <Text size="sm">{user?.name || user?.login || 'Пользователь'}</Text>
              <Anchor size="sm" component="button" type="button" onClick={handleLogout}>
                Выйти
              </Anchor>
            </Group>
          </Group>
        </Box>

        {/* Desktop pinned date overlay.
            Скрытый оверлей не рендерим: `opacity: 0` всё равно перехватывал бы
            указатель и фокус клавиатуры, перекрывая реальные контролы шапки. */}
        {pinned && (
          <Box
            visibleFrom="sm"
            className={`date-pinned-overlay date-pinned-overlay--visible${searchText ? ' date-pinned-overlay--shifted' : ''}`}
          >
            <div className="date-pinned-overlay__pill">
              <MainDatePicker variant="header" />
            </div>
          </Box>
        )}
      </AppShell.Header>
      <AppShell.Main>
        <OfflineGate>
          <Outlet />
        </OfflineGate>
      </AppShell.Main>
    </AppShell>
  );
}
