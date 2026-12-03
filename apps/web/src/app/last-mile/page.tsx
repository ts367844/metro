'use client';

import { OfflineBundle, PUNE_METRO_DEFAULT_BUNDLE } from '@metrovoice/shared';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { LastMileAndHubPanel } from '@/components/LastMileAndHubPanel';
import { Navbar } from '@/components/Navbar';
import { getOrInitBundle } from '@/lib/db';
import { getStationName, UI_COPY } from '@/lib/i18n';
import { useAppStore } from '@/store/useAppStore';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

export default function LastMilePage() {
  const {
    language,
    originId,
    destId,
    lastRoute,
    customStations,
    customLineStations,
    customAliases,
    voiceSpeed,
    ttsMuted,
    setOriginId,
    setDestId,
  } = useAppStore();
  const copy = UI_COPY[language];

  const [spokenMsg, setSpokenMsg] = useState<string | null>(null);

  const { data: bundle = PUNE_METRO_DEFAULT_BUNDLE } = useQuery({
    queryKey: ['offline-bundle'],
    queryFn: () => getOrInitBundle(API_URL),
  });

  const effectiveBundle: OfflineBundle = useMemo(
    () => ({
      ...bundle,
      stations: [...bundle.stations, ...customStations],
      line_stations: [...bundle.line_stations, ...customLineStations],
      aliases: [...bundle.aliases, ...customAliases],
    }),
    [bundle, customStations, customLineStations, customAliases],
  );

  const stationMap = useMemo(
    () => new Map(effectiveBundle.stations.map((s) => [s.id, s])),
    [effectiveBundle.stations],
  );

  const speak = (text: string) => {
    setSpokenMsg(text);
    if (ttsMuted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-IN';
    u.rate = voiceSpeed;
    window.speechSynthesis.speak(u);
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 md:p-8">
      <Navbar />

      <div className="grid gap-3 md:grid-cols-2 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
        <label className="text-xs text-zinc-400">
          {copy.from}
          <select
            value={originId}
            onChange={(e) => setOriginId(e.target.value)}
            className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 p-2.5 text-sm text-white"
          >
            {effectiveBundle.stations.map((s) => (
              <option key={s.id} value={s.id}>{getStationName(s, language)}</option>
            ))}
          </select>
        </label>
        <label className="text-xs text-zinc-400">
          {copy.to}
          <select
            value={destId}
            onChange={(e) => setDestId(e.target.value)}
            className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 p-2.5 text-sm text-white"
          >
            {effectiveBundle.stations.map((s) => (
              <option key={s.id} value={s.id}>{getStationName(s, language)}</option>
            ))}
          </select>
        </label>
      </div>

      {spokenMsg && (
        <div className="rounded-xl border border-purple-700/60 bg-purple-950/30 p-3 text-sm text-purple-200">
          {spokenMsg}
        </div>
      )}

      <LastMileAndHubPanel
        originStation={stationMap.get(originId)}
        destStation={stationMap.get(destId)}
        route={lastRoute}
        onSpeak={speak}
      />
    </main>
  );
}
