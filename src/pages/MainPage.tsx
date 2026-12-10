import { Container, Stack, Paper, Text, Button, Center, ThemeIcon } from '@mantine/core';
import { LoadingSkeleton } from '@/shared/components/LoadingSkeleton';
import dayjs from 'dayjs';
import { useOrg } from '@/shared/context/OrgContext';
import { useAuth } from '@/shared/context/AuthContext';
import { useSearch } from '@/shared/context/SearchContext';
import { useInvoiceNavigation } from '@/shared/context/InvoiceNavigationContext';
import { useDatePinned } from '@/shared/context/DatePinnedContext';
import { useBankAccounts } from '@/features/accounts/hooks/useBankAccounts';
import { useInvoicePermissions } from '@/features/invoices/hooks/useInvoicePermissions';
import { MainDatePicker } from '@/shared/components/MainDatePicker';
import { AccountList } from '@/features/accounts/ui/account-list/AccountList';
import { InvoiceSection } from '@/features/invoices/ui/invoice-section/InvoiceSection';
import { IconDatabaseOff } from '@tabler/icons-react';

export function MainPage() {
  const { currentOrgId, organizationsLoading } = useOrg();
  const { logout } = useAuth();
  const { searchAll, setSearchAll } = useSearch();
  const { selectedDate: date } = useInvoiceNavigation();
  const { pinned, registerAnchor } = useDatePinned();
  const dateStr = dayjs(date).format('YYYY-MM-DD');
  const invoicePermissions = useInvoicePermissions(currentOrgId);

  const { data: accounts, isLoading: accountsLoading } = useBankAccounts(currentOrgId, dateStr);

  if (!currentOrgId) {
    if (organizationsLoading)
      return (
        <Center py="xl">
          <LoadingSkeleton />
        </Center>
      );
    return (
      <Container size="sm" py="xl">
        <Paper withBorder p="xl" ta="center">
          <Text mb="md">Вас не добавили ни в одну организацию.</Text>
          <Text c="dimmed" mb="lg" size="sm">
            Обратитесь к администратору, чтобы получить доступ.
          </Text>
          <Button variant="default" onClick={() => logout()}>
            Выйти
          </Button>
        </Paper>
      </Container>
    );
  }

  if (!invoicePermissions.canView) {
    return (
      <Container size="sm" py="xl">
        <Center>
          <ThemeIcon size={56} radius="xl" variant="light" color="gray">
            <IconDatabaseOff size={28} />
          </ThemeIcon>
        </Center>
        <Text ta="center">Нет доступа к базе</Text>
      </Container>
    );
  }

  return (
    <Container size="fluid" py={{ base: 'xs', sm: 'md' }}>
      <Stack className="main-page-stack">
        <div ref={registerAnchor} className="main-date-picker-page">
          <div
            className={
              pinned
                ? 'date-pinned-page-calendar date-pinned-page-calendar--off'
                : 'date-pinned-page-calendar'
            }
          >
            <MainDatePicker variant="page" />
          </div>
        </div>

        <AccountList accounts={accounts} loading={accountsLoading} date={dateStr} />

        {/*{mailPermissions.canView && (
          <Group gap={6} wrap="nowrap">
            <Anchor
              size="sm"
              component={Link}
              to="/mail"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <IconMail size={16} aria-hidden />
              Почта
            </Anchor>
          </Group>
        )}*/}

        <InvoiceSection
          orgId={currentOrgId}
          date={dateStr}
          searchAll={searchAll}
          onBackToDate={() => setSearchAll(false)}
          bankTotal={accounts?.reduce((s, a) => s + a.balance, 0) ?? 0}
        />
      </Stack>
    </Container>
  );
}
