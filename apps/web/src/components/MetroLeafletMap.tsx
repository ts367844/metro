'use client';

import { Station } from '@metrovoice/shared';
import { useEffect, useRef } from 'react';

export function MetroLeafletMap({
  stations,
  highlightIds = [],
}: {
  stations: Station[];
  highlightIds?: string[];
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mapInstance: import('leaflet').Map | null = null;
    let cancelled = false;

    async function init() {
      const L = await import('leaflet');
      if (cancelled || !containerRef.current) return;

      mapInstance = L.map(containerRef.current).setView([18.5284, 73.8548], 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
      }).addTo(mapInstance);

      stations.forEach((s) => {
        const isHighlighted = highlightIds.includes(s.id);
        L.circleMarker([s.lat, s.lng], {
          radius: s.is_interchange ? 9 : 6,
          color: isHighlighted ? '#f59e0b' : s.is_interchange ? '#ec4899' : '#7b2cbf',
          fillOpacity: 0.85,
        })
          .bindPopup(`<strong>${s.name_en}</strong><br/>${s.level} • ${s.status}`)
          .addTo(mapInstance!);
      });
    }

    init();
    return () => {
      cancelled = true;
      mapInstance?.remove();
    };
  }, [stations, highlightIds]);

  return (
    <div
      ref={containerRef}
      className="h-72 w-full rounded-xl border border-zinc-700 bg-zinc-900"
      aria-label="Pune Metro interactive station map"
    />
  );
}
