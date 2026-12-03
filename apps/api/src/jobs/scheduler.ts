import { logger } from '../lib/logger.js';
import { refreshTrafficCorridors } from '../services/trafficProvider.js';
import { PatternCrowdProvider } from '../services/crowdProvider.js';
import { getSupabaseAdmin } from '../lib/supabase.js';

const crowdProvider = new PatternCrowdProvider();

export function startBackgroundJobs(): () => void {
  const trafficInterval = setInterval(() => {
    refreshTrafficCorridors().catch((err) => logger.warn({ err }, 'Traffic poller job error'));
  }, 5 * 60_000);

  const crowdInterval = setInterval(async () => {
    try {
      const supabase = getSupabaseAdmin();
      if (!supabase) return;
      const rows = [
        crowdProvider.estimateForStation('stn-district-court', 'line-1'),
        crowdProvider.estimateForStation('stn-swargate', 'line-1'),
        crowdProvider.estimateForStation('stn-hinjawadi-p1', 'line-3'),
      ];
      await supabase.from('crowd_levels').insert(rows);
    } catch (err) {
      logger.warn({ err }, 'Crowd estimator job error');
    }
  }, 10 * 60_000);

  return () => {
    clearInterval(trafficInterval);
    clearInterval(crowdInterval);
  };
}
