'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';

export function AuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { userEmail, _hasHydrated } = useAppStore();

  useEffect(() => {
    if (!_hasHydrated) return;
    if (!userEmail && pathname !== '/login') {
      router.replace('/login');
    }
  }, [_hasHydrated, userEmail, pathname, router]);

  if (!_hasHydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-zinc-400">
        Loading MetroVoice Pune...
      </div>
    );
  }

  if (!userEmail && pathname !== '/login') {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-zinc-400">
        Redirecting to Login...
      </div>
    );
  }

  return <>{children}</>;
}
