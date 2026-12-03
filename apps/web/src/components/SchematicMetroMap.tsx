'use client';

import { OfflineBundle, Station } from '@metrovoice/shared';
import { getLineName, getStationName } from '@/lib/i18n';
import { useAppStore } from '@/store/useAppStore';

export function SchematicMetroMap({
  bundle,
  highlightStationIds = [],
  onSelectStation,
}: {
  bundle: OfflineBundle;
  highlightStationIds?: string[];
  onSelectStation: (station: Station) => void;
}) {
  const { language } = useAppStore();
  const stationMap = new Map(bundle.stations.map((s) => [s.id, s]));

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-white">Schematic Network Map</h3>
        <span className="text-xs text-zinc-400">Click any station for gates, amenities &amp; timings</span>
      </div>

      <div className="space-y-4">
        {bundle.lines.map((line) => {
          const lineStops = bundle.line_stations
            .filter((ls) => ls.line_id === line.id)
            .sort((a, b) => a.ordering - b.ordering);

          return (
            <div key={line.id} className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs">
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: line.color_hex }} />
                <span className="font-semibold text-zinc-200">{getLineName(line, language)}</span>
                <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] uppercase text-zinc-400">
                  {line.status}
                </span>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                {lineStops.map((ls, idx) => {
                  const stn = stationMap.get(ls.station_id);
                  if (!stn) return null;
                  const isHighlighted = highlightStationIds.includes(stn.id);
                  return (
                    <div key={`${line.id}-${stn.id}`} className="flex items-center shrink-0">
                      <button
                        type="button"
                        onClick={() => onSelectStation(stn)}
                        className={`rounded-lg border px-2.5 py-1.5 text-left text-xs transition ${
                          isHighlighted
                            ? 'border-amber-400 bg-amber-950/50 text-amber-200'
                            : stn.is_interchange
                              ? 'border-pink-500/70 bg-pink-950/30 text-pink-200'
                              : 'border-zinc-700 bg-zinc-950 text-zinc-300 hover:border-zinc-500'
                        }`}
                      >
                        <div className="font-medium whitespace-nowrap">{getStationName(stn, language)}</div>
                        <div className="text-[10px] text-zinc-400">
                          {stn.level === 'underground' ? 'UG' : 'EL'}
                          {stn.is_interchange ? ' • Interchange' : ''}
                        </div>
                      </button>
                      {idx < lineStops.length - 1 && (
                        <div className="h-0.5 w-4 shrink-0" style={{ backgroundColor: line.color_hex }} />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
