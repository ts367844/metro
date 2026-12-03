-- MetroVoice Pune: Row Level Security (RLS) Policies
-- Migration: 202612030002_rls_policies.sql

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT role FROM public.commuter_preferences WHERE user_id = auth.uid()),
    'commuter'::user_role
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_role() = 'admin'::user_role;
$$;

CREATE OR REPLACE FUNCTION public.is_admin_or_operator()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_role() IN ('admin'::user_role, 'operator'::user_role);
$$;

-- ============================================================================
-- ENABLE RLS ON ALL TABLES
-- ============================================================================
ALTER TABLE metro_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE stations ENABLE ROW LEVEL SECURITY;
ALTER TABLE station_aliases ENABLE ROW LEVEL SECURITY;
ALTER TABLE line_stations ENABLE ROW LEVEL SECURITY;
ALTER TABLE interchanges ENABLE ROW LEVEL SECURITY;
ALTER TABLE routes_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE fare_slabs ENABLE ROW LEVEL SECURITY;
ALTER TABLE fare_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE traffic_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE crowd_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE commuter_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_places ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_versions ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- PUBLIC READ POLICIES FOR TRANSIT REFERENCE & LIVE PUBLIC DATA
-- ============================================================================
CREATE POLICY "Public read metro_lines" ON metro_lines FOR SELECT USING (TRUE);
CREATE POLICY "Public read stations" ON stations FOR SELECT USING (TRUE);
CREATE POLICY "Public read station_aliases" ON station_aliases FOR SELECT USING (TRUE);
CREATE POLICY "Public read line_stations" ON line_stations FOR SELECT USING (TRUE);
CREATE POLICY "Public read interchanges" ON interchanges FOR SELECT USING (TRUE);
CREATE POLICY "Public read routes_schedules" ON routes_schedules FOR SELECT USING (TRUE);
CREATE POLICY "Public read fare_slabs" ON fare_slabs FOR SELECT USING (TRUE);
CREATE POLICY "Public read fare_rules" ON fare_rules FOR SELECT USING (TRUE);
CREATE POLICY "Public read traffic_updates" ON traffic_updates FOR SELECT USING (TRUE);
CREATE POLICY "Public read crowd_levels" ON crowd_levels FOR SELECT USING (TRUE);
CREATE POLICY "Public read service_alerts" ON service_alerts FOR SELECT USING (TRUE);
CREATE POLICY "Public read data_versions" ON data_versions FOR SELECT USING (TRUE);

-- ============================================================================
-- ADMIN / OPERATOR WRITE POLICIES FOR REFERENCE & LIVE DATA
-- ============================================================================
CREATE POLICY "Admin write metro_lines" ON metro_lines
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Admin write stations" ON stations
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Admin write station_aliases" ON station_aliases
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Admin write line_stations" ON line_stations
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Admin write interchanges" ON interchanges
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Admin write routes_schedules" ON routes_schedules
  FOR ALL USING (public.is_admin_or_operator()) WITH CHECK (public.is_admin_or_operator());

CREATE POLICY "Admin write fare_slabs" ON fare_slabs
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Admin write fare_rules" ON fare_rules
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Operator write traffic_updates" ON traffic_updates
  FOR ALL USING (public.is_admin_or_operator()) WITH CHECK (public.is_admin_or_operator());

CREATE POLICY "Operator write crowd_levels" ON crowd_levels
  FOR ALL USING (public.is_admin_or_operator()) WITH CHECK (public.is_admin_or_operator());

CREATE POLICY "Operator write service_alerts" ON service_alerts
  FOR ALL USING (public.is_admin_or_operator()) WITH CHECK (public.is_admin_or_operator());

CREATE POLICY "Operator write data_versions" ON data_versions
  FOR ALL USING (public.is_admin_or_operator()) WITH CHECK (public.is_admin_or_operator());

-- ============================================================================
-- USER-SCOPED POLICIES
-- ============================================================================

-- commuter_preferences: users read/insert/update own row, cannot self-escalate role
CREATE POLICY "Users read own preferences" ON commuter_preferences
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users insert own preferences" ON commuter_preferences
  FOR INSERT WITH CHECK (auth.uid() = user_id AND role = 'commuter'::user_role);

CREATE POLICY "Users update own preferences" ON commuter_preferences
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id AND role = public.current_user_role());

CREATE POLICY "Users delete own preferences" ON commuter_preferences
  FOR DELETE USING (auth.uid() = user_id);

-- saved_places: strict owner isolation
CREATE POLICY "Users manage own saved_places" ON saved_places
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- device_tokens: strict owner isolation
CREATE POLICY "Users manage own device_tokens" ON device_tokens
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- user_reports: authenticated users can insert & read their own; operators/admins can read all
CREATE POLICY "Users insert own reports" ON user_reports
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users read own or operator read all reports" ON user_reports
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin_or_operator());

-- ============================================================================
-- NOTIFICATIONS & AUDIT LOG (ADMIN / OPERATOR ONLY)
-- ============================================================================
CREATE POLICY "Operator read notifications" ON notifications
  FOR SELECT USING (public.is_admin_or_operator());

CREATE POLICY "Operator insert notifications" ON notifications
  FOR INSERT WITH CHECK (public.is_admin_or_operator());

CREATE POLICY "Admin/Operator read audit log" ON admin_audit_log
  FOR SELECT USING (public.is_admin_or_operator());

CREATE POLICY "Admin/Operator insert audit log" ON admin_audit_log
  FOR INSERT WITH CHECK (public.is_admin_or_operator());
