import {
  StructuredIntent,
  StructuredIntentSchema,
  VoiceIntentRequest,
} from '@metrovoice/shared';
import { env } from '../config/env.js';
import { getEngines } from './transitDataService.js';

export async function resolveVoiceIntent(input: VoiceIntentRequest): Promise<StructuredIntent> {
  const { intentParser, bundle } = await getEngines();
  const localResult = intentParser.parse(input.text, input.locale, input.context);

  // If on-device parser is confident or no LLM key is configured, return immediately
  if (localResult.confidence >= 0.75 || !env.LLM_API_KEY) {
    return localResult;
  }

  try {
    const stationNames = bundle.stations.map((s) => `${s.id}:${s.name_en}`).join(', ');
    const response = await fetch(env.LLM_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.LLM_API_KEY}`,
      },
      body: JSON.stringify({
        model: env.LLM_MODEL,
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `Extract a Pune Metro intent JSON matching StructuredIntentSchema. Valid station_ids: ${stationNames}. Return JSON only.`,
          },
          {
            role: 'user',
            content: `locale=${input.locale}; text=${input.text}`,
          },
        ],
      }),
    });

    if (!response.ok) return localResult;
    const json = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = json.choices?.[0]?.message?.content;
    if (!content) return localResult;

    const parsed = StructuredIntentSchema.parse({
      ...JSON.parse(content),
      raw_text: input.text,
      language: input.locale,
      source: 'llm_fallback',
    });
    return parsed;
  } catch {
    return localResult;
  }
}
