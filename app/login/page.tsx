"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { Spinner } from '@/components/ui/Spinner';
import { Shield } from 'lucide-react';

/**
 * [UI-LOGIN] Login Page with premium dark aesthetic.
 */
export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const resp = await api.post('/auth/login', { email, password });
      setAuth(resp.data.user, resp.data.token);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Login failed. Try admin@sulekha.com / admin123');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0F172A] selection:bg-indigo-500/30">
      <div className="w-full max-w-md p-8 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-600 rounded-xl mb-4 shadow-lg shadow-indigo-500/20">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Sulekha Scraper</h1>
          <p className="text-slate-400 mt-2">Enterprise Lead Generation Engine</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-500 rounded-lg text-sm text-center">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-all"
              placeholder="admin@sulekha.com"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-all"
              placeholder="••••••••"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold shadow-lg shadow-indigo-500/20 transition-all disabled:opacity-50 flex items-center justify-center"
          >
            {loading ? <Spinner className="w-5 h-5" /> : 'Sign In'}
          </button>

          <div className="flex flex-col space-y-4 text-center">
            <button
              type="button"
              onClick={() => router.push('/register')}
              className="text-sm text-slate-400 hover:text-white transition-colors"
            >
              Don't have an account? <span className="text-indigo-500 font-medium">Register</span>
            </button>
            <button
              type="button"
              onClick={() => router.push('/forgot-password')}
              className="text-xs text-slate-500 hover:text-slate-300 transition-colors"
            >
              Forgot your password?
            </button>
          </div>
        </form>

        <p className="mt-8 text-center text-slate-500 text-xs">
          © 2026 Sulekha Data Ops. All Rights Reserved.
        </p>
      </div>
    </div>
  );
}
