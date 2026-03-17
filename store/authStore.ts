import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AuthState {
  user: { name: string; email: string; role: string } | null;
  token: string | null;
  setAuth: (user: any, token: string) => void;
  logout: () => void;
}

/**
 * Zustand store for authentication state.
 * Persists to localStorage.
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      setAuth: (user, token) => set({ user, token }),
      logout: () => set({ user: null, token: null }),
    }),
    { name: 'auth-storage' }
  )
);
