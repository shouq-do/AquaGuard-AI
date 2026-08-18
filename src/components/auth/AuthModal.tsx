'use client';

import React, { useState } from 'react';
import { signIn, signOut, useSession } from 'next-auth/react';
import { User, Lock, Mail, Home, X, CheckCircle2, AlertCircle, LogOut } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  isRtl: boolean;
}

export function AuthModal({ isOpen, onClose, isRtl }: AuthModalProps) {
  const { data: session } = useSession();
  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [householdName, setHouseholdName] = useState('Riyadh Villa');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSignIn = async (emailOverride?: string, passwordOverride?: string) => {
    setLoading(true);
    setError(null);

    const targetEmail = (emailOverride || email).trim().toLowerCase();
    const targetPassword = passwordOverride || password;

    const res = await signIn('credentials', {
      email: targetEmail,
      password: targetPassword,
      redirect: false,
    });

    setLoading(false);

    if (res?.error) {
      setError(isRtl ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة' : res.error);
    } else {
      setSuccess(isRtl ? 'تم تسجيل الدخول بنجاح' : 'Signed in successfully.');
      setTimeout(() => {
        onClose();
        window.location.reload();
      }, 500);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    const plainPassword = password;

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          password: plainPassword,
          fullName,
          householdName,
        }),
      });

      const data = await res.json();

      if (!data.success) {
        setLoading(false);
        setError(data.error || 'Registration failed');
      } else {
        setSuccess(isRtl ? 'تم إنشاء الحساب بنجاح! جاري تسجيل الدخول...' : 'Account created! Signing in...');
        setTimeout(() => {
          handleSignIn(cleanEmail, plainPassword);
        }, 500);
      }
    } catch (err) {
      setLoading(false);
      setError('Network error during registration');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="glass-card w-full max-w-md rounded-2xl p-6 border border-slate-800 space-y-5 relative shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-4 left-4 rtl:left-auto rtl:right-4 text-slate-400 hover:text-white p-1 rounded-lg transition"
        >
          <X className="w-5 h-5" />
        </button>

        {session ? (
          /* User Profile & Sign Out View */
          <div className="space-y-4 text-center py-2">
            <div className="w-12 h-12 rounded-full bg-sky-500/20 text-sky-400 border border-sky-500/30 flex items-center justify-center mx-auto">
              <User className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">{session.user?.name || session.user?.email}</h3>
              <p className="text-xs text-slate-400">{session.user?.email}</p>
              <div className="mt-2 inline-flex items-center gap-1 text-[11px] text-teal-400 bg-teal-500/10 px-2.5 py-0.5 rounded-full border border-teal-500/20 font-mono">
                <Home className="w-3 h-3" />
                ID: {(session.user as any)?.householdId || 'household-riyadh-01'}
              </div>
            </div>

            <button
              onClick={() => signOut()}
              className="w-full py-2 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 rounded-lg font-semibold text-xs transition flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-4 h-4" />
              <span>{isRtl ? 'تسجيل الخروج' : 'Sign Out'}</span>
            </button>
          </div>
        ) : (
          /* Sign In / Register Tabbed View */
          <>
            <div className="flex border-b border-slate-800 pb-2 gap-4 text-sm font-bold">
              <button
                onClick={() => setMode('signin')}
                className={`pb-2 transition border-b-2 ${
                  mode === 'signin' ? 'border-sky-500 text-sky-400' : 'border-transparent text-slate-400'
                }`}
              >
                {isRtl ? 'تسجيل الدخول' : 'Sign In'}
              </button>
              <button
                onClick={() => setMode('register')}
                className={`pb-2 transition border-b-2 ${
                  mode === 'register' ? 'border-sky-500 text-sky-400' : 'border-transparent text-slate-400'
                }`}
              >
                {isRtl ? 'إنشاء حساب جديد' : 'Register Account'}
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="p-3 rounded-lg bg-emerald-950/60 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{success}</span>
              </div>
            )}

            {mode === 'signin' ? (
              <form onSubmit={(e) => { e.preventDefault(); handleSignIn(); }} className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">{isRtl ? 'البريد الإلكتروني:' : 'Email Address:'}</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-500 absolute top-2.5 right-3 rtl:right-auto rtl:left-3" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="user@saon.app"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">{isRtl ? 'كلمة المرور:' : 'Password:'}</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute top-2.5 right-3 rtl:right-auto rtl:left-3" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-sky-500 font-mono"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-lg transition disabled:opacity-50"
                >
                  {loading ? (isRtl ? 'جاري التحقق...' : 'Verifying...') : isRtl ? 'تسجيل الدخول' : 'Sign In'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-3.5 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">{isRtl ? 'الاسم الكامل:' : 'Full Name:'}</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ahmed Al-Otaibi"
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">{isRtl ? 'البريد الإلكتروني:' : 'Email Address:'}</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="user@saon.app"
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">{isRtl ? 'كلمة المرور (8 خانات على الأقل):' : 'Password (min 8 chars):'}</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-sky-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">{isRtl ? 'اسم المنزل:' : 'Household Name:'}</label>
                  <input
                    type="text"
                    value={householdName}
                    onChange={(e) => setHouseholdName(e.target.value)}
                    placeholder="Riyadh Villa"
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-sky-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg transition disabled:opacity-50"
                >
                  {loading ? (isRtl ? 'جاري الإنشاء...' : 'Creating Account...') : isRtl ? 'إنشاء حساب جديد' : 'Register Account'}
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
