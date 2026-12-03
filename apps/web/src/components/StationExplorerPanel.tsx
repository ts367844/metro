'use client';

import { Station } from '@metrovoice/shared';

export function StationExplorerPanel({
  station,
  onSetOrigin,
  onSetDest,
  onClose,
}: {
  station: Station;
  onSetOrigin: (id: string) => void;
  onSetDest: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <section className="rounded-xl border border-purple-700/60 bg-zinc-900 p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">{station.name_en}</h2>
          <p className="text-xs text-zinc-400">
            {station.name_mr} • {station.name_hi} • {station.level.toUpperCase()} • {station.status}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => onSetOrigin(station.id)}
            className="rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-medium text-white"
          >
            Set Origin
          </button>
          <button
            onClick={() => onSetDest(station.id)}
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white"
          >
            Set Destination
          </button>
          <button onClick={onClose} className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs text-zinc-300">
            Close
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3 text-xs">
        <div className="rounded-lg bg-zinc-950 p-3 space-y-1.5">
          <div className="font-semibold text-zinc-200">Exits &amp; Gates</div>
          {station.gates.length === 0 && <div className="text-zinc-500">Gate info pending</div>}
          {station.gates.map((g) => (
            <div key={g.id} className="text-zinc-300">
              <span className="font-medium text-purple-300">{g.id}:</span> {g.direction}
            </div>
          ))}
        </div>

        <div className="rounded-lg bg-zinc-950 p-3 space-y-1.5">
          <div className="font-semibold text-zinc-200">Amenities</div>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(station.amenities).map(([key, avail]) => (
              <span
                key={key}
                className={`rounded px-2 py-0.5 ${
                  avail ? 'bg-emerald-950 text-emerald-300' : 'bg-zinc-800 text-zinc-500'
                }`}
              >
                {key.replace('_', ' ')}: {avail ? 'Yes' : 'No'}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-lg bg-zinc-950 p-3 space-y-1.5">
          <div className="font-semibold text-zinc-200">Feeder Buses &amp; Autos (Best-Effort)</div>
          <div className="text-zinc-300">
            PMPML Routes: {station.feeder_info.pmpml_routes.length ? station.feeder_info.pmpml_routes.join(', ') : 'N/A'}
          </div>
          <div className="text-zinc-300">
            Auto Stand: {station.feeder_info.auto_rickshaw_stand ? 'Available' : 'No'} • E-Rickshaw:{' '}
            {station.feeder_info.e_rickshaw_available ? 'Available' : 'No'}
          </div>
        </div>
      </div>
    </section>
  );
}
