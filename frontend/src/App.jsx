import { BrowserRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { SnackbarProvider } from 'notistack';
import { ThemeModeProvider } from './context/ThemeModeContext';
import { AuthProvider } from './context/AuthContext';
import { FontSizeProvider } from './contexts/FontSizeContext';
import { queryClient } from './api/config';
import AppRouter from './app/AppRouter';
import { lazy, Suspense } from 'react';

const GpsOverridePanel = lazy(() => import('./components/dev/GpsOverridePanel'));
const isDev = import.meta.env.DEV;

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <FontSizeProvider>
        <ThemeModeProvider>
          <SnackbarProvider maxSnack={3} anchorOrigin={{ vertical: 'top', horizontal: 'right' }}>
            <BrowserRouter>
              <AuthProvider>
                <AppRouter />
                {isDev && (
                  <Suspense fallback={null}>
                    <GpsOverridePanel />
                  </Suspense>
                )}
              </AuthProvider>
            </BrowserRouter>
          </SnackbarProvider>
        </ThemeModeProvider>
      </FontSizeProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
