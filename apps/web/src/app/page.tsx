'use client';

import {
  checkZomatoEligibility,
  IntentParser,
  OfflineBundle,
  PUNE_METRO_DEFAULT_BUNDLE,
  RouteEngine,
  StationMatcher,
  StructuredIntent,
  SupportedLanguage,
} from '@metrovoice/shared';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Navbar } from '@/components/Navbar';
import { TripModeCard } from '@/components/TripModeCard';
import { getOrInitBundle } from '@/lib/db';
import { getStationName, UI_COPY } from '@/lib/i18n';
import { useAppStore } from '@/store/useAppStore';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

export default function CommuterPage() {
  const {
    language,
    riderType,
    preference,
    voiceSpeed,
    ttsMuted,
    autoFillFromVoice,
    dpdpAccepted,
    originId,
    destId,
    lastRoute,
    savedPlaces,
    recentSearches,
    customStations,
    customLineStations,
    customAliases,
    setRiderType,
    setPreference,
    setVoiceSpeed,
    setAutoFillFromVoice,
    acceptDpdp,
    setOriginId,
    setDestId,
    setLastRoute,
    addRecentSearch,
    clearLocalData,
  } = useAppStore();
  const copy = UI_COPY[language];

  const { data: bundle = PUNE_METRO_DEFAULT_BUNDLE } = useQuery({
    queryKey: ['offline-bundle'],
    queryFn: () => getOrInitBundle(API_URL),
  });

  const [voiceText, setVoiceText] = useState('');
  const [spokenReply, setSpokenReply] = useState('');
  const [lastSpoken, setLastSpoken] = useState('');
  const [ttsNotice, setTtsNotice] = useState<string | null>(null);
  const [ambiguityOptions, setAmbiguityOptions] = useState<Array<{ station_id: string; name: string }>>([]);
  const [listening, setListening] = useState(false);
  const [recognitionRef, setRecognitionRef] = useState<{ stop: () => void } | null>(null);
  const [tripActive, setTripActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const effectiveBundle: OfflineBundle = useMemo(
    () => ({
      ...bundle,
      stations: [...bundle.stations, ...customStations],
      line_stations: [...bundle.line_stations, ...customLineStations],
      aliases: [...bundle.aliases, ...customAliases],
    }),
    [bundle, customStations, customLineStations, customAliases],
  );

  const routeEngine = useMemo(() => new RouteEngine(effectiveBundle), [effectiveBundle]);
  const intentParser = useMemo(
    () => new IntentParser(effectiveBundle.stations, effectiveBundle.aliases),
    [effectiveBundle],
  );
  const stationMatcher = useMemo(
    () => new StationMatcher(effectiveBundle.stations, effectiveBundle.aliases),
    [effectiveBundle],
  );
  const stationMap = useMemo(
    () => new Map(effectiveBundle.stations.map((s) => [s.id, s])),
    [effectiveBundle.stations],
  );

  const relatedMatches = useMemo(() => {
    if (!voiceText.trim()) return [];
    return stationMatcher.match(voiceText, 4);
  }, [voiceText, stationMatcher]);

  const fareComparison = useMemo(() => {
    if (!lastRoute) return [];
    const base = lastRoute.fare.base_fare_inr;
    return [
      { label: 'Regular QR', fare: base },
      { label: 'Smart Card (10% off)', fare: Math.max(9, Math.round(base * 0.9)) },
      { label: 'Weekend (15% off)', fare: Math.max(8, Math.round(base * 0.85)) },
      { label: 'Student (30% off)', fare: Math.max(7, Math.round(base * 0.7)) },
    ];
  }, [lastRoute]);

  const speakText = (text: string, lang: SupportedLanguage = language) => {
    setSpokenReply(text);
    setLastSpoken(text);
    setTtsNotice(null);
    if (ttsMuted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const targetLang = lang === 'mr' ? 'mr-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
    const voices = window.speechSynthesis.getVoices();
    const hasVoice = voices.some((v) => v.lang.toLowerCase().startsWith(lang));
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = voiceSpeed;
    if (!hasVoice && lang === 'mr') {
      utterance.lang = 'hi-IN';
      setTtsNotice('Marathi browser TTS voice unavailable; falling back to Hindi/English.');
    } else {
      utterance.lang = targetLang;
    }
    window.speechSynthesis.speak(utterance);
  };

  const computeRoute = (orig = originId, dest = destId, speakSummary = true) => {
    try {
      setErrorMsg(null);
      const res = routeEngine.findRoute({
        originStationId: orig,
        destinationStationId: dest,
        preference,
        riderType,
      });
      setLastRoute(res);
      addRecentSearch({
        originId: orig,
        destId: dest,
        originName: stationMap.get(orig)?.name_en ?? orig,
        destName: stationMap.get(dest)?.name_en ?? dest,
      });
      if (speakSummary) {
        const msg =
          language === 'mr'
            ? `${res.total_stops} थांबे, ${res.total_eta_min} मिनिटे, भाडे ${res.fare.final_fare_inr} रुपये.`
            : language === 'hi'
              ? `${res.total_stops} स्टॉप, ${res.total_eta_min} मिनट, किराया ${res.fare.final_fare_inr} रुपये.`
              : `${res.total_stops} stops, ${res.total_eta_min} minutes, fare ${res.fare.final_fare_inr} rupees.`;
        speakText(msg);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to compute route');
    }
  };

  const runVoiceOrTextQuery = async (raw: string) => {
    if (!raw.trim()) return;
    setVoiceText(raw);
    setAmbiguityOptions([]);
    let parsed: StructuredIntent = intentParser.parse(raw, language, {
      current_station_id: originId,
      active_route_destination_id: destId,
    });

    if (parsed.confidence < 0.72 && typeof navigator !== 'undefined' && navigator.onLine) {
      try {
        const res = await fetch(`${API_URL}/voice/intent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: raw,
            locale: language,
            context: { current_station_id: originId, active_route_destination_id: destId },
          }),
        });
        if (res.ok) parsed = (await res.json()) as StructuredIntent;
      } catch {
        // Keep on-device parse
      }
    }

    if (parsed.needs_confirmation && parsed.ambiguity_candidates.length > 0) {
      setAmbiguityOptions(parsed.ambiguity_candidates.map((c) => ({ station_id: c.station_id, name: c.name })));
      speakText(`Did you mean ${parsed.ambiguity_candidates[0].name}?`);
      return;
    }

    switch (parsed.intent) {
      case 'REPEAT_LAST':
        if (lastSpoken) speakText(lastSpoken);
        return;
      case 'SPEAK_SLOWER':
        setVoiceSpeed(voiceSpeed - 0.2);
        speakText('Speaking slower.');
        return;
      case 'SOS_HELP':
        speakText('Maha Metro helpline 1800 270 5501.');
        return;
      case 'FIND_ROUTE':
      case 'GET_FARE':
      case 'STOPS_COUNT':
        if (parsed.origin_station_id && parsed.destination_station_id) {
          setOriginId(parsed.origin_station_id);
          setDestId(parsed.destination_station_id);
          computeRoute(parsed.origin_station_id, parsed.destination_station_id, true);
          return;
        }
        break;
      case 'ORDER_ZOMATO': {
        const targetId = parsed.station_id ?? destId;
        const elig = checkZomatoEligibility(targetId, effectiveBundle);
        speakText(elig.eligible ? `Zomato pickup available at ${elig.station?.name_en}. Open Food Booking.` : elig.reason);
        return;
      }
      case 'STATION_INFO':
      case 'NEAREST_EXIT':
        if (parsed.station_id) {
          const stn = stationMap.get(parsed.station_id);
          if (stn) {
            if (autoFillFromVoice) setDestId(stn.id);
            const gate = stn.gates[0];
            speakText(gate ? `${stn.name_en}: ${gate.id} towards ${gate.direction}.` : `${stn.name_en} selected.`);
            return;
          }
        }
        break;
      default:
        break;
    }
    speakText('Try: Vanaz to Swargate, or use the tabs above for Map, Last-Mile, Live Status, and Food.');
  };

  const handleVoiceTrigger = () => {
    if (listening && recognitionRef) {
      recognitionRef.stop();
      setListening(false);
      return;
    }
    interface SpeechAlt { transcript: string; }
    interface SpeechResultItem { isFinal: boolean; length: number; [idx: number]: SpeechAlt; }
    interface SpeechRecognitionLike {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      continuous: boolean;
      onresult: ((event: { results: ArrayLike<SpeechResultItem> }) => void) | null;
      onerror: ((event: { error?: string }) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setErrorMsg('Web Speech API is not supported in this browser. Type your query below.');
      return;
    }
    setErrorMsg(null);
    const recognition = new SpeechRec();
    recognition.lang = language === 'mr' ? 'mr-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
    recognition.interimResults = true;
    recognition.maxAlternatives = 3;
    recognition.continuous = false;
    setRecognitionRef(recognition);
    setListening(true);

    recognition.onresult = (event) => {
      const lastResult = event.results[event.results.length - 1];
      if (!lastResult) return;
      const firstTranscript = lastResult[0]?.transcript ?? '';
      setVoiceText(firstTranscript);
      if (lastResult.isFinal) {
        setListening(false);
        let chosen = firstTranscript;
        for (let i = 0; i < lastResult.length; i++) {
          const alt = lastResult[i]?.transcript;
          if (!alt) continue;
          const testParse = intentParser.parse(alt, language, { current_station_id: originId });
          if (testParse.intent !== 'UNKNOWN' && testParse.confidence >= 0.7) {
            chosen = alt;
            break;
          }
        }
        runVoiceOrTextQuery(chosen);
      }
    };
    recognition.onerror = (event) => {
      setListening(false);
      setErrorMsg(`Voice error (${event.error ?? 'unknown'}). You can also type below.`);
    };
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const exportDpdpData = () => {
    const payload = JSON.stringify({ language, riderType, savedPlaces, recentSearches }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'metrovoice-pune-my-data.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 md:p-8">
      <Navbar />

      {!dpdpAccepted && (
        <section className="rounded-xl border border-amber-700/60 bg-amber-950/30 p-4 text-sm text-amber-200 flex flex-wrap items-center justify-between gap-3">
          <p>
            <strong>DPDP Privacy Notice:</strong> Voice queries run on-device when supported. No raw audio is stored or uploaded.
          </p>
          <button onClick={acceptDpdp} className="rounded-lg bg-amber-600 px-4 py-1.5 font-semibold text-black">
            Accept
          </button>
        </section>
      )}

      <section className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-zinc-400 font-medium">Quick Places:</span>
        {savedPlaces.map((p) => (
          <button
            key={p.id}
            onClick={() => {
              setDestId(p.stationId);
              computeRoute(originId, p.stationId, true);
            }}
            className="rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-zinc-200 hover:border-purple-500"
          >
            To {p.label} ({p.stationName})
          </button>
        ))}
        {recentSearches.map((r, i) => (
          <button
            key={i}
            onClick={() => {
              setOriginId(r.originId);
              setDestId(r.destId);
              computeRoute(r.originId, r.destId, false);
            }}
            className="rounded-full bg-zinc-800/80 px-3 py-1 text-zinc-300 hover:bg-zinc-700"
          >
            {r.originName} → {r.destName}
          </button>
        ))}
      </section>

      {tripActive && lastRoute && (
        <TripModeCard
          route={lastRoute}
          stations={effectiveBundle.stations}
          onSpeak={(t) => speakText(t)}
          onClose={() => setTripActive(false)}
        />
      )}

      <section className="grid gap-5 md:grid-cols-2">
        {/* Voice Assistant Card */}
        <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5 shadow-lg">
          <button
            onClick={handleVoiceTrigger}
            className={`w-full rounded-2xl py-4 text-base font-bold text-white shadow-lg transition ${
              listening
                ? 'animate-pulse bg-gradient-to-r from-rose-600 to-purple-600 ring-2 ring-rose-400'
                : 'bg-gradient-to-r from-purple-600 via-fuchsia-600 to-indigo-600 hover:opacity-95'
            }`}
          >
            {listening ? `🎙 ${copy.listening} (Tap to stop)` : `🎙 ${copy.voiceBtn}`}
          </button>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runVoiceOrTextQuery(voiceText);
            }}
            className="flex gap-2"
          >
            <input
              value={voiceText}
              onChange={(e) => setVoiceText(e.target.value)}
              placeholder='Type or speak e.g. "Vanaz to Swargate" or "स्वारगेट"'
              className="flex-1 rounded-xl border border-zinc-700 bg-zinc-950 p-2.5 text-sm text-white"
            />
            <button type="submit" className="rounded-xl bg-zinc-800 px-4 text-xs font-semibold text-white hover:bg-zinc-700">
              Ask
            </button>
          </form>

          {relatedMatches.length > 0 && (
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>Related Stations Detected</span>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoFillFromVoice}
                    onChange={(e) => setAutoFillFromVoice(e.target.checked)}
                  />
                  Auto-fill from voice
                </label>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {relatedMatches.map((m) => (
                  <div key={m.station_id} className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs">
                    <span className="text-zinc-200 font-medium">{m.name_en} ({Math.round(m.score * 100)}%)</span>
                    <button type="button" onClick={() => setOriginId(m.station_id)} className="rounded bg-purple-700 px-1.5 py-0.5 text-[10px] text-white">Origin</button>
                    <button type="button" onClick={() => setDestId(m.station_id)} className="rounded bg-emerald-700 px-1.5 py-0.5 text-[10px] text-white">Dest</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {spokenReply && (
            <div className="rounded-xl border border-purple-800/50 bg-zinc-950 p-3 text-sm space-y-2">
              <div className="text-purple-200 font-medium">{spokenReply}</div>
              {ttsNotice && <div className="text-xs text-amber-300">{ttsNotice}</div>}
              {ambiguityOptions.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {ambiguityOptions.map((opt) => (
                    <button key={opt.station_id} onClick={() => runVoiceOrTextQuery(opt.name)} className="rounded bg-amber-900/50 px-2.5 py-1 text-xs text-amber-200 border border-amber-700">
                      {opt.name}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <button onClick={() => speakText(lastSpoken)} className="rounded bg-zinc-800 px-2.5 py-1 text-xs">Repeat</button>
                <button onClick={() => { setVoiceSpeed(voiceSpeed - 0.15); speakText(lastSpoken); }} className="rounded bg-zinc-800 px-2.5 py-1 text-xs">Slower</button>
              </div>
            </div>
          )}
        </div>

        {/* Route Planner Card */}
        <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5 shadow-lg">
          <label className="block text-xs text-zinc-400">
            {copy.from}
            <select value={originId} onChange={(e) => setOriginId(e.target.value)} className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 p-2.5 text-sm text-white">
              {effectiveBundle.stations.map((s) => (
                <option key={s.id} value={s.id}>{getStationName(s, language)} ({s.status})</option>
              ))}
            </select>
          </label>

          <div className="flex justify-center -my-1">
            <button type="button" onClick={() => { const prev = originId; setOriginId(destId); setDestId(prev); }} className="rounded-full border border-zinc-700 bg-zinc-950 px-3 py-1 text-xs font-semibold text-zinc-300 hover:border-purple-500">
              {copy.swap}
            </button>
          </div>

          <label className="block text-xs text-zinc-400">
            {copy.to}
            <select value={destId} onChange={(e) => setDestId(e.target.value)} className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 p-2.5 text-sm text-white">
              {effectiveBundle.stations.map((s) => (
                <option key={s.id} value={s.id}>{getStationName(s, language)} ({s.status})</option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <select aria-label="Route preference" value={preference} onChange={(e) => setPreference(e.target.value as typeof preference)} className="rounded-xl border border-zinc-700 bg-zinc-950 p-2 text-xs text-white">
              <option value="fastest">Fastest</option>
              <option value="fewest_stops">Fewest Stops</option>
              <option value="fewest_interchanges">Fewest Interchanges</option>
            </select>
            <select aria-label="Rider type" value={riderType} onChange={(e) => setRiderType(e.target.value as typeof riderType)} className="rounded-xl border border-zinc-700 bg-zinc-950 p-2 text-xs text-white">
              <option value="regular">Regular (QR/Token)</option>
              <option value="smart_card">Smart Card (10% off)</option>
              <option value="student">Student Pass</option>
              <option value="weekend_discount">Weekend Discount</option>
            </select>
          </div>

          <button onClick={() => computeRoute()} className="w-full rounded-xl bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-500">
            {copy.findRoute}
          </button>

          <a href="tel:18002705501" className="block w-full rounded-xl border border-rose-700 bg-rose-950/40 py-2.5 text-center text-xs font-semibold text-rose-200">
            {copy.sos}
          </a>

          {errorMsg && <p className="text-sm text-rose-400">{errorMsg}</p>}
        </div>
      </section>

      {lastRoute && (
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-white">
              {lastRoute.total_eta_min} min • {lastRoute.total_stops} stops • ₹{lastRoute.fare.final_fare_inr}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <button onClick={() => setTripActive(true)} className="rounded-lg bg-purple-600 px-4 py-1.5 text-xs font-semibold text-white">
                Start Trip Mode
              </button>
              <Link href="/last-mile" className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-700">
                Last-Mile &amp; Coach Tip →
              </Link>
              <Link href="/map" className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-700">
                View on Map →
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
            {fareComparison.map((f) => (
              <div key={f.label} className="rounded-lg border border-zinc-800 bg-zinc-950 p-2.5">
                <div className="text-zinc-400">{f.label}</div>
                <div className="text-base font-bold text-emerald-400">₹{f.fare}</div>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            {lastRoute.segments.map((seg, i) => (
              <div key={i} className="rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-sm">
                <div className="font-semibold text-purple-300">
                  {seg.line_name_en} — {seg.direction} {seg.platform ? `(${seg.platform})` : ''}
                </div>
                <div className="text-zinc-300">
                  {seg.from_station_name} → {seg.to_station_name} ({seg.stops_count} stops, {seg.travel_time_min} min)
                </div>
              </div>
            ))}
            {lastRoute.interchanges.map((ic, i) => (
              <div key={i} className="rounded-lg border border-amber-700/50 bg-amber-950/20 p-3 text-xs text-amber-200">
                {ic.instruction_en}
              </div>
            ))}
          </div>
        </section>
      )}

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-4 text-xs text-zinc-500">
        <span>MetroVoice Pune • Offline Cache v{bundle.version} • Helpline: 1800-270-5501</span>
        <div className="flex gap-3">
          <button onClick={exportDpdpData} className="underline hover:text-zinc-300">Export My Data (DPDP)</button>
          <button onClick={clearLocalData} className="underline text-rose-400 hover:text-rose-300">Delete Local Data</button>
        </div>
      </footer>
    </main>
  );
}
