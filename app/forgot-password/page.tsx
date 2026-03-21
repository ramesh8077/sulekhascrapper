"use client";

import { useState } from 'react';
import { KeyRound, ArrowLeft, Mail, ShieldCheck, Lock, Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Spinner } from '@/components/ui/Spinner';

export default function ForgotPasswordPage() {
  const [step, setStep] = useState(1); // 1: Email, 2: OTP, 3: New Password, 4: Success
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [debugOtp, setDebugOtp] = useState('');

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    setDebugOtp('');
    try {
      const resp = await api.post('/auth/forgot-password', { email });
      setMessage(resp.data.message);
      if (resp.data.debug_otp) {
        setDebugOtp(resp.data.debug_otp);
      }
      setStep(2);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to send verification code');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.post('/auth/verify-otp', { email, otp });
      setStep(3);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Invalid or expired verification code');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await api.post('/auth/reset-password', { email, otp, password });
      setMessage('Password reset successfully! You can now log in.');
      setStep(4);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-purple-50 px-4 overflow-hidden">
       {/* Background Effects */}
      <div className="absolute -left-32 -top-32 h-[30rem] w-[30rem] rounded-full bg-indigo-400/20 blur-3xl" />
      <div className="absolute bottom-0 right-0 h-[28rem] w-[28rem] rounded-full bg-purple-400/20 blur-3xl" />

      <div className="relative w-full max-w-md group">
        {/* Glow Background */}
        <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 opacity-20 blur-2xl animate-pulse" />

        {/* Gradient Border */}
        <div className="relative rounded-3xl bg-gradient-to-r from-indigo-500/40 via-purple-500/40 to-pink-500/40 p-[1.5px]">
          
          {/* Glass Modal */}
          <div className="relative rounded-3xl bg-white/80 backdrop-blur-xl p-8 shadow-2xl">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-14 h-14 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl mb-4 shadow-lg">
                {step === 1 && <Mail className="w-7 h-7 text-white" />}
                {step === 2 && <ShieldCheck className="w-7 h-7 text-white" />}
                {step >= 3 && <Lock className="w-7 h-7 text-white" />}
              </div>
              <h1 className="text-2xl font-bold text-slate-800 tracking-tight">
                {step === 1 && 'Forgot Password'}
                {step === 2 && 'Verify OTP'}
                {step === 3 && 'New Password'}
                {step === 4 && 'Success!'}
              </h1>
              <p className="text-slate-500 mt-2 text-sm font-medium">
                {step === 1 && "Enter your email to receive a 6-digit code"}
                {step === 2 && `We've sent a verification code to ${email}`}
                {step === 3 && "Create a secure new password for your account"}
                {step === 4 && "Your password has been updated successfully"}
              </p>

              {/* {step === 2 && debugOtp && (
                // <div className="mt-4 p-3 bg-amber-50 border border-amber-100 rounded-xl text-xs text-amber-700 font-bold animate-pulse">
                //   Developer Mode: Your code is <span className="text-base text-amber-800 ml-1">{debugOtp}</span>
                // </div>
              )} */}
            </div>

            {error && (
              <div className="mb-6 p-3 bg-red-50 border border-red-100 text-red-600 rounded-xl text-sm text-center font-medium animate-shake">
                {error}
              </div>
            )}

            {step === 1 && (
              <form onSubmit={handleSendOtp} className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                <div className="relative group/input">
                  <label className="mb-1.5 block text-sm font-semibold text-slate-600">Email Address</label>
                  <div className="rounded-xl bg-gradient-to-r from-indigo-500/40 to-purple-500/40 p-[1px] transition-all group-focus-within/input:from-indigo-500 group-focus-within/input:to-purple-500">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl bg-white px-4 py-2.5 text-slate-800 outline-none placeholder:text-slate-400"
                      placeholder="you@example.com"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="relative group/btn w-full py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-bold shadow-lg shadow-indigo-500/20 hover:scale-[1.02] transition-all disabled:opacity-50 flex items-center justify-center overflow-hidden"
                >
                  <span className="absolute inset-0 bg-white/10 opacity-0 group-hover/btn:opacity-100 transition" />
                  {loading ? <Spinner className="w-5 h-5 text-white" /> : 'Send Verification Code'}
                </button>
              </form>
            )}

            {step === 2 && (
              <form onSubmit={handleVerifyOtp} className="space-y-6 animate-in slide-in-from-right-4 duration-500">
                <div className="relative group/input">
                  <label className="mb-1.5 block text-sm font-semibold text-slate-600">Verification Code</label>
                  <div className="rounded-xl bg-gradient-to-r from-indigo-500/40 to-purple-500/40 p-[1px] transition-all group-focus-within/input:from-indigo-500 group-focus-within/input:to-purple-500">
                    <input
                      type="text"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="w-full rounded-xl bg-white px-4 py-2.5 text-slate-800 outline-none placeholder:text-slate-400 text-center text-2xl tracking-[0.5em] font-bold"
                      placeholder="000000"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="relative group/btn w-full py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-bold shadow-lg shadow-indigo-500/20 hover:scale-[1.02] transition-all disabled:opacity-50 flex items-center justify-center overflow-hidden"
                >
                  <span className="absolute inset-0 bg-white/10 opacity-0 group-hover/btn:opacity-100 transition" />
                  {loading ? <Spinner className="w-5 h-5 text-white" /> : 'Verify Code'}
                </button>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-xs font-bold text-slate-500 hover:text-indigo-600 transition-colors"
                  >
                    Change Email Address
                  </button>
                </div>
              </form>
            )}

            {step === 3 && (
              <form onSubmit={handleResetPassword} className="space-y-6 animate-in slide-in-from-right-4 duration-500">
                <div className="space-y-4">
                  <div className="relative group/input">
                    <label className="mb-1.5 block text-sm font-semibold text-slate-600">New Password</label>
                    <div className="relative rounded-xl bg-gradient-to-r from-indigo-500/40 to-purple-500/40 p-[1px] transition-all group-focus-within/input:from-indigo-500 group-focus-within/input:to-purple-500">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full rounded-xl bg-white px-4 py-2.5 text-slate-800 outline-none placeholder:text-slate-400 pr-10"
                        placeholder="••••••••"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-600 transition-colors"
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <div className="relative group/input">
                    <label className="mb-1.5 block text-sm font-semibold text-slate-600">Confirm Password</label>
                    <div className="rounded-xl bg-gradient-to-r from-indigo-500/40 to-purple-500/40 p-[1px] transition-all group-focus-within/input:from-indigo-500 group-focus-within/input:to-purple-500">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full rounded-xl bg-white px-4 py-2.5 text-slate-800 outline-none placeholder:text-slate-400"
                        placeholder="••••••••"
                        required
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="relative group/btn w-full py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-bold shadow-lg shadow-indigo-500/20 hover:scale-[1.02] transition-all disabled:opacity-50 flex items-center justify-center overflow-hidden"
                >
                  <span className="absolute inset-0 bg-white/10 opacity-0 group-hover/btn:opacity-100 transition" />
                  {loading ? <Spinner className="w-5 h-5 text-white" /> : 'Reset Password'}
                </button>
              </form>
            )}

            {step === 4 && (
              <div className="text-center space-y-8 animate-in zoom-in-95 duration-500">
                <div className="p-4 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-2xl text-sm font-medium shadow-sm">
                  {message}
                </div>
                <Link
                  href="/login"
                  className="relative group/btn w-full py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-bold shadow-lg shadow-indigo-500/20 hover:scale-[1.02] transition-all flex items-center justify-center overflow-hidden"
                >
                  <span className="absolute inset-0 bg-white/10 opacity-0 group-hover/btn:opacity-100 transition" />
                  Sign In Now
                </Link>
              </div>
            )}

            {step !== 4 && (
              <div className="text-center pt-8">
                <Link href="/login" className="text-sm font-bold text-slate-500 hover:text-indigo-600 transition-colors flex items-center justify-center group/back">
                  <ArrowLeft className="w-4 h-4 mr-2 transition-transform group-hover/back:-translate-x-1" /> Back to Login
                </Link>
              </div>
            )}
          </div>
        </div>

        <p className="mt-8 text-center text-slate-400 text-xs font-medium">
          © 2026 Sulekha Data Intelligence Platform.
        </p>
      </div>
    </div>
  );
}
