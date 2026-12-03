'use client';

import { SupportedLanguage } from '@metrovoice/shared';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { MetroLogo } from '@/components/MetroLogo';
import { UI_COPY } from '@/lib/i18n';
import { getSupabaseBrowser } from '@/lib/supabaseClient';
import { useAppStore } from '@/store/useAppStore';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { language, voiceSpeed, ttsMuted, themeMode, userEmail, setLanguage, toggleTtsMuted, toggleThemeMode, setAuthUser } = useAppStore();
  const copy = UI_COPY[language];

  const navLinks = [
    { href: '/', label: copy.navVoice },
    { href: '/map', label: copy.navMap },
    { href: '/last-mile', label: copy.navLastMile },
    { href: '/live', label: copy.navLive },
    { href: '/food', label: copy.navFood },
    { href: '/admin', label: copy.navAdmin },
  ];

  return (
    <div className="space-y-3">
      <div className="h-1 w-full rounded-full metro-accent-bar" />
      <header className="rounded-2xl border border-zinc-800/80 bg-zinc-900/80 p-3.5 backdrop-blur space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-3">
            <MetroLogo size={38} />
            <div>
              <div className="text-lg font-extrabold tracking-tight text-white leading-tight">{copy.title}</div>
              <div className="text-[11px] text-zinc-400">{copy.subtitle}</div>
            </div>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-zinc-700 bg-zinc-950 p-0.5">
              {(['en', 'mr', 'hi'] as SupportedLanguage[]).map((lang) => (
                <button
                  key={lang}
                  onClick={() => setLanguage(lang)}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                    language === lang ? 'bg-purple-600 text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {lang.toUpperCase()}
                </button>
              ))}
            </div>

            <button
              onClick={toggleThemeMode}
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
              title="Switch Day / Night UI Mode"
            >
              {themeMode === 'night' ? '☀️ Day' : '🌙 Night'}
            </button>

            <button
              onClick={toggleTtsMuted}
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
            >
              {ttsMuted ? '🔇 Muted' : `🔊 ${voiceSpeed.toFixed(1)}x`}
            </button>

            <Link
              href="/login"
              className="rounded-lg bg-purple-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-600"
            >
              {userEmail ? userEmail.split('@')[0] : copy.login}
            </Link>

            {userEmail && (
              <button
                onClick={async () => {
                  const supabase = getSupabaseBrowser();
                  if (supabase) await supabase.auth.signOut();
                  setAuthUser(null, false);
                  router.push('/login');
                }}
                className="rounded-lg border border-rose-700/70 bg-rose-950/50 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-900/60"
              >
                {copy.logout}
              </button>
            )}
          </div>
        </div>

        <nav aria-label="Primary navigation" className="flex flex-wrap gap-1.5 border-t border-zinc-800/80 pt-2.5">
          {navLinks.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow'
                    : 'bg-zinc-950/80 text-zinc-300 border border-zinc-800 hover:border-zinc-600 hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>
    </div>
  );
}
