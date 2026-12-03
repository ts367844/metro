'use client';

import { RouteResult, Station } from '@metrovoice/shared';
import { useMemo, useState } from 'react';

export function TripModeCard({
  route,
  stations,
  onSpeak,
  onClose,
}: {
  route: RouteResult;
  stations: Station[];
  onSpeak: (text: string) => void;
  onClose: () => void;
}) {
  const stationMap = useMemo(() => new Map(stations.map((s) => [s.id, s])), [stations]);
  const orderedIds = useMemo(
    () => route.segments.flatMap((seg, idx) => (idx === 0 ? seg.station_ids : seg.station_ids.slice(1))),
    [route],
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [boarded, setBoarded] = useState(false);

  const currentStation = stationMap.get(orderedIds[currentIndex] ?? '');
  const destStation = stationMap.get(route.destination_station_id);
  const stopsRemaining = Math.max(0, orderedIds.length - 1 - currentIndex);
  const isUnderground = currentStation?.level === 'underground';

  const handleBoarded = () => {
    setBoarded(true);
    onSpeak(`Boarded. ${stopsRemaining} stops to ${destStation?.name_en ?? 'destination'}.`);
  };

  const handleNextStop = () => {
    if (currentIndex >= orderedIds.length - 1) return;
    const nextIdx = currentIndex + 1;
    setCurrentIndex(nextIdx);
    const rem = Math.max(0, orderedIds.length - 1 - nextIdx);
    if (rem === 2) {
      onSpeak(`Approaching ${destStation?.name_en ?? 'destination'} in 2 stops.`);
    } else if (rem === 1) {
      onSpeak(`Next stop is ${destStation?.name_en ?? 'destination'}. Prepare to exit.`);
    } else if (rem === 0) {
      onSpeak(`Arrived at ${destStation?.name_en ?? 'destination'}.`);
    }
  };

  return (
    <section className="rounded-2xl border-2 border-purple-500 bg-zinc-950 p-6 space-y-4 shadow-xl">
      <div className="flex items-center justify-between">
        <span className="rounded-full bg-purple-900/60 px-3 py-1 text-xs font-semibold text-purple-200">
          {isUnderground ? 'Underground: Timetable Mode' : 'Active Trip Mode'}
        </span>
        <button onClick={onClose} className="text-xs text-zinc-400 hover:text-white">
          End Trip
        </button>
      </div>

      <div className="text-center space-y-1">
        <div className="text-xs uppercase tracking-wider text-zinc-400">Destination</div>
        <div className="text-3xl font-extrabold text-white">{destStation?.name_en}</div>
        <div className="text-xl font-bold text-emerald-400">
          {stopsRemaining} {stopsRemaining === 1 ? 'stop' : 'stops'} left • ~{stopsRemaining * 2} min
        </div>
        <div className="text-sm text-zinc-400">
          Current: <span className="text-zinc-200 font-medium">{currentStation?.name_en}</span>
          {boarded ? ' (Boarded)' : ''}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={handleBoarded}
          disabled={boarded}
          className="rounded-xl bg-emerald-600 py-3 font-semibold text-white disabled:opacity-50"
        >
          {boarded ? 'Boarded ✓' : 'I Boarded'}
        </button>
        <button
          onClick={handleNextStop}
          disabled={stopsRemaining === 0}
          className="rounded-xl bg-purple-600 py-3 font-semibold text-white disabled:opacity-50"
        >
          Advance Next Stop
        </button>
      </div>
    </section>
  );
}
