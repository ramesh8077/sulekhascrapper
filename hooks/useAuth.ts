"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import Cookies from 'js-cookie';

/**
 * Hook to manage authentication state and protect routes on the client side.
 */
export function useAuth() {
  const { user, token, logout } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const cookieToken = Cookies.get('token');
    
    if (!token && !cookieToken) {
      router.push('/login');
    } else {
      setLoading(false);
    }
  }, [token, router]);

  return { user, loading, logout };
}
