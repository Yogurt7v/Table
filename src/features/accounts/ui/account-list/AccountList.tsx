import { useState, useRef } from 'react';
import { LoadingSkeleton } from '@/shared/components/LoadingSkeleton';
import {
  Box,
  Paper,
  Title,
  Table,
  Text,
  Group,
  TextInput,
  ActionIcon,
  Collapse,
  UnstyledButton,
} from '@mantine/core';
import {
  IconPencil,
  IconCheck,
  IconX,
  IconChevronDown,
  IconChevronRight,
} from '@tabler/icons-react';
import sumBy from 'lodash/sumBy';
// import dayjs from 'dayjs';
import { useOrg } from '@/shared/context/OrgContext';
import { useCurrentOrgUser } from '@/shared/hooks/useCurrentOrgUser';
import { useUpdateBalance } from '@/features/accounts/hooks/useBankAccounts';
import { useAccountListCollapsed } from '@/features/accounts/hooks/useAccountListCollapsed';
import type { IAccountWithBalance } from '@/shared/types';
import {
  toFixed2,
  cleanInput,
  formatForDisplay,
  parseToNumber,
} from '../../utils/account-balance-input';
import { AccountListMobile } from './AccountListMobile';

interface AccountListProps {
  accounts: IAccountWithBalance[] | undefined;
  loading: boolean;
  date: string;
}

export function AccountList({ accounts, loading, date }: AccountListProps) {
  const { currentOrgId } = useOrg();
  const updateBalance = useUpdateBalance();
  const { collapsed, toggle } = useAccountListCollapsed();

  const currentOrgUser = useCurrentOrgUser(currentOrgId);
  const currentRole = currentOrgUser?.role;
  const canEdit = currentRole === 'admin' || currentRole === 'moderator';
  const canViewInvoices = currentOrgUser?.can_view_invoices !== false;

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editInput, setEditInput] = useState<string>('');
  const inputRef = useRef<HTMLInputElement>(null);

  const total = accounts ? sumBy(accounts, 'balance') : 0;

  const startEdit = (item: IAccountWithBalance) => {
    setEditingId(item.account.id);
    setEditInput(item.balance.toFixed(2).replace('.', ','));
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  const saveEdit = async () => {
    if (!editingId) return;
    const balance = parseToNumber(editInput);
    try {
      await updateBalance.mutateAsync({ accountId: editingId, date, balance });
      setEditingId(null);
    } catch {
      /* тост об ошибке показывает onError в useUpdateBalance */
    }
  };

  if (!currentRole || (!canEdit && currentRole !== 'boss') || !canViewInvoices) return null;
  // const isToday = date === dayjs().format('YYYY-MM-DD');
  const canEditHere = canEdit; // && isToday

  return (
    <>
      <Box hiddenFrom="sm">
        <AccountListMobile
          accounts={accounts}
          loading={loading}
          date={date}
          canEdit={canEdit}
          collapsed={collapsed}
          onToggle={toggle}
        />
      </Box>
      <Box visibleFrom="sm">
        <Paper
          withBorder
          p="sm"
          w={{ base: '100%', md: '50%' }}
          style={{ boxShadow: 'var(--mantine-shadow-sm)' }}
        >
          <UnstyledButton
            onClick={toggle}
            aria-expanded={!collapsed}
            aria-controls="account-list-desktop"
            w="100%"
            py={4}
            mb="xs"
          >
            <Group gap={4} wrap="nowrap">
              {collapsed ? <IconChevronRight size={18} /> : <IconChevronDown size={18} />}
              <Title order={6}>Расчётные счета</Title>
            </Group>
          </UnstyledButton>
          <Collapse in={!collapsed} id="account-list-desktop">
            {loading ? (
              <LoadingSkeleton size="sm" />
            ) : (
              <Table highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Счёт</Table.Th>
                    <Table.Th ta="right">Остаток</Table.Th>
                    {canEditHere && <Table.Th w={60} />}
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {accounts?.map((item) => (
                    <Table.Tr key={item.account.id}>
                      <Table.Td>{item.account.account_number}</Table.Td>
                      <Table.Td ta="right">
                        {editingId === item.account.id ? (
                          <div style={{ width: '50%', marginLeft: 'auto' }}>
                            <TextInput
                              ref={inputRef}
                              size="xs"
                              value={formatForDisplay(editInput)}
                              onChange={(e) => {
                                const pos = e.target.selectionStart ?? editInput.length;
                                const raw = e.currentTarget.value;
                                const oldRaw = editInput;
                                const cleaned = cleanInput(raw);
                                if (cleaned === oldRaw) {
                                  requestAnimationFrame(() => {
                                    inputRef.current?.setSelectionRange(pos, pos);
                                  });
                                  return;
                                }

                                const oldFormatted = formatForDisplay(oldRaw);
                                const newFormatted = formatForDisplay(cleaned);
                                let nonSpace = 0;
                                for (let i = 0; i < oldFormatted.length && i < pos; i++) {
                                  if (oldFormatted[i] !== ' ') nonSpace++;
                                }

                                setEditInput(cleaned);

                                requestAnimationFrame(() => {
                                  if (!inputRef.current) return;
                                  let count = 0;
                                  let newPos = newFormatted.length;
                                  for (let i = 0; i < newFormatted.length; i++) {
                                    if (newFormatted[i] !== ' ') count++;
                                    if (count > nonSpace) {
                                      newPos = i;
                                      break;
                                    }
                                  }
                                  inputRef.current.setSelectionRange(newPos, newPos);
                                });
                              }}
                              styles={{ input: { textAlign: 'right' } }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') saveEdit();
                                if (e.key === 'Escape') cancelEdit();
                              }}
                            />
                          </div>
                        ) : (
                          <Text>{toFixed2(item.balance)}</Text>
                        )}
                      </Table.Td>
                      {canEditHere && (
                        <Table.Td>
                          {editingId === item.account.id ? (
                            <Group gap={4} wrap="nowrap">
                              <ActionIcon
                                size="sm"
                                color="green"
                                variant="light"
                                aria-label="Сохранить остаток"
                                onClick={saveEdit}
                                loading={updateBalance.isPending}
                              >
                                <IconCheck size={14} />
                              </ActionIcon>
                              <ActionIcon
                                size="sm"
                                color="gray"
                                variant="subtle"
                                aria-label="Отмена"
                                onClick={cancelEdit}
                              >
                                <IconX size={14} />
                              </ActionIcon>
                            </Group>
                          ) : (
                            <ActionIcon
                              size="sm"
                              color="blue"
                              variant="subtle"
                              aria-label="Редактировать остаток"
                              onClick={() => startEdit(item)}
                            >
                              <IconPencil size={14} />
                            </ActionIcon>
                          )}
                        </Table.Td>
                      )}
                    </Table.Tr>
                  ))}
                </Table.Tbody>
                <Table.Tfoot>
                  <Table.Tr>
                    <Table.Td colSpan={2}>
                      <Group justify="flex-end" gap="lg">
                        <Text fw={400}>ИТОГО</Text>
                        <Text fw={400}>{toFixed2(total)}</Text>
                      </Group>
                    </Table.Td>
                    {canEditHere && <Table.Td />}
                  </Table.Tr>
                </Table.Tfoot>
              </Table>
            )}
          </Collapse>
        </Paper>
      </Box>
    </>
  );
}
