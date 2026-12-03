'use client';

import { OfflineBundle, PUNE_METRO_DEFAULT_BUNDLE, Station } from '@metrovoice/shared';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { AddStationModal } from '@/components/AddStationModal';
import { MetroLeafletMap } from '@/components/MetroLeafletMap';
import { Navbar } from '@/components/Navbar';
import { SchematicMetroMap } from '@/components/SchematicMetroMap';
import { StationExplorerPanel } from '@/components/StationExplorerPanel';
import { getOrInitBundle } from '@/lib/db';
import { getStationName, UI_COPY } from '@/lib/i18n';
import { useAppStore } from '@/store/useAppStore';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

export default function MapPage() {
  const {
    language,
    customStations,
    customLineStations,
    customAliases,
    lastRoute,
    setOriginId,
    setDestId,
    addCustomStation,
    addCustomAlias,
    removeCustomStation,
  } = useAppStore();
  const copy = UI_COPY[language];

  const [mapMode, setMapMode] = useState<'schematic' | 'geo'>('schematic');
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  const [showAddStation, setShowAddStation] = useState(false);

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

  const highlightIds = lastRoute
    ? Array.from(new Set(lastRoute.segments.flatMap((s) => s.station_ids)))
    : [];

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 md:p-8">
      <Navbar />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            onClick={() => setMapMode('schematic')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${
              mapMode === 'schematic' ? 'bg-purple-600 text-white' : 'bg-zinc-900 text-zinc-300 border border-zinc-800'
            }`}
          >
            {copy.mapSchematic}
          </button>
          <button
            onClick={() => setMapMode('geo')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${
              mapMode === 'geo' ? 'bg-purple-600 text-white' : 'bg-zinc-900 text-zinc-300 border border-zinc-800'
            }`}
          >
            {copy.mapGeo}
          </button>
        </div>

        <button
          onClick={() => setShowAddStation((v) => !v)}
          className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-600"
        >
          {copy.addStationBtn}
        </button>
      </div>

      {showAddStation && (
        <AddStationModal
          bundle={effectiveBundle}
          customStations={customStations}
          onAddStation={(stn, ls, aliases) => {
            addCustomStation(stn, ls, aliases);
            setDestId(stn.id);
          }}
          onAddAlias={addCustomAlias}
          onRemoveStation={removeCustomStation}
          onClose={() => setShowAddStation(false)}
        />
      )}

      {mapMode === 'schematic' ? (
        <SchematicMetroMap
          bundle={effectiveBundle}
          highlightStationIds={highlightIds}
          onSelectStation={(stn) => setSelectedStation(stn)}
        />
      ) : (
        <MetroLeafletMap stations={effectiveBundle.stations} highlightIds={highlightIds} />
      )}

      {selectedStation && (
        <StationExplorerPanel
          station={selectedStation}
          onSetOrigin={(id) => {
            setOriginId(id);
            setSelectedStation(null);
          }}
          onSetDest={(id) => {
            setDestId(id);
            setSelectedStation(null);
          }}
          onClose={() => setSelectedStation(null)}
        />
      )}
    </main>
  );
}
