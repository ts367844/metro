import {
  OfflineBundle,
  PUNE_METRO_DEFAULT_BUNDLE,
  RouteEngine,
  FareEngine,
  IntentParser,
} from '@metrovoice/shared';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { logger } from '../lib/logger.js';

let cachedBundle: OfflineBundle = PUNE_METRO_DEFAULT_BUNDLE;
let cacheLoadedAt = 0;
const CACHE_TTL_MS = 60_000;

export async function getActiveBundle(forceRefresh = false): Promise<OfflineBundle> {
  if (!forceRefresh && Date.now() - cacheLoadedAt < CACHE_TTL_MS) {
    return cachedBundle;
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    cachedBundle = PUNE_METRO_DEFAULT_BUNDLE;
    cacheLoadedAt = Date.now();
    return cachedBundle;
  }

  try {
    const [linesRes, stationsRes, aliasesRes, lsRes, icRes, schedRes, slabsRes, rulesRes, verRes] =
      await Promise.all([
        supabase.from('metro_lines').select('*'),
        supabase.from('stations').select('*'),
        supabase.from('station_aliases').select('station_id,language,text,is_primary,phonetic_key'),
        supabase.from('line_stations').select('*'),
        supabase.from('interchanges').select('*'),
        supabase.from('routes_schedules').select('*'),
        supabase.from('fare_slabs').select('*'),
        supabase.from('fare_rules').select('*'),
        supabase.from('data_versions').select('*').order('published_at', { ascending: false }).limit(1),
      ]);

    if (linesRes.error || stationsRes.error || !stationsRes.data?.length) {
      logger.warn('Supabase bundle query returned empty/error; using default snapshot');
      return cachedBundle;
    }

    const latestVersion = verRes.data?.[0];
    cachedBundle = {
      version: latestVersion?.version ?? '1.0.0',
      checksum: latestVersion?.checksum ?? 'supabase-live',
      generated_at: new Date().toISOString(),
      lines: linesRes.data,
      stations: stationsRes.data,
      aliases: aliasesRes.data ?? [],
      line_stations: lsRes.data ?? [],
      interchanges: icRes.data ?? [],
      schedules: schedRes.data ?? [],
      fare_slabs: slabsRes.data ?? [],
      fare_rules: rulesRes.data ?? [],
    };
    cacheLoadedAt = Date.now();
  } catch (err) {
    logger.warn({ err }, 'Failed to refresh bundle from Supabase; serving cached bundle');
  }

  return cachedBundle;
}

export async function getEngines(): Promise<{
  bundle: OfflineBundle;
  routeEngine: RouteEngine;
  fareEngine: FareEngine;
  intentParser: IntentParser;
}> {
  const bundle = await getActiveBundle();
  return {
    bundle,
    routeEngine: new RouteEngine(bundle),
    fareEngine: new FareEngine(bundle.fare_slabs, bundle.fare_rules),
    intentParser: new IntentParser(bundle.stations, bundle.aliases),
  };
}
