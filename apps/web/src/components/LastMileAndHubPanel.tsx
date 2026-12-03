'use client';

import { RouteResult, Station } from '@metrovoice/shared';
import { useMemo, useState } from 'react';
import { getStationName, UI_COPY } from '@/lib/i18n';
import { useAppStore } from '@/store/useAppStore';

interface LandmarkOption {
  name: string;
  distanceKm: number;
  pmpmlRoute: string;
}

const STATION_LANDMARKS: Record<string, LandmarkOption[]> = {
  'stn-hinjawadi-p1': [
    { name: 'Infosys Campus (Phase 2)', distanceKm: 3.5, pmpmlRoute: '115 / Metro Feeder' },
    { name: 'Wipro Circle', distanceKm: 2.2, pmpmlRoute: '327' },
    { name: 'Wakad Bridge', distanceKm: 2.8, pmpmlRoute: '115' },
  ],
  'stn-swargate': [
    { name: 'Sarasbaug / Peshwe Park', distanceKm: 1.2, pmpmlRoute: '1 / 2' },
    { name: 'Katraj Chowk', distanceKm: 5.5, pmpmlRoute: '2 / 11' },
    { name: 'Bibwewadi', distanceKm: 3.8, pmpmlRoute: '50' },
  ],
  'stn-shivajinagar': [
    { name: 'FC Road / Fergusson College', distanceKm: 1.8, pmpmlRoute: '2 / 108' },
    { name: 'COEP Technological Univ', distanceKm: 0.7, pmpmlRoute: 'Walk / 11' },
    { name: 'Model Colony', distanceKm: 2.0, pmpmlRoute: '5' },
  ],
  'stn-district-court': [
    { name: 'Shaniwar Wada', distanceKm: 1.1, pmpmlRoute: '2 / 10' },
    { name: 'JM Road / Balgandharva', distanceKm: 1.6, pmpmlRoute: '50 / 94' },
  ],
  'stn-vanaz': [
    { name: 'Chandani Chowk', distanceKm: 2.6, pmpmlRoute: '64 / 82' },
    { name: 'MIT World Peace Univ', distanceKm: 2.0, pmpmlRoute: '64' },
  ],
  'stn-ramwadi': [
    { name: 'Viman Nagar / Phoenix Mall', distanceKm: 2.4, pmpmlRoute: '158 / 165' },
    { name: 'Kharadi EON IT Park', distanceKm: 5.2, pmpmlRoute: '165' },
  ],
  'stn-pcmc': [
    { name: 'Akurdi / Nigdi Pradhikaran', distanceKm: 4.0, pmpmlRoute: '304 / 317' },
    { name: 'Chinchwad Station', distanceKm: 2.5, pmpmlRoute: '301' },
  ],
  'stn-pune-railway': [
    { name: 'Koregaon Park (Lane 5)', distanceKm: 2.9, pmpmlRoute: '5 / 158' },
    { name: 'MG Road / Camp', distanceKm: 2.1, pmpmlRoute: '1 / 204' },
  ],
};

interface HubParkingStatus {
  stationId: string;
  name: string;
  twoWheeler: 'Available' | 'Filling Fast' | 'Full';
  fourWheeler: 'Available' | 'Filling Fast' | 'Limited';
  evChargers: number;
}

const HUB_PARKING: HubParkingStatus[] = [
  { stationId: 'stn-pcmc', name: 'PCMC Bhavan', twoWheeler: 'Available', fourWheeler: 'Available', evChargers: 4 },
  { stationId: 'stn-vanaz', name: 'Vanaz', twoWheeler: 'Filling Fast', fourWheeler: 'Available', evChargers: 2 },
  { stationId: 'stn-district-court', name: 'District Court', twoWheeler: 'Filling Fast', fourWheeler: 'Limited', evChargers: 6 },
  { stationId: 'stn-swargate', name: 'Swargate', twoWheeler: 'Full', fourWheeler: 'Limited', evChargers: 4 },
  { stationId: 'stn-ramwadi', name: 'Ramwadi', twoWheeler: 'Available', fourWheeler: 'Available', evChargers: 2 },
  { stationId: 'stn-hinjawadi-p1', name: 'Hinjawadi Phase I', twoWheeler: 'Filling Fast', fourWheeler: 'Available', evChargers: 4 },
];

export function getCoachPositionTip(route: RouteResult | null, destStation?: Station): {
  coach: string;
  reason: string;
} {
  if (route && route.interchanges.some((ic) => ic.station_id === 'stn-district-court')) {
    return {
      coach: 'Middle Coach (C2 / C3)',
      reason: 'Closest to the central District Court interchange subway & escalators between Purple, Aqua, and Line 3.',
    };
  }
  if (destStation?.id === 'stn-swargate') {
    return {
      coach: 'Front Coach (C1)',
      reason: 'Direct access to Gate 1 escalator towards Swargate MSRTC Bus Stand.',
    };
  }
  if (destStation?.id === 'stn-shivajinagar') {
    return {
      coach: 'Rear Coach (C3)',
      reason: 'Shortest walk to Shivajinagar Railway Station & MSRTC concourse.',
    };
  }
  return {
    coach: 'Middle Coach (C2)',
    reason: 'Balanced access to main concourse lifts and exit escalators.',
  };
}

