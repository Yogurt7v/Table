import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MantineProvider } from '@mantine/core';
import { Notifications } from '@mantine/notifications';
import { DatesProvider } from '@mantine/dates';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import dayjs from 'dayjs';
import 'dayjs/locale/ru';
import { AuthProvider } from '@/shared/context/AuthContext';
import { OrgProvider } from '@/shared/context/OrgContext';
import { SearchProvider } from '@/shared/context/SearchContext';
import { InvoiceNavigationProvider } from '@/shared/context/InvoiceNavigationContext';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import { OrgPrimaryProvider } from '@/shared/components/OrgPrimaryProvider';
import { PwaUpdatePrompt } from '@/shared/components/PwaUpdatePrompt';
import { theme } from './theme.ts';
import App from './App.tsx';

import '@fontsource-variable/inter';
import '@mantine/core/styles.css';
import '@mantine/dates/styles.css';
import '@mantine/notifications/styles.css';
import './index.css';

dayjs.locale('ru');

// async function enableMocks() {
//   if (!import.meta.env.DEV) return;
//   const { worker } = await import('@/mocks/browser');
//   await worker.start({ onUnhandledRequest: 'bypass' });
// }

// enableMocks().then(() => {
import { isSessionExpiredError } from '@/shared/auth/session';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failureCount, error) => {
        if (isSessionExpiredError(error)) return false;
        return failureCount < 1;
      },
    },
    mutations: {
      onError: (error) => {
        if (isSessionExpiredError(error)) return;
      },
    },
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <MantineProvider theme={theme} defaultColorScheme="light">
        <Notifications />
        <PwaUpdatePrompt />
        <DatesProvider settings={{ locale: 'ru' }}>
          <BrowserRouter>
            <ErrorBoundary>
              <AuthProvider>
                <OrgProvider>
                  <OrgPrimaryProvider>
                    <SearchProvider>
                      <InvoiceNavigationProvider>
                        <App />
                      </InvoiceNavigationProvider>
                    </SearchProvider>
                  </OrgPrimaryProvider>
                </OrgProvider>
              </AuthProvider>
            </ErrorBoundary>
          </BrowserRouter>
        </DatesProvider>
      </MantineProvider>
    </QueryClientProvider>
  </StrictMode>,
);
