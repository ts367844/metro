import { NextFunction, Request, Response } from 'express';
import { getSupabaseAdmin } from '../lib/supabase.js';

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.header('authorization');
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

  if (!token) {
    res.status(401).json({
      error: { code: 'UNAUTHORIZED', message: 'Missing Bearer token', requestId: req.requestId },
    });
    return;
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({
      error: { code: 'AUTH_UNAVAILABLE', message: 'Supabase auth is not configured', requestId: req.requestId },
    });
    return;
  }

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    res.status(401).json({
      error: { code: 'INVALID_TOKEN', message: 'Invalid or expired JWT', requestId: req.requestId },
    });
    return;
  }

  const { data: pref } = await supabase
    .from('commuter_preferences')
    .select('role')
    .eq('user_id', data.user.id)
    .maybeSingle();

  req.user = {
    id: data.user.id,
    email: data.user.email,
    role: (pref?.role as 'commuter' | 'operator' | 'admin') ?? 'commuter',
  };
  next();
}

export function requireRole(allowed: Array<'commuter' | 'operator' | 'admin'>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user || !allowed.includes(req.user.role)) {
      res.status(403).json({
        error: { code: 'FORBIDDEN', message: 'Insufficient role permissions', requestId: req.requestId },
      });
      return;
    }
    next();
  };
}
