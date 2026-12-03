import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { sendTopicPush } from '../lib/firebase.js';
import { getActiveBundle } from '../services/transitDataService.js';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole(['admin', 'operator']));

async function writeAudit(params: {
  actorId: string;
  actorRole: 'admin' | 'operator' | 'commuter';
  action: string;
  entityType: string;
  entityId: string;
  afterData: unknown;
}): Promise<void> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return;
  await supabase.from('admin_audit_log').insert({
    actor_id: params.actorId,
    actor_role: params.actorRole,
    action: params.action,
    entity_type: params.entityType,
    entity_id: params.entityId,
    after_data: params.afterData,
  });
}

const LinePatchSchema = z.object({
  id: z.string().min(1),
  status: z.enum(['operational', 'under_construction', 'proposed']),
  notes: z.string().optional(),
});

adminRouter.put('/lines', async (req, res, next) => {
  try {
    const body = LinePatchSchema.parse(req.body);
    const supabase = getSupabaseAdmin();
    if (!supabase) throw new HttpError(503, 'DB_UNAVAILABLE', 'Supabase not configured');
    const { data, error } = await supabase
      .from('metro_lines')
      .update({ status: body.status, notes: body.notes, updated_at: new Date().toISOString() })
      .eq('id', body.id)
      .select()
      .single();
    if (error) throw new HttpError(400, 'LINE_UPDATE_FAILED', error.message);
    await writeAudit({
      actorId: req.user!.id,
      actorRole: req.user!.role,
      action: 'UPDATE_LINE_STATUS',
      entityType: 'metro_lines',
      entityId: body.id,
      afterData: data,
    });
    await getActiveBundle(true);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

const StationPatchSchema = z.object({
  id: z.string().min(1),
  status: z.enum(['operational', 'under_construction', 'proposed']).optional(),
  amenities: z.record(z.boolean()).optional(),
  gates: z.array(z.object({ id: z.string(), direction: z.string() })).optional(),
});

adminRouter.put('/stations', async (req, res, next) => {
  try {
    const body = StationPatchSchema.parse(req.body);
    const supabase = getSupabaseAdmin();
    if (!supabase) throw new HttpError(503, 'DB_UNAVAILABLE', 'Supabase not configured');
    const { id, ...updates } = body;
    const { data, error } = await supabase
      .from('stations')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    if (error) throw new HttpError(400, 'STATION_UPDATE_FAILED', error.message);
    await writeAudit({
      actorId: req.user!.id,
      actorRole: req.user!.role,
      action: 'UPDATE_STATION',
      entityType: 'stations',
      entityId: id,
      afterData: data,
    });
    await getActiveBundle(true);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

const FareSlabUpdateSchema = z.object({
  min_km: z.number().nonnegative(),
  max_km: z.number().positive(),
  base_fare_inr: z.number().int().nonnegative(),
  source_url: z.string().url(),
});

adminRouter.post('/fares', async (req, res, next) => {
  try {
    const body = FareSlabUpdateSchema.parse(req.body);
    const supabase = getSupabaseAdmin();
    if (!supabase) throw new HttpError(503, 'DB_UNAVAILABLE', 'Supabase not configured');
    const { data, error } = await supabase
      .from('fare_slabs')
      .upsert({
        ...body,
        effective_from: new Date().toISOString().slice(0, 10),
        verified_at: new Date().toISOString(),
      })
      .select()
      .single();
    if (error) throw new HttpError(400, 'FARE_UPDATE_FAILED', error.message);
    await writeAudit({
      actorId: req.user!.id,
      actorRole: req.user!.role,
      action: 'UPSERT_FARE_SLAB',
      entityType: 'fare_slabs',
      entityId: String(data.id),
      afterData: data,
    });
    await getActiveBundle(true);
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

const AlertCreateSchema = z.object({
  title_en: z.string().min(3),
  title_mr: z.string().min(3),
  title_hi: z.string().min(3),
  body_en: z.string().min(3),
  body_mr: z.string().min(3),
  body_hi: z.string().min(3),
  severity: z.enum(['info', 'warning', 'critical']).default('info'),
  affected_line_ids: z.array(z.string()).default([]),
  affected_station_ids: z.array(z.string()).default([]),
});

adminRouter.post('/alerts', async (req, res, next) => {
  try {
    const body = AlertCreateSchema.parse(req.body);
    const supabase = getSupabaseAdmin();
    if (!supabase) throw new HttpError(503, 'DB_UNAVAILABLE', 'Supabase not configured');
    const { data, error } = await supabase
      .from('service_alerts')
      .insert({ ...body, created_by: req.user!.id, is_active: true })
      .select()
      .single();
    if (error) throw new HttpError(400, 'ALERT_CREATE_FAILED', error.message);
    await writeAudit({
      actorId: req.user!.id,
      actorRole: req.user!.role,
      action: 'CREATE_ALERT',
      entityType: 'service_alerts',
      entityId: String(data.id),
      afterData: data,
    });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

const NotifySchema = z.object({
  title: z.string().min(2),
  body: z.string().min(2),
  topic: z.string().min(2).default('all-commuters'),
  severity: z.enum(['info', 'warning', 'critical']).default('info'),
});

adminRouter.post('/notifications/send', async (req, res, next) => {
  try {
    const body = NotifySchema.parse(req.body);
    const pushResult = await sendTopicPush({
      topic: body.topic,
      title: body.title,
      body: body.body,
      data: { severity: body.severity },
    });
    const supabase = getSupabaseAdmin();
    if (supabase) {
      await supabase.from('notifications').insert({
        ...body,
        sent_by: req.user!.id,
        delivery_count: pushResult.sent ? 1 : 0,
      });
    }
    res.json({ status: 'processed', ...pushResult });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/audit-log', async (_req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      res.json({ data: [] });
      return;
    }
    const { data } = await supabase
      .from('admin_audit_log')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    res.json({ data: data ?? [] });
  } catch (err) {
    next(err);
  }
});
