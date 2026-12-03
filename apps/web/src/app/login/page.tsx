'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { MetroLogo } from '@/components/MetroLogo';
import { Navbar } from '@/components/Navbar';
import { UI_COPY } from '@/lib/i18n';
import { getSupabaseBrowser } from '@/lib/supabaseClient';
import { useAppStore } from '@/store/useAppStore';

export default function LoginPage() {
  const router = useRouter();
  const { language, userEmail, userName, isGuest, setAuthUser } = useAppStore();
  const copy = UI_COPY[language];

  const [mode, setMode] = useState<'signin' | 'signup' | 'magic'>('signin');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const supabase = getSupabaseBrowser();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    if (!supabase) {
      // Local demo fallback when Supabase env vars are not configured
      const derivedName = fullName.trim() || email.trim().split('@')[0];
      setAuthUser(email.trim(), false, derivedName, phone.trim() || '+91-9876543210');
      setMessage('Signed in locally (Supabase env not configured; using local session).');
      setTimeout(() => router.push('/'), 600);
      return;
    }

    setLoading(true);
    try {
      if (mode === 'magic') {
        const { error: err } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: { emailRedirectTo: `${window.location.origin}/` },
        });
        if (err) throw err;
        setMessage('Magic link sent! Check your email inbox.');
      } else if (mode === 'signup') {
        const { data, error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: fullName.trim(), phone: phone.trim() } },
        });
        if (err) throw err;
        if (data.user?.email) {
          setAuthUser(data.user.email, false, fullName.trim() || null, phone.trim() || null);
        }
        setMessage('Account created! Check your email if verification is enabled.');
      } else {
        const { data, error: err } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (err) throw err;
        const meta = data.user?.user_metadata as { full_name?: string; phone?: string } | undefined;
        setAuthUser(
          data.user?.email ?? email.trim(),
          false,
          meta?.full_name ?? (fullName.trim() || null),
          meta?.phone ?? (phone.trim() || null),
        );
        router.push('/');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    if (!supabase) {
      setError('Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to use Google OAuth.');
      return;
    }
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/` },
    });
    if (err) setError(err.message);
  };

  const handleGuestMode = () => {
    setAuthUser('guest@metrovoice.local', true, fullName.trim() || 'Guest Commuter', phone.trim() || null);
    router.push('/');
  };

  const handleSignOut = async () => {
    if (supabase) await supabase.auth.signOut();
    setAuthUser(null, false);
    setMessage('Signed out.');
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 md:p-8">
      <Navbar />
      <div className="mx-auto max-w-md space-y-6">
        <div className="flex flex-col items-center text-center space-y-2 pt-2">
          <MetroLogo size={56} />
          <h1 className="text-2xl font-extrabold text-white">{copy.loginTitle}</h1>
          <p className="text-xs text-zinc-400">{copy.loginSubtitle}</p>
        </div>

      {userEmail && (
        <section className="rounded-2xl border border-emerald-700/60 bg-emerald-950/30 p-4 flex items-center justify-between gap-3">
          <div className="text-sm">
            <div className="text-xs text-emerald-300">{isGuest ? 'Guest Session' : 'Signed in as'}</div>
            <div className="font-semibold text-white">{userEmail}</div>
          </div>
          <button
            onClick={handleSignOut}
            className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-700"
          >
            Sign Out
          </button>
        </section>
      )}

      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-6 space-y-5 shadow-lg">
        <div className="grid grid-cols-3 gap-1 rounded-xl border border-zinc-800 bg-zinc-950 p-1 text-xs font-semibold">
          {([
            ['signin', copy.signIn],
            ['signup', copy.signUp],
            ['magic', copy.magicLink],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={`rounded-lg py-2 transition ${
                mode === id ? 'bg-purple-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-xs text-zinc-400">
              Full Name
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Aarav Joshi"
                className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 p-2.5 text-sm text-white"
              />
            </label>
            <label className="block text-xs text-zinc-400">
              Phone (for pickup)
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 p-2.5 text-sm text-white"
              />
            </label>
          </div>
          <label className="block text-xs text-zinc-400">
            Email Address
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="commuter@punemetro.in"
              className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 p-2.5 text-sm text-white"
            />
          </label>

          {mode !== 'magic' && (
            <label className="block text-xs text-zinc-400">
              Password
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 p-2.5 text-sm text-white"
              />
            </label>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 py-3 text-sm font-bold text-white hover:opacity-95 disabled:opacity-50"
          >
            {loading
              ? 'Please wait...'
              : mode === 'magic'
                ? 'Send Magic Link'
                : mode === 'signup'
                  ? 'Create Account'
                  : 'Sign In'}
          </button>
        </form>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-zinc-800" />
          <span className="mx-3 text-[11px] uppercase text-zinc-500">or</span>
          <div className="flex-grow border-t border-zinc-800" />
        </div>

        <div className="grid gap-2.5">
          <button
            type="button"
            onClick={handleGoogleLogin}
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800"
          >
            Continue with Google
          </button>
          <button
            type="button"
            onClick={handleGuestMode}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800"
          >
            {copy.guestBtn}
          </button>
        </div>

        {message && <p className="text-xs text-emerald-300">{message}</p>}
        {error && <p className="text-xs text-rose-400">{error}</p>}
      </section>
      </div>
    </main>
  );
}
