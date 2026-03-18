"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Spinner } from '@/components/ui/Spinner';
import { UserPlus } from 'lucide-react';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const router = useRouter();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await api.post('/auth/register', { name, email, password });
      setSuccess(true);
      setTimeout(() => {
        router.push('/login');
      }, 2000);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative bg-gradient-to-br from-slate-50 via-white to-indigo-50 selection:bg-indigo-500/20 overflow-hidden">

      {/* background glow */}
      <div className="absolute -top-20 -left-20 w-72 h-72 bg-indigo-300/30 blur-3xl rounded-full" />
      <div className="absolute bottom-0 right-0 w-72 h-72 bg-purple-300/30 blur-3xl rounded-full" />

      {/* CARD with gradient border */}
      <div className="relative w-full max-w-md p-[2px] rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-indigo-600 shadow-xl shadow-indigo-500/20">
        <div className="relative w-full p-8 rounded-2xl bg-white/95 backdrop-blur-xl shadow-inner">

          {/* HEADER */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 
              bg-gradient-to-br from-indigo-600 to-indigo-500 
              rounded-xl mb-4 shadow-lg shadow-indigo-500/20">
              <UserPlus className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
              Create Account
            </h1>
            <p className="text-slate-500 mt-2">
              Join the Sulekha Scraper Engine
            </p>
          </div>

          {success ? (
            <div className="text-center space-y-4">
              <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-sm">
                Registration successful! Redirecting to login...
              </div>
            </div>
          ) : (
            <form onSubmit={handleRegister} className="space-y-5">
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm text-center">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 
                    focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 
                    transition-all shadow-sm"
                  placeholder="John Doe"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1.5">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 
                    focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 
                    transition-all shadow-sm"
                  placeholder="you@example.com"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1.5">Password</label>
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

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-gradient-to-r from-indigo-600 to-indigo-500 
                  hover:from-indigo-700 hover:to-indigo-600 text-white rounded-xl font-semibold 
                  shadow-lg shadow-indigo-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? <Spinner className="w-5 h-5" /> : 'Register Now'}
              </button>

              <div className="flex flex-col space-y-3 text-center pt-2">
                <Link
                  href="/login"
                  className="text-sm text-slate-500 hover:text-slate-800 transition-colors"
                >
                  Already have an account?{" "}
                  <span className="text-indigo-600 font-medium">Log In</span>
                </Link>
              </div>
            </form>
          )}

          {/* FOOTER */}
          <p className="mt-8 text-center text-slate-400 text-xs">
            © 2026 Sulekha Data Ops. All Rights Reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
