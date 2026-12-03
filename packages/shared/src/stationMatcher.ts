import { Station, StationAlias } from './types.js';

export interface StationMatchCandidate {
  station_id: string;
  name_en: string;
  matched_text: string;
  score: number; // 0..1
}

function normalize(input: string): string {
  return input
    .toLowerCase()
    .replace(/[.,/#!$%^&*;:{}=\-_`~()?]/g, ' ')
    .replace(/\b(metro|station|st|please|the|at|in|near)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

export class StationMatcher {
  private readonly stationMap = new Map<string, Station>();
  private readonly searchableEntries: Array<{ stationId: string; rawText: string; normText: string }> = [];

  constructor(stations: Station[], aliases: StationAlias[]) {
    for (const s of stations) {
      this.stationMap.set(s.id, s);
      for (const name of [s.name_en, s.name_mr, s.name_hi, s.code]) {
        if (name) {
          this.searchableEntries.push({
            stationId: s.id,
            rawText: name,
            normText: normalize(name),
          });
        }
      }
    }
    for (const a of aliases) {
      this.searchableEntries.push({
        stationId: a.station_id,
        rawText: a.text,
        normText: normalize(a.text),
      });
      if (a.phonetic_key) {
        this.searchableEntries.push({
          stationId: a.station_id,
          rawText: a.text,
          normText: normalize(a.phonetic_key),
        });
      }
    }
  }

  match(query: string, limit = 3): StationMatchCandidate[] {
    const q = normalize(query);
    if (!q) return [];

    const bestByStation = new Map<string, StationMatchCandidate>();

    for (const entry of this.searchableEntries) {
      if (!entry.normText) continue;
      let score = 0;
      if (entry.normText === q) {
        score = 1.0;
      } else if (entry.normText.includes(q) || q.includes(entry.normText)) {
        const ratio = Math.min(q.length, entry.normText.length) / Math.max(q.length, entry.normText.length);
        score = Math.max(0.78, ratio);
      } else {
        const dist = levenshtein(q, entry.normText);
        const maxLen = Math.max(q.length, entry.normText.length);
        score = maxLen === 0 ? 0 : Math.max(0, 1 - dist / maxLen);
      }

      const prev = bestByStation.get(entry.stationId);
      if (!prev || score > prev.score) {
        const station = this.stationMap.get(entry.stationId);
        if (station && score >= 0.45) {
          bestByStation.set(entry.stationId, {
            station_id: entry.stationId,
            name_en: station.name_en,
            matched_text: entry.rawText,
            score: Number(score.toFixed(3)),
          });
        }
      }
    }

    return Array.from(bestByStation.values())
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }
}
