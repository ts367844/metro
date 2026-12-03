'use client';

import {
  LineStation,
  OfflineBundle,
  Station,
  StationAlias,
  StationLevel,
  TransitStatus,
} from '@metrovoice/shared';
import { useState } from 'react';

export function AddStationModal({
  bundle,
  customStations,
  onAddStation,
  onAddAlias,
  onRemoveStation,
  onClose,
}: {
  bundle: OfflineBundle;
  customStations: Station[];
  onAddStation: (station: Station, lineStation: LineStation, aliases: StationAlias[]) => void;
  onAddAlias: (alias: StationAlias) => void;
  onRemoveStation: (id: string) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<'station' | 'alias'>('station');

  // New station fields
  const [nameEn, setNameEn] = useState('');
  const [nameMr, setNameMr] = useState('');
  const [lineId, setLineId] = useState(bundle.lines[0]?.id ?? 'line-1');
  const [level, setLevel] = useState<StationLevel>('elevated');
  const [status, setStatus] = useState<TransitStatus>('operational');
  const [aliasesInput, setAliasesInput] = useState('');

  // Alias to existing station fields
  const [targetStationId, setTargetStationId] = useState(bundle.stations[0]?.id ?? 'stn-swargate');
  const [newAliasText, setNewAliasText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleCreateStation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim()) return;

    const slug = nameEn
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const id = `stn-custom-${slug || Date.now()}`;
    const code = slug.slice(0, 5).toUpperCase() || 'CUST';

    const existingOnLine = bundle.line_stations
      .filter((ls) => ls.line_id === lineId)
      .sort((a, b) => a.ordering - b.ordering);
    const lastStop = existingOnLine[existingOnLine.length - 1];
    const nextOrdering = (lastStop?.ordering ?? 0) + 1;
    const nextDist = Number(((lastStop?.distance_from_start_km ?? 0) + 1.2).toFixed(2));
    const refStation = bundle.stations.find((s) => s.id === lastStop?.station_id);

    const newStation: Station = {
      id,
      code,
      name_en: nameEn.trim(),
      name_mr: nameMr.trim() || nameEn.trim(),
      name_hi: nameEn.trim(),
      lat: (refStation?.lat ?? 18.5284) + 0.008,
      lng: (refStation?.lng ?? 73.8548) + 0.008,
      level,
      status,
      is_interchange: false,
      gates: [{ id: 'Gate 1', direction: `${nameEn.trim()} Main Road` }],
      amenities: { lifts: true, escalators: true, washrooms: true, parking: false, wheelchair_access: true },
      feeder_info: {
        pmpml_routes: [],
        auto_rickshaw_stand: true,
        e_rickshaw_available: false,
        best_effort_note: 'User-added station',
      },
      source_url: 'user-added-local',
      verified_at: new Date().toISOString(),
      verification_status: 'unverified',
    };

    const newLineStation: LineStation = {
      line_id: lineId,
      station_id: id,
      ordering: nextOrdering,
      direction_forward: lastStop?.direction_forward ?? 'Forward',
      direction_reverse: lastStop?.direction_reverse ?? 'Reverse',
      distance_from_start_km: nextDist,
      travel_time_from_prev_min: 2,
      platform_forward: 'Platform 1',
      platform_reverse: 'Platform 2',
      status,
    };

    const parsedAliases: StationAlias[] = [
      { station_id: id, language: 'en', text: nameEn.trim(), is_primary: true, phonetic_key: nameEn.trim().toLowerCase() },
      ...aliasesInput
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean)
        .map((a) => ({
          station_id: id,
          language: 'en' as const,
          text: a,
          is_primary: false,
          phonetic_key: a.toLowerCase(),
        })),
    ];

    onAddStation(newStation, newLineStation, parsedAliases);
    setFeedback(`Added "${newStation.name_en}" to ${lineId}. You can now search or speak its name.`);
    setNameEn('');
    setNameMr('');
    setAliasesInput('');
  };

  const handleCreateAlias = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAliasText.trim()) return;
    onAddAlias({
      station_id: targetStationId,
      language: 'en',
      text: newAliasText.trim(),
      is_primary: false,
      phonetic_key: newAliasText.trim().toLowerCase(),
    });
    const targetName = bundle.stations.find((s) => s.id === targetStationId)?.name_en ?? targetStationId;
    setFeedback(`Added spoken/text alias "${newAliasText.trim()}" → ${targetName}.`);
    setNewAliasText('');
  };

  return (
    <section className="rounded-xl border border-emerald-700/60 bg-zinc-900 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-white">Add Station or Spoken Alias</h2>
          <p className="text-xs text-zinc-400">
            Added stations &amp; aliases are immediately recognized by voice, search, routing, and maps.
          </p>
        </div>
        <button onClick={onClose} className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs text-zinc-300">
          Close
        </button>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => setTab('station')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
            tab === 'station' ? 'bg-emerald-600 text-white' : 'bg-zinc-800 text-zinc-300'
          }`}
        >
          + Add New Station
        </button>
        <button
          onClick={() => setTab('alias')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
            tab === 'alias' ? 'bg-emerald-600 text-white' : 'bg-zinc-800 text-zinc-300'
          }`}
        >
          + Add Voice Alias to Station
        </button>
      </div>

      {tab === 'station' ? (
        <form onSubmit={handleCreateStation} className="grid gap-3 md:grid-cols-2">
          <input
            required
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder="Station Name (e.g. Nigdi / Katraj / Kothrud)"
            className="rounded-lg border border-zinc-700 bg-zinc-950 p-2.5 text-sm text-white"
          />
          <input
            value={nameMr}
            onChange={(e) => setNameMr(e.target.value)}
            placeholder="Marathi Name (optional, e.g. निगडी)"
            className="rounded-lg border border-zinc-700 bg-zinc-950 p-2.5 text-sm text-white"
          />
          <select
            value={lineId}
            onChange={(e) => setLineId(e.target.value)}
            className="rounded-lg border border-zinc-700 bg-zinc-950 p-2.5 text-sm text-white"
          >
            {bundle.lines.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name_en}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as StationLevel)}
              className="rounded-lg border border-zinc-700 bg-zinc-950 p-2.5 text-sm text-white"
            >
              <option value="elevated">Elevated</option>
              <option value="underground">Underground</option>
              <option value="at_grade">At Grade</option>
            </select>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TransitStatus)}
              className="rounded-lg border border-zinc-700 bg-zinc-950 p-2.5 text-sm text-white"
            >
              <option value="operational">Operational</option>
              <option value="under_construction">Under Construction</option>
              <option value="proposed">Proposed</option>
            </select>
          </div>
          <input
            value={aliasesInput}
            onChange={(e) => setAliasesInput(e.target.value)}
            placeholder="Comma-separated aliases (e.g. Bhakti Shakti, Nigdi Chowk)"
            className="md:col-span-2 rounded-lg border border-zinc-700 bg-zinc-950 p-2.5 text-sm text-white"
          />
          <button type="submit" className="md:col-span-2 rounded-lg bg-emerald-600 py-2.5 text-sm font-semibold text-white">
            Save Station
          </button>
        </form>
      ) : (
        <form onSubmit={handleCreateAlias} className="grid gap-3 md:grid-cols-2">
          <select
            value={targetStationId}
            onChange={(e) => setTargetStationId(e.target.value)}
            className="rounded-lg border border-zinc-700 bg-zinc-950 p-2.5 text-sm text-white"
          >
            {bundle.stations.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name_en}
              </option>
            ))}
          </select>
          <input
            required
            value={newAliasText}
            onChange={(e) => setNewAliasText(e.target.value)}
            placeholder="Spoken alias / landmark (e.g. Goodluck Chowk)"
            className="rounded-lg border border-zinc-700 bg-zinc-950 p-2.5 text-sm text-white"
          />
          <button type="submit" className="md:col-span-2 rounded-lg bg-emerald-600 py-2.5 text-sm font-semibold text-white">
            Save Alias
          </button>
        </form>
      )}

      {feedback && <p className="text-xs text-emerald-300">{feedback}</p>}

      {customStations.length > 0 && (
        <div className="border-t border-zinc-800 pt-3 space-y-2">
          <div className="text-xs font-semibold text-zinc-300">Your Added Stations ({customStations.length})</div>
          <div className="flex flex-wrap gap-2">
            {customStations.map((s) => (
              <span key={s.id} className="inline-flex items-center gap-2 rounded-full bg-zinc-800 px-3 py-1 text-xs text-zinc-200">
                {s.name_en}
                <button onClick={() => onRemoveStation(s.id)} className="text-rose-400 hover:text-rose-300">
                  ✕
                </button>
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
