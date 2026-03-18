"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { Spinner } from '@/components/ui/Spinner';
import { Shield } from 'lucide-react';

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
    <div className="min-h-screen flex items-center justify-center relative bg-gradient-to-br from-indigo-50 via-white to-purple-50 selection:bg-indigo-500/20 overflow-hidden">

      {/* background glow */}
      <div className="absolute -top-20 -left-20 w-96 h-96 bg-indigo-200/25 blur-3xl rounded-full" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[32rem] h-[32rem] bg-purple-200/20 blur-3xl rounded-full" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-300/25 blur-3xl rounded-full" />

      {/* CARD with gradient border */}
      <div className="relative w-full max-w-md p-[2px] rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-indigo-600 shadow-xl shadow-indigo-500/20">
        <div className="relative w-full p-8 rounded-2xl bg-white/95 backdrop-blur-xl shadow-inner">

        {/* HEADER */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 
            bg-gradient-to-br from-indigo-600 to-indigo-500 
            rounded-xl mb-4 shadow-lg shadow-indigo-500/20">
            <Shield className="w-8 h-8 text-white" />
          </div>

          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
            Sulekha Scraper
          </h1>
          <p className="text-slate-500 mt-2">
            Enterprise Lead Generation Engine
          </p>
        </div>

        {/* FORM */}
        <form onSubmit={handleLogin} className="space-y-5">

          {/* ERROR */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm text-center">
              {error}
            </div>
          )}

          {/* EMAIL */}
          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 
              focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 
              transition-all shadow-sm"
              placeholder="admin@sulekha.com"
              required
            />
          </div>

          {/* PASSWORD */}
          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1.5">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 
              focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 
              transition-all shadow-sm"
              placeholder="••••••••"
              required
            />
          </div>

          {/* BUTTON */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-indigo-600 to-indigo-500 
            hover:from-indigo-700 hover:to-indigo-600 text-white rounded-xl font-semibold 
            shadow-lg shadow-indigo-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? <Spinner className="w-5 h-5" /> : 'Sign In'}
          </button>

          {/* LINKS */}
          <div className="flex flex-col space-y-3 text-center pt-2">
            <button
              type="button"
              onClick={() => router.push('/register')}
              className="text-sm text-slate-500 hover:text-slate-800 transition-colors"
            >
              Don’t have an account?{" "}
              <span className="text-indigo-600 font-medium">Register</span>
            </button>

            <button
              type="button"
              onClick={() => router.push('/forgot-password')}
              className="text-xs text-slate-400 hover:text-slate-600 transition-colors"
            >
              Forgot your password?
            </button>
          </div>
        </form>

        {/* FOOTER */}
        <p className="mt-8 text-center text-slate-400 text-xs">
          © 2026 Sulekha Data Ops. All Rights Reserved.
        </p>
        </div>
      </div>
    </div>
  );
}