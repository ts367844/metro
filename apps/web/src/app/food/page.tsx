'use client';

import { OfflineBundle, PUNE_METRO_DEFAULT_BUNDLE } from '@metrovoice/shared';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Navbar } from '@/components/Navbar';
import { ZomatoStationOrder } from '@/components/ZomatoStationOrder';
import { getOrInitBundle } from '@/lib/db';
import { useAppStore } from '@/store/useAppStore';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

export default function FoodBookingPage() {
  const { customStations, customLineStations, customAliases, voiceSpeed, ttsMuted } = useAppStore();
  const [selectedStationId, setSelectedStationId] = useState('stn-district-court');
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

      {spokenMsg && (
        <div className="rounded-lg border border-rose-700/60 bg-rose-950/30 p-3 text-sm text-rose-200">
          {spokenMsg}
        </div>
      )}

      <ZomatoStationOrder
        bundle={effectiveBundle}
        selectedStationId={selectedStationId}
        onSelectStationId={setSelectedStationId}
        onSpeak={speak}
      />
    </main>
  );
}
