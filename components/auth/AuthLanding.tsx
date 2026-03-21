"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Shield, UserPlus, X } from "lucide-react";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { Mail, Lock, LogIn } from "lucide-react";
import { Spinner } from "@/components/ui/Spinner";
import {
  Database,
  BarChart3,
  Zap,
  Globe,
  Layers,
  Rocket
} from "lucide-react";
type AuthMode = "login" | "register" | null;

function LoginForm({ onSwitchToRegister }: { onSwitchToRegister: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const resp = await api.post("/auth/login", { email, password });
      setAuth(resp.data.user, resp.data.token);
      router.push("/dashboard");
    } catch (err: any) {
      setError(
        err.response?.data?.error || "Login failed. Try admin@sulekha.com / admin123"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleLogin} className="space-y-5">
  
      {/* Error */}
      {error && (
        <div className="animate-shake rounded-lg border border-red-200 bg-red-50 p-3 text-center text-sm text-red-600">
          {error}
        </div>
      )}
  
      {/* Email */}
      <div className="relative group">
        <label className="mb-1.5 block text-sm font-medium text-slate-600">
          Email Address
        </label>
  
        <div className="relative">
          {/* Icon */}
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-indigo-500 transition" />
  
          {/* Gradient Border Wrapper */}
          <div className="rounded-xl bg-gradient-to-r from-indigo-500/40 to-purple-500/40 p-[1px] transition-all group-focus-within:from-indigo-500 group-focus-within:to-purple-500">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl bg-white px-10 py-2.5 text-slate-800 outline-none"
              placeholder="admin@sulekha.com"
              required
            />
          </div>
        </div>
      </div>
  
      {/* Password */}
      <div className="relative group">
        <label className="mb-1.5 block text-sm font-medium text-slate-600">
          Password
        </label>
  
        <div className="relative">
          {/* Icon */}
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-purple-500 transition" />
  
          {/* Gradient Border */}
          <div className="rounded-xl bg-gradient-to-r from-indigo-500/40 to-purple-500/40 p-[1px] transition-all group-focus-within:from-indigo-500 group-focus-within:to-purple-500">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl bg-white px-10 py-2.5 text-slate-800 outline-none"
              placeholder="••••••••"
              required
            />
          </div>
        </div>
      </div>
  
      {/* Forgot Password Link */}
      <div className="flex justify-end -mt-2">
        <button
          type="button"
          onClick={() => router.push("/forgot-password")}
          className="text-xs font-bold text-indigo-600 hover:text-indigo-500 transition-all hover:underline underline-offset-4"
        >
          Forgot Password?
        </button>
      </div>
  
      {/* Button */}
      <button
        type="submit"
        disabled={loading}
        className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 py-3 font-semibold text-white shadow-lg transition-all hover:scale-[1.02] disabled:opacity-50"
      >
        {/* Animated Glow */}
        <span className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition" />
  
        {loading ? (
          <Spinner className="h-5 w-5 animate-spin" />
        ) : (
          <>
            <LogIn className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            Sign In
          </>
        )}
      </button>
  
      {/* Divider */}
      <div className="flex items-center gap-3 text-xs text-slate-400">
        <div className="h-px flex-1 bg-slate-200" />
        OR
        <div className="h-px flex-1 bg-slate-200" />
      </div>
  
      {/* Switch */}
      <div className="text-center">
        <button
          type="button"
          onClick={onSwitchToRegister}
          className="text-sm text-slate-500 transition hover:text-indigo-600"
        >
          Don&apos;t have an account?{" "}
          <span className="font-semibold underline underline-offset-2">
            Register
          </span>
        </button>
      </div>
    </form>
  );
}

