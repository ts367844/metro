'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { AuthGate } from '@/components/AuthGate';
import { useAppStore } from '@/store/useAppStore';

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  const themeMode = useAppStore((s) => s.themeMode);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (themeMode === 'night') {
      root.classList.add('dark');
      root.dataset.theme = 'night';
    } else {
      root.classList.remove('dark');
      root.dataset.theme = 'day';
    }
  }, [themeMode]);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthGate>{children}</AuthGate>
    </QueryClientProvider>
  );
}