export function LastMileAndHubPanel({
  originStation,
  destStation,
  route,
  onSpeak,
}: {
  originStation?: Station;
  destStation?: Station;
  route: RouteResult | null;
  onSpeak: (text: string) => void;
}) {
  const { language } = useAppStore();
  const copy = UI_COPY[language];
  const landmarks = useMemo(
    () =>
      STATION_LANDMARKS[destStation?.id ?? ''] ?? [
        { name: `${destStation?.name_en ?? 'Station'} Nearby Area`, distanceKm: 2.0, pmpmlRoute: 'Local Feeder' },
      ],
    [destStation],
  );

  const [selectedLandmarkIdx, setSelectedLandmarkIdx] = useState(0);
  const [mode, setMode] = useState<'auto' | 'pmpml'>('auto');

  const activeLandmark = landmarks[selectedLandmarkIdx] ?? landmarks[0];
  const autoFare = Math.max(25, Math.round(25 + Math.max(0, activeLandmark.distanceKm - 1.5) * 17));
  const pmpmlFare = activeLandmark.distanceKm <= 3 ? 10 : 15;
  const lastMileFare = mode === 'auto' ? autoFare : pmpmlFare;
  const lastMileMin = mode === 'auto' ? Math.max(5, Math.round(activeLandmark.distanceKm * 3.5)) : Math.max(8, Math.round(activeLandmark.distanceKm * 5));

  const metroFare = route?.fare.final_fare_inr ?? 30;
  const totalDoorToDoorFare = metroFare + lastMileFare;
  const totalDoorToDoorMin = (route?.total_eta_min ?? 20) + lastMileMin;

  const coachTip = getCoachPositionTip(route, destStation);

  return (
    <section className="space-y-4">
      {/* 1. Last-Mile PMPML + Auto Fare Estimator & Coach Position Tip */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white">{copy.lastMileTitle}</h3>
            <span className="text-[11px] text-zinc-400">{getStationName(destStation, language)}</span>
          </div>

          <label className="block text-xs text-zinc-400">
            {copy.finalLandmark}
            <select
              value={selectedLandmarkIdx}
              onChange={(e) => setSelectedLandmarkIdx(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 p-2 text-sm text-white"
            >
              {landmarks.map((lm, i) => (
                <option key={lm.name} value={i}>
                  {lm.name} ({lm.distanceKm} km • PMPML {lm.pmpmlRoute})
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setMode('auto')}
              className={`rounded-xl py-2 border ${
                mode === 'auto'
                  ? 'border-amber-500 bg-amber-950/40 text-amber-200'
                  : 'border-zinc-700 bg-zinc-950 text-zinc-400'
              }`}
            >
              🛺 Auto-Rickshaw (~₹{autoFare})
            </button>
            <button
              type="button"
              onClick={() => setMode('pmpml')}
              className={`rounded-xl py-2 border ${
                mode === 'pmpml'
                  ? 'border-emerald-500 bg-emerald-950/40 text-emerald-200'
                  : 'border-zinc-700 bg-zinc-950 text-zinc-400'
              }`}
            >
              🚌 PMPML Feeder (~₹{pmpmlFare})
            </button>
          </div>

          <div className="rounded-xl bg-zinc-950 p-3 flex items-center justify-between">
            <div className="text-xs text-zinc-300">
              <div>
                Metro (₹{metroFare}) + {mode === 'auto' ? 'Auto' : 'PMPML'} (₹{lastMileFare})
              </div>
              <div className="text-base font-extrabold text-emerald-400">
                Total: ₹{totalDoorToDoorFare} • ~{totalDoorToDoorMin} min
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onSpeak(
                  `Door to door to ${activeLandmark.name}: ${totalDoorToDoorFare} rupees, about ${totalDoorToDoorMin} minutes.`,
                )
              }
              className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-700"
            >
              🔊 Speak
            </button>
          </div>
        </div>

        {/* 2. Peak-Hour Coach Position Tip */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5 space-y-3 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white">{copy.coachTipTitle}</h3>
              <span className="rounded-full bg-purple-950 px-2.5 py-0.5 text-[10px] font-semibold text-purple-300 border border-purple-700/60">
                Smart Boarding
              </span>
            </div>
            <div className="rounded-xl border border-purple-700/50 bg-purple-950/20 p-3.5">
              <div className="text-xs text-purple-300 uppercase font-semibold">Recommended Coach</div>
              <div className="text-xl font-extrabold text-white mt-0.5">{coachTip.coach}</div>
              <p className="text-xs text-zinc-300 mt-1">{coachTip.reason}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
            {['Front (C1)', 'Middle (C2)', 'Rear (C3)'].map((c) => {
              const active = coachTip.coach.toLowerCase().includes(c.split(' ')[0].toLowerCase());
              return (
                <div
                  key={c}
                  className={`rounded-lg py-2 font-semibold border ${
                    active
                      ? 'border-purple-500 bg-purple-600/30 text-white'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-500'
                  }`}
                >
                  {c}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. Parking Availability & EV Charging Indicator */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-white">{copy.parkingTitle}</h3>
          <span className="text-[11px] text-zinc-400">
            {getStationName(originStation, language)}
          </span>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3">
          {HUB_PARKING.map((hub) => {
            const isSelected = hub.stationId === originStation?.id || hub.stationId === destStation?.id;
            return (
              <div
                key={hub.stationId}
                className={`rounded-xl border p-3 text-xs space-y-1.5 ${
                  isSelected ? 'border-emerald-600/70 bg-emerald-950/20' : 'border-zinc-800 bg-zinc-950'
                }`}
              >
                <div className="font-bold text-white flex items-center justify-between">
                  <span>{hub.name}</span>
                  <span className="text-emerald-300">⚡ {hub.evChargers} EV</span>
                </div>
                <div className="flex justify-between text-zinc-300">
                  <span>2W: {hub.twoWheeler}</span>
                  <span>4W: {hub.fourWheeler}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
