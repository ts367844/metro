import 'dotenv/config';
import { z } from 'zod';

const EnvSchema = z.object({
  PORT: z.coerce.number().default(4000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  SUPABASE_URL: z.string().optional(),
  SUPABASE_ANON_KEY: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  FIREBASE_SERVICE_ACCOUNT_JSON: z.string().optional(),
  LLM_API_URL: z.string().default('https://api.openai.com/v1/chat/completions'),
  LLM_API_KEY: z.string().optional(),
  LLM_MODEL: z.string().default('gpt-4o-mini'),
  TRAFFIC_PROVIDER: z.enum(['google', 'tomtom', 'here', 'simulated']).default('simulated'),
  TRAFFIC_API_KEY: z.string().optional(),
});

export const env = EnvSchema.parse(process.env);
