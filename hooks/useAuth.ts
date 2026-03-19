"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';

/**
 * Hook to manage authentication state and protect routes on the client side.
 * Waits for persisted auth state to rehydrate before checking, so refresh keeps the user logged in.
 */
export function useAuth() {
  const { user, token, logout } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [hasHydrated, setHasHydrated] = useState(false);
  const router = useRouter();

  // Wait for Zustand persist to rehydrate from localStorage (avoids logout on refresh)
  useEffect(() => {
    let cancelled = false;
    const persistApi = useAuthStore.persist;
    if (persistApi?.onFinishHydration) {
      const unsub = persistApi.onFinishHydration(() => {
        if (!cancelled) setHasHydrated(true);
      });
      // Fallback: if hydration never completes (e.g. no localStorage), unlock after delay (reduced for performance)
      const t = setTimeout(() => {
        if (!cancelled) setHasHydrated(true);
      }, 200);
      return () => {
        cancelled = true;
        unsub?.();
        clearTimeout(t);
      };
    }
    setHasHydrated(true);
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!hasHydrated) return;
    if (!token) {
      router.push('/login');
    } else {
      setLoading(false);
    }
  }, [token, hasHydrated, router]);

  return { user, loading: !hasHydrated ? true : loading, logout };
}
