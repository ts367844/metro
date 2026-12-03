import { z } from 'zod';

export const IntentTypeSchema = z.enum([
  'FIND_ROUTE',
  'GET_FARE',
  'NEXT_TRAIN',
  'FIRST_LAST_TRAIN',
  'STATION_INFO',
  'NEAREST_EXIT',
  'STOPS_COUNT',
  'WHICH_PLATFORM',
  'CROWD_CHECK',
  'TRAFFIC_CHECK',
  'ALERTS_CHECK',
  'ORDER_ZOMATO',
  'BOARDED_TRAIN',
  'REPEAT_LAST',
  'SPEAK_SLOWER',
  'SPEAK_LOUDER',
  'SOS_HELP',
  'UNKNOWN',
]);

export type IntentType = z.infer<typeof IntentTypeSchema>;

export const StructuredIntentSchema = z.object({
  intent: IntentTypeSchema,
  origin_station_id: z.string().nullable().default(null),
  destination_station_id: z.string().nullable().default(null),
  station_id: z.string().nullable().default(null),
  line_id: z.string().nullable().default(null),
  preference: z.enum(['fastest', 'fewest_stops', 'fewest_interchanges']).default('fastest'),
  rider_type: z.enum(['regular', 'smart_card', 'student', 'weekend_discount']).default('regular'),
  language: z.enum(['en', 'mr', 'hi']).default('en'),
  confidence: z.number().min(0).max(1),
  needs_confirmation: z.boolean().default(false),
  ambiguity_candidates: z
    .array(
      z.object({
        station_id: z.string(),
        name: z.string(),
        score: z.number(),
      }),
    )
    .default([]),
  raw_text: z.string(),
  source: z.enum(['on_device', 'llm_fallback']).default('on_device'),
});

export type StructuredIntent = z.infer<typeof StructuredIntentSchema>;

export const VoiceIntentRequestSchema = z.object({
  text: z.string().min(1).max(500),
  locale: z.enum(['en', 'mr', 'hi']).default('en'),
  context: z
    .object({
      current_station_id: z.string().optional(),
      active_route_destination_id: z.string().optional(),
    })
    .optional(),
});

export type VoiceIntentRequest = z.infer<typeof VoiceIntentRequestSchema>;
