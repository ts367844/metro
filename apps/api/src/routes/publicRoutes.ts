import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { VoiceIntentRequestSchema } from '@metrovoice/shared';
import { requireAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { getActiveBundle, getEngines } from '../services/transitDataService.js';
import { getTrafficReadings } from '../services/trafficProvider.js';
import { getCrowdLevels } from '../services/crowdProvider.js';
import { resolveVoiceIntent } from '../services/nluService.js';

export const publicRouter = Router();

const reportLimiter = rateLimit({
  windowMs: 60_000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

publicRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'metrovoice-api', timestamp: new Date().toISOString() });
});

publicRouter.get('/static/version', async (_req, res, next) => {
  try {
    const bundle = await getActiveBundle();
    res.json({
      version: bundle.version,
      checksum: bundle.checksum,
      generated_at: bundle.generated_at,
    });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/static/bundle', async (_req, res, next) => {
  try {
    const bundle = await getActiveBundle();
    res.json(bundle);
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/lines', async (_req, res, next) => {
  try {
    const bundle = await getActiveBundle();
    res.json({ data: bundle.lines });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/stations', async (req, res, next) => {
  try {
    const bundle = await getActiveBundle();
    const limit = Math.min(200, Math.max(1, Number(req.query.limit ?? 100)));
    const offset = Math.max(0, Number(req.query.offset ?? 0));
    const lineId = typeof req.query.lineId === 'string' ? req.query.lineId : undefined;

    let stations = bundle.stations;
    if (lineId) {
      const stationIds = new Set(
        bundle.line_stations.filter((ls) => ls.line_id === lineId).map((ls) => ls.station_id),
      );
      stations = stations.filter((s) => stationIds.has(s.id));
    }

    res.json({
      data: stations.slice(offset, offset + limit),
      pagination: { total: stations.length, limit, offset },
    });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/stations/:id', async (req, res, next) => {
  try {
    const bundle = await getActiveBundle();
    const station = bundle.stations.find((s) => s.id === req.params.id);
    if (!station) {
      throw new HttpError(404, 'STATION_NOT_FOUND', `Station ${req.params.id} not found`);
    }
    const lineEntries = bundle.line_stations.filter((ls) => ls.station_id === station.id);
    const interchanges = bundle.interchanges.filter((ic) => ic.station_id === station.id);
    res.json({ ...station, lines: lineEntries, interchanges });
  } catch (err) {
    next(err);
  }
});

const RouteBodySchema = z.object({
  origin: z.string().min(1),
  destination: z.string().min(1),
  preference: z.enum(['fastest', 'fewest_stops', 'fewest_interchanges']).default('fastest'),
  rider_type: z.enum(['regular', 'smart_card', 'student', 'weekend_discount']).default('regular'),
  depart_at: z.string().datetime().optional(),
});

publicRouter.post('/route', async (req, res, next) => {
  try {
    const body = RouteBodySchema.parse(req.body);
    const { routeEngine } = await getEngines();
    const result = routeEngine.findRoute({
      originStationId: body.origin,
      destinationStationId: body.destination,
      preference: body.preference,
      riderType: body.rider_type,
      departAt: body.depart_at ? new Date(body.depart_at) : new Date(),
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

const FareBodySchema = z.object({
  origin: z.string().min(1).optional(),
  destination: z.string().min(1).optional(),
  distance_km: z.number().nonnegative().optional(),
  rider_type: z.enum(['regular', 'smart_card', 'student', 'weekend_discount']).default('regular'),
});

publicRouter.post('/fare', async (req, res, next) => {
  try {
    const body = FareBodySchema.parse(req.body);
    const { routeEngine, fareEngine } = await getEngines();

    if (body.origin && body.destination) {
      const route = routeEngine.findRoute({
        originStationId: body.origin,
        destinationStationId: body.destination,
        riderType: body.rider_type,
      });
      res.json(route.fare);
      return;
    }

    if (typeof body.distance_km === 'number') {
      res.json(fareEngine.calculateFare(body.distance_km, body.rider_type));
      return;
    }

    throw new HttpError(400, 'INVALID_FARE_QUERY', 'Provide origin+destination or distance_km');
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/timings/:stationId', async (req, res, next) => {
  try {
    const { bundle, routeEngine } = await getEngines();
    const station = bundle.stations.find((s) => s.id === req.params.stationId);
    if (!station) {
      throw new HttpError(404, 'STATION_NOT_FOUND', `Station ${req.params.stationId} not found`);
    }
    const lineIds = Array.from(
      new Set(bundle.line_stations.filter((ls) => ls.station_id === station.id).map((ls) => ls.line_id)),
    );
    const now = new Date();
    const timings = lineIds.map((lineId) => ({
      line_id: lineId,
      ...routeEngine.estimateWaitTime(lineId, now),
    }));
    res.json({ station_id: station.id, station_name: station.name_en, timings });
  } catch (err) {
    next(err);
  }
});

publicRouter.post('/voice/intent', async (req, res, next) => {
  try {
    const payload = VoiceIntentRequestSchema.parse(req.body);
    const intent = await resolveVoiceIntent(payload);
    res.json(intent);
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/traffic', async (req, res, next) => {
  try {
    const stationId = typeof req.query.stationId === 'string' ? req.query.stationId : undefined;
    const data = await getTrafficReadings(stationId);
    res.json({ data });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/crowd', async (req, res, next) => {
  try {
    const stationId = typeof req.query.stationId === 'string' ? req.query.stationId : undefined;
    const lineId = typeof req.query.lineId === 'string' ? req.query.lineId : undefined;
    const data = await getCrowdLevels({ stationId, lineId });
    res.json({ data });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/alerts', async (_req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    if (supabase) {
      const { data, error } = await supabase
        .from('service_alerts')
        .select('*')
        .eq('is_active', true)
        .order('starts_at', { ascending: false });
      if (!error && data) {
        res.json({ data });
        return;
      }
    }
    res.json({
      data: [
        {
          id: 'default-normal-service',
          title_en: 'Normal Service on Purple, Aqua & Line 3',
          title_mr: 'जांभळी, अ‍ॅक्वा आणि मार्ग ३ वर सेवा सुरळीत सुरू आहे',
          title_hi: 'पर्पल, एक्वा और लाइन 3 पर सेवा सामान्य रूप से चल रही है',
          body_en: 'Trains running on schedule. Helpline: 1800-270-5501.',
          severity: 'info',
          is_active: true,
        },
      ],
    });
  } catch (err) {
    next(err);
  }
});

const CrowdReportSchema = z.object({
  station_id: z.string().min(1),
  line_id: z.string().min(1),
  crowd_level: z.enum(['low', 'moderate', 'high', 'severe']),
  notes: z.string().max(240).optional(),
});

publicRouter.post('/reports/crowd', reportLimiter, requireAuth, async (req, res, next) => {
  try {
    const body = CrowdReportSchema.parse(req.body);
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      throw new HttpError(503, 'DB_UNAVAILABLE', 'Supabase not configured');
    }
    await supabase.from('user_reports').insert({
      user_id: req.user!.id,
      station_id: body.station_id,
      line_id: body.line_id,
      report_type: 'crowd',
      crowd_level: body.crowd_level,
      notes: body.notes,
    });
    const occupancyMap = { low: 25, moderate: 55, high: 78, severe: 95 };
    await supabase.from('crowd_levels').insert({
      station_id: body.station_id,
      line_id: body.line_id,
      source: 'reported',
      level: body.crowd_level,
      occupancy_percent: occupancyMap[body.crowd_level],
      reported_by: req.user!.id,
    });
    res.status(201).json({ status: 'recorded', source: 'reported' });
  } catch (err) {
    next(err);
  }
});

const DeviceTokenSchema = z.object({
  token: z.string().min(10),
  platform: z.enum(['android', 'web']),
  topics: z.array(z.string()).default([]),
});

publicRouter.post('/devices/register', requireAuth, async (req, res, next) => {
  try {
    const body = DeviceTokenSchema.parse(req.body);
    const supabase = getSupabaseAdmin();
    if (!supabase) throw new HttpError(503, 'DB_UNAVAILABLE', 'Supabase not configured');
    await supabase.from('device_tokens').upsert({
      user_id: req.user!.id,
      token: body.token,
      platform: body.platform,
      topics: body.topics,
      updated_at: new Date().toISOString(),
    });
    res.status(201).json({ status: 'registered' });
  } catch (err) {
    next(err);
  }
});

const PreferencesSchema = z.object({
  preferred_language: z.enum(['en', 'mr', 'hi']).optional(),
  rider_type: z.enum(['regular', 'smart_card', 'student', 'weekend_discount']).optional(),
  voice_speed: z.number().min(0.5).max(2.0).optional(),
  mic_sensitivity: z.number().min(0.1).max(1.0).optional(),
  wake_word_enabled: z.boolean().optional(),
  bone_conduction_eq: z.boolean().optional(),
  vibration_only: z.boolean().optional(),
  quiet_hours_start: z.string().optional(),
  quiet_hours_end: z.string().optional(),
  alert_categories: z.array(z.enum(['info', 'warning', 'critical'])).optional(),
  dpdp_telemetry_opt_in: z.boolean().optional(),
});

publicRouter.put('/preferences', requireAuth, async (req, res, next) => {
  try {
    const body = PreferencesSchema.parse(req.body);
    const supabase = getSupabaseAdmin();
    if (!supabase) throw new HttpError(503, 'DB_UNAVAILABLE', 'Supabase not configured');
    const { data, error } = await supabase
      .from('commuter_preferences')
      .upsert({
        user_id: req.user!.id,
        ...body,
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();
    if (error) throw new HttpError(400, 'PREF_UPDATE_FAILED', error.message);
    res.json(data);
  } catch (err) {
    next(err);
  }
});
