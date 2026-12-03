import Dexie, { type Table } from 'dexie';
import { OfflineBundle, PUNE_METRO_DEFAULT_BUNDLE } from '@metrovoice/shared';

export interface BundleRecord {
  id: string;
  version: string;
  bundle: OfflineBundle;
  updatedAt: number;
}

class MetroOfflineDb extends Dexie {
  bundles!: Table<BundleRecord, string>;

  constructor() {
    super('MetroVoicePuneDB');
    this.version(1).stores({
      bundles: 'id, version, updatedAt',
    });
  }
}

export const offlineDb = new MetroOfflineDb();

export async function getOrInitBundle(apiBaseUrl?: string): Promise<OfflineBundle> {
  if (typeof window === 'undefined') return PUNE_METRO_DEFAULT_BUNDLE;

  const existing = await offlineDb.bundles.get('active');
  if (apiBaseUrl && navigator.onLine) {
    try {
      const verRes = await fetch(`${apiBaseUrl}/static/version`);
      if (verRes.ok) {
        const ver = (await verRes.json()) as { version: string };
        if (!existing || existing.version !== ver.version) {
          const bundleRes = await fetch(`${apiBaseUrl}/static/bundle`);
          if (bundleRes.ok) {
            const bundle = (await bundleRes.json()) as OfflineBundle;
            await offlineDb.bundles.put({
              id: 'active',
              version: bundle.version,
              bundle,
              updatedAt: Date.now(),
            });
            return bundle;
          }
        }
      }
    } catch {
      // Offline or API unreachable: fall back to IndexedDB or bundled snapshot
    }
  }

  return existing?.bundle ?? PUNE_METRO_DEFAULT_BUNDLE;
}