function RegisterForm({ onSwitchToLogin }: { onSwitchToLogin: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const successMessage = useMemo(
    () => "Registration successful! You can sign in now.",
    []
  );

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      await api.post("/auth/register", { name, email, password });
      setSuccess(true);
      setTimeout(() => {
        onSwitchToLogin();
      }, 1300);
    } catch (err: any) {
      setError(err.response?.data?.error || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return success ? (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center text-sm text-emerald-700">
      {successMessage}
    </div>
  ) : (
    <form onSubmit={handleRegister} autoComplete="off" className="space-y-4">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-center text-sm text-red-600">
          {error}
        </div>
      )}

      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-600">Full Name</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-slate-800 shadow-sm transition-all focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          placeholder="John Doe"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-600">Email Address</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-slate-800 shadow-sm transition-all focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          placeholder="you@example.com"
          required
          autoComplete="off"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-600">Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-slate-800 shadow-sm transition-all focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          placeholder="••••••••"
          required
          autoComplete="off"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 py-3 font-semibold text-white shadow-lg shadow-indigo-500/20 transition-all hover:from-indigo-700 hover:to-indigo-600 disabled:opacity-50"
      >
        {loading ? <Spinner className="h-5 w-5" /> : "Register Now"}
      </button>

      <div className="pt-1 text-center">
        <button
          type="button"
          onClick={onSwitchToLogin}
          className="text-sm text-slate-500 transition-colors hover:text-slate-800"
        >
          Already have an account? <span className="font-medium text-indigo-600">Log In</span>
        </button>
      </div>
    </form>
  );
}
// kk
export default function AuthLanding({ initialMode = null }: { initialMode?: AuthMode }) {
  const [openModal, setOpenModal] = useState<AuthMode>(initialMode);
  const router = useRouter();

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-indigo-50 via-white to-purple-50 text-slate-900">
  
      {/* Background Effects */}
      <div className="absolute -left-32 -top-32 h-[30rem] w-[30rem] rounded-full bg-indigo-400/20 blur-3xl" />
      <div className="absolute bottom-0 right-0 h-[28rem] w-[28rem] rounded-full bg-purple-400/20 blur-3xl" />
  
      {/* HERO SECTION */}
      <section className="relative z-10 flex flex-col items-center justify-center px-6 py-10 text-center">
  
        {/* Floating Icons */}
        <Zap className="absolute left-10 top-20 h-10 w-10 text-indigo-300 opacity-40 animate-float" />
        <Database className="absolute right-10 top-32 h-10 w-10 text-purple-300 opacity-40 animate-pulse-slow" />
        <Globe className="absolute bottom-20 left-20 h-10 w-10 text-indigo-300 opacity-40 animate-spin-slow" />
        <Sparkles className="absolute right-20 bottom-24 h-8 w-8 text-purple-300 opacity-40 animate-float" />
  
        {/* Badge */}
        <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-indigo-100 px-4 py-1.5 text-xs font-semibold text-indigo-700 shadow-sm animate-fade-in">
          <Shield className="h-4 w-4" />
           Lead Intelligence Platform
        </div>
  
        {/* Title */}
        <h1 className="flex items-center justify-center gap-3 text-5xl font-extrabold leading-tight md:text-6xl animate-fade-in">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/25 md:h-12 md:w-12">
            <Shield className="h-6 w-6 md:h-6 md:w-6" />
          </span>
          <span>Sulekha Scrapper</span>
        </h1>
  
        {/* Subtitle */}
        <p className="mt-5 max-w-2xl text-lg text-slate-600 animate-fade-in">
          Extract, analyze and manage high-quality leads effortlessly with automation,
          analytics and powerful scraping tools.
        </p>
  
        {/* CTA */}
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <button
            onClick={() => setOpenModal("login")}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 px-8 py-3 font-semibold text-white shadow-lg hover:scale-105 transition"
          >
            <Shield className="h-4 w-4" />
            Login
          </button>
  
          <button
            onClick={() => setOpenModal("register")}
            className="flex items-center gap-2 rounded-xl border border-indigo-200 px-8 py-3 font-semibold text-indigo-700 hover:bg-indigo-50 transition"
          >
            <UserPlus className="h-4 w-4" />
            Get Started
          </button>
        </div>
      </section>
  
      {/* FEATURES SECTION (FIXED SPACING + ENHANCED) */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 py-16">
        
        <h2 className="mb-12 text-center text-3xl font-bold flex items-center justify-center gap-2">
          <Sparkles className="h-6 w-6 text-indigo-500 animate-pulse" />
          Powerful Features
        </h2>
  
        <div className="grid gap-6 md:grid-cols-3">
  
          <div className="group relative rounded-2xl border bg-white/70 p-6 shadow-xl backdrop-blur hover:shadow-2xl transition hover:-translate-y-1">
            <div className="absolute -top-5 left-5 rounded-full bg-indigo-100 p-2 shadow">
              <Zap className="h-5 w-5 text-indigo-600 animate-pulse" />
            </div>
            <h3 className="mt-4 mb-2 text-lg font-semibold">Fast Scraping</h3>
            <p className="text-sm text-slate-600">
              Extract thousands of leads instantly with optimized scraping engine.
            </p>
          </div>
  
          <div className="group relative rounded-2xl border bg-white/70 p-6 shadow-xl backdrop-blur hover:shadow-2xl transition hover:-translate-y-1">
            <div className="absolute -top-5 left-5 rounded-full bg-purple-100 p-2 shadow">
              <BarChart3 className="h-5 w-5 text-purple-600 animate-pulse" />
            </div>
            <h3 className="mt-4 mb-2 text-lg font-semibold">Smart Dashboard</h3>
            <p className="text-sm text-slate-600">
              Visualize and manage your leads with powerful analytics.
            </p>
          </div>
  
          <div className="group relative rounded-2xl border bg-white/70 p-6 shadow-xl backdrop-blur hover:shadow-2xl transition hover:-translate-y-1">
            <div className="absolute -top-5 left-5 rounded-full bg-indigo-100 p-2 shadow">
              <Layers className="h-5 w-5 text-indigo-500 animate-pulse" />
            </div>
            <h3 className="mt-4 mb-2 text-lg font-semibold">Lead Management</h3>
            <p className="text-sm text-slate-600">
              Organize, filter and export leads efficiently.
            </p>
          </div>
  
        </div>
      </section>
  
      {/* STATS SECTION */}
      <section className="relative z-10 bg-white/60 py-16 backdrop-blur">
        <div className="mx-auto max-w-5xl px-6">
          <div className="grid grid-cols-2 gap-6 text-center md:grid-cols-4">
  
            <div className="animate-fade-in">
              <h3 className="text-3xl font-bold text-indigo-600">10K+</h3>
              <p className="text-sm text-slate-600">Leads Scraped</p>
            </div>
  
            <div className="animate-fade-in">
              <h3 className="text-3xl font-bold text-indigo-600">500+</h3>
              <p className="text-sm text-slate-600">Users</p>
            </div>
  
            <div className="animate-fade-in">
              <h3 className="text-3xl font-bold text-indigo-600">99%</h3>
              <p className="text-sm text-slate-600">Accuracy</p>
            </div>
  
            <div className="animate-fade-in">
              <h3 className="text-3xl font-bold text-indigo-600">24/7</h3>
              <p className="text-sm text-slate-600">Support</p>
            </div>
  
          </div>
        </div>
      </section>
  
      {/* TRUST SECTION */}
      <section className="py-12 text-center">
        <p className="mb-6 text-sm text-slate-500">Trusted by developers & startups</p>
  
        <div className="flex flex-wrap items-center justify-center gap-8 opacity-70">
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 animate-spin-slow" />
            Google
          </div>
          <div className="flex items-center gap-2">
            <Rocket className="h-5 w-5 animate-float" />
            Startup India
          </div>
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 animate-pulse" />
            Tech Teams
          </div>
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5 animate-bounce" />
            Freelancers
          </div>
        </div>
      </section>
  
      {/* FOOTER */}
      <footer className="relative z-10 py-6 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} Sulekha Scrapper. All rights reserved.
      </footer>
  
      {/* AUTH MODAL (UNCHANGED) */}
      {openModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setOpenModal(null)}
          />
  
          {/* <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <button
              onClick={() => setOpenModal(null)}
              className="absolute right-3 top-3 text-slate-500 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
  
            <h2 className="mb-4 text-xl font-bold">
              {openModal === "login" ? "Welcome Back" : "Create Account"}
            </h2>
  
            {openModal === "login" ? (
              <LoginForm onSwitchToRegister={() => setOpenModal("register")} />
            ) : (
              <RegisterForm onSwitchToLogin={() => setOpenModal("login")} />
            )}
          </div> */}
          <div className="relative z-10 w-full max-w-md">

          {/* Glow Background */}
          <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 opacity-30 blur-2xl animate-pulse" />

          {/* Gradient Border */}
          <div className="relative rounded-3xl bg-gradient-to-r from-indigo-500/40 via-purple-500/40 to-pink-500/40 p-[1.5px]">

            {/* Glass Modal */}
            <div className="relative rounded-3xl bg-white/80 backdrop-blur-xl p-8 shadow-2xl">

              {/* Close Button */}
              <button
                onClick={() => setOpenModal(null)}
                className="absolute right-4 top-4 rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition"
              >
                <X className="h-5 w-5" />
              </button>

              {/* Top Icon */}
              <div className="mb-5 flex justify-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg animate-pulse">
                  {openModal === "login" ? (
                    <Shield className="h-6 w-6" />
                  ) : (
                    <UserPlus className="h-6 w-6" />
                  )}
                </div>
              </div>

              {/* Heading */}
              <h2 className="mb-6 text-center text-2xl font-bold text-slate-800">
                {openModal === "login" ? "Welcome Back 👋" : "Create Account 🚀"}
              </h2>

              {/* Form */}
              {openModal === "login" ? (
                <LoginForm onSwitchToRegister={() => setOpenModal("register")} />
              ) : (
                <RegisterForm onSwitchToLogin={() => setOpenModal("login")} />
              )}

            </div>
          </div>
          </div>
        </div>
      )}
    </div>
  );
}
