'use client';

import { OfflineBundle, PUNE_METRO_DEFAULT_BUNDLE, RouteEngine } from '@metrovoice/shared';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Navbar } from '@/components/Navbar';
import { getOrInitBundle } from '@/lib/db';
import { getStationName, UI_COPY } from '@/lib/i18n';
import { useAppStore } from '@/store/useAppStore';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

export default function LiveStatusPage() {
  const {
    language,
    originId,
    setOriginId,
    customStations,
    customLineStations,
    customAliases,
    voiceSpeed,
    ttsMuted,
  } = useAppStore();
  const copy = UI_COPY[language];
  const [crowdReportMsg, setCrowdReportMsg] = useState<string | null>(null);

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

  const routeEngine = useMemo(() => new RouteEngine(effectiveBundle), [effectiveBundle]);

  const originTiming = useMemo(() => {
    const lineEntry = effectiveBundle.line_stations.find((ls) => ls.station_id === originId);
    const lineId = lineEntry?.line_id ?? 'line-1';
    return { lineId, ...routeEngine.estimateWaitTime(lineId, new Date()) };
  }, [effectiveBundle.line_stations, originId, routeEngine]);

  const { data: alertsData } = useQuery({
    queryKey: ['alerts'],
    queryFn: async () => {
      const res = await fetch(`${API_URL}/alerts`);
      return res.ok ? res.json() : { data: [] };
    },
    retry: false,
  });

  const { data: crowdData } = useQuery({
    queryKey: ['crowd'],
    queryFn: async () => {
      const res = await fetch(`${API_URL}/crowd`);
      return res.ok ? res.json() : { data: [] };
    },
    retry: false,
  });

  const { data: trafficData } = useQuery({
    queryKey: ['traffic'],
    queryFn: async () => {
      const res = await fetch(`${API_URL}/traffic`);
      return res.ok ? res.json() : { data: [] };
    },
    retry: false,
  });

  const speak = (text: string) => {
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

      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
        <label className="text-xs text-zinc-400">
          Select Station for Timetable &amp; Crowd Reporting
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
      </div>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-white">{copy.liveTimetable} ({getStationName(stationMap.get(originId), language)})</h2>
            <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${originTiming.serviceActive ? 'bg-emerald-950 text-emerald-300' : 'bg-rose-950 text-rose-300'}`}>
              {originTiming.serviceActive ? 'Service Active' : 'Closed'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="rounded-xl bg-zinc-950 p-3">
              <div className="text-zinc-400">Next Train</div>
              <div className="text-base font-bold text-purple-300">~{originTiming.waitMin} min</div>
            </div>
            <div className="rounded-xl bg-zinc-950 p-3">
              <div className="text-zinc-400">First / Last</div>
              <div className="text-base font-bold text-white">{originTiming.firstTrain.slice(0, 5)}–{originTiming.lastTrain.slice(0, 5)}</div>
            </div>
            <div className="rounded-xl bg-zinc-950 p-3">
              <div className="text-zinc-400">Headway</div>
              <div className="text-base font-bold text-white">{originTiming.headwayMin} min</div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5 space-y-3">
          <h2 className="font-bold text-white">{copy.reportCrowd} ({getStationName(stationMap.get(originId), language)})</h2>
          <div className="grid grid-cols-4 gap-2">
            {(['low', 'moderate', 'high', 'severe'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  const msg = `Crowd report recorded for ${stationMap.get(originId)?.name_en}: ${lvl.toUpperCase()} (reported).`;
                  setCrowdReportMsg(msg);
                  speak(msg);
                }}
                className="rounded-xl border border-zinc-700 bg-zinc-950 py-2.5 text-xs font-semibold capitalize text-zinc-200 hover:border-purple-500"
              >
                {lvl}
              </button>
            ))}
          </div>
          {crowdReportMsg && <p className="text-xs text-emerald-300">{crowdReportMsg}</p>}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4">
          <h3 className="font-semibold text-white mb-2">{copy.serviceAlerts}</h3>
          <ul className="space-y-2 text-sm text-zinc-300">
            {(alertsData?.data ?? []).map((a: { id: string; title_en: string; title_mr?: string; title_hi?: string; severity: string }) => (
              <li key={a.id} className="rounded-lg bg-zinc-950 p-2.5">
                <span className="font-semibold uppercase text-xs text-amber-400">[{a.severity}] </span>
                {language === 'mr' ? a.title_mr || a.title_en : language === 'hi' ? a.title_hi || a.title_en : a.title_en}
              </li>
            ))}
            {(alertsData?.data ?? []).length === 0 && <li className="text-zinc-500">No active disruptions.</li>}
          </ul>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4">
          <h3 className="font-semibold text-white mb-2">{copy.crowdEstimates}</h3>
          <ul className="space-y-2 text-sm text-zinc-300">
            {(crowdData?.data ?? []).map((c: { station_id: string; level: string; source: string; occupancy_percent: number }, idx: number) => (
              <li key={idx} className="rounded-lg bg-zinc-950 p-2.5 flex justify-between">
                <span>{getStationName(stationMap.get(c.station_id), language) || c.station_id}</span>
                <span className="text-xs text-zinc-400">
                  {c.level.toUpperCase()} ({c.occupancy_percent}%) • <em>{c.source}</em>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4">
          <h3 className="font-semibold text-white mb-2">{copy.approachTraffic}</h3>
          <ul className="space-y-2 text-sm text-zinc-300">
            {(trafficData?.data ?? []).map((t: { corridor_name: string; congestion_level: string; delay_minutes: number }, idx: number) => (
              <li key={idx} className="rounded-lg bg-zinc-950 p-2.5 flex justify-between">
                <span className="truncate pr-2">{t.corridor_name}</span>
                <span className="text-xs text-zinc-400 shrink-0">
                  {t.congestion_level.toUpperCase()} (+{t.delay_minutes}m)
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
