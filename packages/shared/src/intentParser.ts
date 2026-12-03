import { IntentType, StructuredIntent } from './intentSchema.js';
import { StationMatcher } from './stationMatcher.js';
import { Station, StationAlias, SupportedLanguage } from './types.js';

export class IntentParser {
  private readonly matcher: StationMatcher;

  constructor(stations: Station[], aliases: StationAlias[]) {
    this.matcher = new StationMatcher(stations, aliases);
  }

  parse(
    rawText: string,
    locale: SupportedLanguage = 'en',
    context?: { current_station_id?: string; active_route_destination_id?: string },
  ): StructuredIntent {
    const text = rawText.trim();
    const lower = text.toLowerCase();

    // 1. Voice control commands (immediate, high confidence)
    if (/\b(repeat|say again|punha sanga|पुन्हा सांगा|फिर से बोलो|दोहराओ)\b/i.test(lower)) {
      return this.baseIntent('REPEAT_LAST', rawText, locale, 0.96);
    }
    if (/\b(slower|slow down|halu bola|हळू बोला|धीरे बोलो)\b/i.test(lower)) {
      return this.baseIntent('SPEAK_SLOWER', rawText, locale, 0.96);
    }
    if (/\b(louder|volume up|mothyane bola|मोठ्याने बोला|तेज बोलो)\b/i.test(lower)) {
      return this.baseIntent('SPEAK_LOUDER', rawText, locale, 0.96);
    }
    if (/\b(sos|emergency|helpline|madat|मदत|हेल्पलाइन)\b/i.test(lower)) {
      return this.baseIntent('SOS_HELP', rawText, locale, 0.95);
    }
    if (/\b(i boarded|boarded|on the train|मी बसलो|बसलो आहे|मैं चढ़ गया)\b/i.test(lower)) {
      return this.baseIntent('BOARDED_TRAIN', rawText, locale, 0.94);
    }

    // 2. Clean conversational filler & match Route / Fare / Stops / Platform patterns
    const cleaned = text
      .replace(/^(hi|hello|hey|ok|okay|please|can you|could you|tell me|what is|what's|i want to|i need to|take me|how to|how do i|go|reach|travel|get)\s+/gi, '')
      .replace(/^(the|a)\s+/gi, '')
      .trim();

    const betweenMatch = cleaned.match(/between\s+(.+?)\s+and\s+(.+)/i);
    const reverseFromMatch = cleaned.match(/(?:reach|go to|travel to)\s+(.+?)\s+from\s+(.+)/i);
    const fromToMatch =
      betweenMatch ??
      (reverseFromMatch
        ? [reverseFromMatch[0], reverseFromMatch[2], reverseFromMatch[1]]
        : null) ??
      cleaned.match(/(?:from\s+)?(.+?)\s+(?:to|towards|->|ते|पासून\s+.+?\s+पर्यंत|से\s+.+?\s+तक)\s+(.+)/i) ??
      cleaned.match(/(.+?)\s+पासून\s+(.+?)\s+पर्यंत/i) ??
      cleaned.match(/(.+?)\s+से\s+(.+?)\s+तक/i);

    const isFare = /\b(fare|ticket|price|cost|kitna|kiti|तिकीट|भाडे|किराया)\b/i.test(lower);
    const isStops = /\b(how many stops|stops count|stations between|किती थांबे|कितने स्टेशन)\b/i.test(lower);
    const isPlatform = /\b(which platform|platform|फलाट|प्लेटफॉर्म)\b/i.test(lower);
    const isExit = /\b(exit|gate|nearest exit|बाहेर पडण्याचा मार्ग|गेट)\b/i.test(lower);
    const isCrowd = /\b(crowd|crowded|rush|गर्दी|भीड़)\b/i.test(lower);
    const isTraffic = /\b(traffic|jam|वाहतूक|ट्रैफिक)\b/i.test(lower);
    const isAlert = /\b(alert|delay|disruption|status|सूचना|अलर्ट)\b/i.test(lower);
    const isZomato = /\b(zomato|food|order food|meal|snack|झोमॅटो|जोमैटो|जेवण|खाना)\b/i.test(lower);
    const isFirstLast = /\b(first train|last train|पहिली गाडी|शेवटची गाडी|पहली ट्रेन|आखिरी ट्रेन)\b/i.test(lower);
    const isNextTrain = /\b(next train|timing|schedule|पुढची गाडी|वेळ|अगली ट्रेन)\b/i.test(lower);

    if (fromToMatch) {
      const rawOrigin = fromToMatch[1]
        .replace(/^(route|fare|ticket|stops|from|how much|how many|between|metro|train|go|going|travel|reach)\s+/gi, '')
        .replace(/\s+(from)$/i, '')
        .trim();
      const rawDest = fromToMatch[2]
        .replace(/\s+(fare|ticket|route|please|fastest|metro|train|station)$/gi, '')
        .trim();

      const originMatches = this.matcher.match(rawOrigin);
      const destMatches = this.matcher.match(rawDest);

      const originBest = originMatches[0];
      const destBest = destMatches[0];

      if (originBest && destBest) {
        const minScore = Math.min(originBest.score, destBest.score);
        const intentType: IntentType = isFare ? 'GET_FARE' : isStops ? 'STOPS_COUNT' : 'FIND_ROUTE';
        return {
          ...this.baseIntent(intentType, rawText, locale, minScore),
          origin_station_id: originBest.station_id,
          destination_station_id: destBest.station_id,
          preference: /\bfewest stops\b/i.test(lower)
            ? 'fewest_stops'
            : /\bfewest interchange/i.test(lower)
              ? 'fewest_interchanges'
              : 'fastest',
          rider_type: /\bsmart card\b/i.test(lower) ? 'smart_card' : 'regular',
          needs_confirmation: minScore < 0.72,
          ambiguity_candidates:
            minScore < 0.72
              ? [...originMatches, ...destMatches].map((m) => ({
                  station_id: m.station_id,
                  name: m.name_en,
                  score: m.score,
                }))
              : [],
        };
      }
    }

    // 3. Single-station queries
    const singleStationMatch = this.matcher.match(
      text
        .replace(/\b(next train|first train|last train|platform|exit|gate|crowd|traffic|zomato|order|food|at|from|for|to|in|which|nearest)\b/gi, ' ')
        .trim(),
    );
    const stationId = singleStationMatch[0]?.station_id ?? context?.current_station_id ?? null;
    const stationScore = singleStationMatch[0]?.score ?? (stationId ? 0.8 : 0.4);

    if (isZomato) {
      return { ...this.baseIntent('ORDER_ZOMATO', rawText, locale, stationScore), station_id: stationId };
    }
    if (isPlatform && stationId) {
      return { ...this.baseIntent('WHICH_PLATFORM', rawText, locale, stationScore), station_id: stationId };
    }
    if (isExit && stationId) {
      return { ...this.baseIntent('NEAREST_EXIT', rawText, locale, stationScore), station_id: stationId };
    }
    if (isCrowd) {
      return { ...this.baseIntent('CROWD_CHECK', rawText, locale, stationScore), station_id: stationId };
    }
    if (isTraffic) {
      return { ...this.baseIntent('TRAFFIC_CHECK', rawText, locale, stationScore), station_id: stationId };
    }
    if (isAlert) {
      return { ...this.baseIntent('ALERTS_CHECK', rawText, locale, 0.9), station_id: stationId };
    }
    if (isFirstLast) {
      return { ...this.baseIntent('FIRST_LAST_TRAIN', rawText, locale, stationScore), station_id: stationId };
    }
    if (isNextTrain) {
      return { ...this.baseIntent('NEXT_TRAIN', rawText, locale, stationScore), station_id: stationId };
    }

    if (singleStationMatch[0] && singleStationMatch[0].score >= 0.75) {
      return {
        ...this.baseIntent('STATION_INFO', rawText, locale, singleStationMatch[0].score),
        station_id: singleStationMatch[0].station_id,
      };
    }

    return this.baseIntent('UNKNOWN', rawText, locale, 0.25);
  }

  private baseIntent(
    intent: IntentType,
    rawText: string,
    language: SupportedLanguage,
    confidence: number,
  ): StructuredIntent {
    return {
      intent,
      origin_station_id: null,
      destination_station_id: null,
      station_id: null,
      line_id: null,
      preference: 'fastest',
      rider_type: 'regular',
      language,
      confidence: Number(confidence.toFixed(2)),
      needs_confirmation: false,
      ambiguity_candidates: [],
      raw_text: rawText,
      source: 'on_device',
    };
  }
}
