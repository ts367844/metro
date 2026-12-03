-- MetroVoice Pune: Verified Seed Data
-- Sources:
--   Maha-Metro Official: https://www.punemetrorail.org
--   PMRDA Line 3 Official: https://www.punerimetro.in
--   Verified At: 2026-12-03T11:45:00Z

BEGIN;

-- ============================================================================
-- 1. METRO LINES & EXTENSIONS
-- ============================================================================
INSERT INTO metro_lines (
  id, code, name_en, name_mr, name_hi, color_hex, operator, status,
  is_extension, parent_line_id, length_km, source_url, verified_at, verification_status, notes
) VALUES
  (
    'line-1', 'PURPLE', 'Purple Line (Line 1)', 'जांभळी मार्गिका (मार्ग १)', 'पर्पल लाइन (लाइन 1)',
    '#7B2CBF', 'Maha-Metro', 'operational', FALSE, NULL, 16.59,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified',
    'PCMC Bhavan to Swargate; 9 elevated + 5 underground stations.'
  ),
  (
    'line-2', 'AQUA', 'Aqua Line (Line 2)', 'अ‍ॅक्वा मार्गिका (मार्ग २)', 'एक्वा लाइन (लाइन 2)',
    '#0096C7', 'Maha-Metro', 'operational', FALSE, NULL, 15.70,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified',
    'Vanaz to Ramwadi; 15 elevated stations.'
  ),
  (
    'line-3', 'PINK', 'Pink Line (Line 3)', 'गुलाबी मार्गिका (मार्ग ३)', 'पिंक लाइन (लाइन 3)',
    '#E83E8C', 'PMRDA / Pune IT City Metro Rail (Tata-Siemens-Keolis)', 'operational', FALSE, NULL, 23.30,
    'https://www.punerimetro.in', '2026-12-03T11:45:00Z', 'partial',
    'Maan (Hinjawadi) to District Court; 23 elevated stations; phased rollout for minor station finishes.'
  ),
  (
    'ext-1-nigdi', 'PURPLE_NIGDI', 'Purple Line North Extension (PCMC–Nigdi)', 'जांभळी मार्गिका विस्तार (निगडी)', 'पर्पल लाइन विस्तार (निगडी)',
    '#7B2CBF', 'Maha-Metro', 'under_construction', TRUE, 'line-1', 4.41,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'partial',
    'PCMC Bhavan to Bhakti Shakti (Nigdi) elevated extension.'
  ),
  (
    'ext-1-katraj', 'PURPLE_KATRAJ', 'Purple Line South Extension (Swargate–Katraj)', 'जांभळी मार्गिका विस्तार (कात्रज)', 'पर्पल लाइन विस्तार (कात्रज)',
    '#7B2CBF', 'Maha-Metro', 'under_construction', TRUE, 'line-1', 5.46,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'partial',
    'Swargate to Katraj underground extension.'
  ),
  (
    'ext-2-chandani', 'AQUA_CHANDANI', 'Aqua Line West Extension (Vanaz–Chandani Chowk)', 'अ‍ॅक्वा मार्गिका विस्तार (चांदणी चौक)', 'एक्वा लाइन विस्तार (चांदनी चौक)',
    '#0096C7', 'Maha-Metro', 'proposed', TRUE, 'line-2', 1.12,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'partial',
    'Vanaz to Chandani Chowk extension.'
  ),
  (
    'ext-2-wagholi', 'AQUA_WAGHOLI', 'Aqua Line East Extension (Ramwadi–Wagholi)', 'अ‍ॅक्वा मार्गिका विस्तार (वाघोली)', 'एक्वा लाइन विस्तार (वाघोली)',
    '#0096C7', 'Maha-Metro', 'proposed', TRUE, 'line-2', 11.63,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'partial',
    'Ramwadi to Wagholi (Vithalwadi) extension.'
  ),
  (
    'prop-khadakwasla-kharadi', 'KHADAKWASLA_KHARADI', 'Khadakwasla–Swargate–Kharadi Corridor', 'खडकवासला–स्वारगेट–खराडी मार्गिका', 'खड़कवासला–स्वारगेट–खराडी कॉरिडोर',
    '#F59E0B', 'Maha-Metro', 'proposed', FALSE, NULL, 25.50,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'unverified',
    'Proposed corridor; intermediate station list unverified pending final DPR.'
  ),
  (
    'prop-hadapsar', 'HADAPSAR_SPUR', 'Hadapsar–Loni Kalbhor / Saswad Road Corridor', 'हडपसर मार्गिका', 'हडपसर कॉरिडोर',
    '#10B981', 'Maha-Metro', 'proposed', FALSE, NULL, NULL,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'unverified',
    'Proposed Hadapsar extension; intermediate stations unverified.'
  )
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 2. STATIONS (PURPLE LINE, AQUA LINE, LINE 3, EXTENSIONS)
-- ============================================================================
INSERT INTO stations (
  id, code, name_en, name_mr, name_hi, lat, lng, location, level, status, is_interchange,
  gates, amenities, feeder_info, source_url, verified_at, verification_status, notes
) VALUES
  -- Purple Line (14 stations)
  ('stn-pcmc', 'PCMC', 'PCMC Bhavan', 'पिंपरी-चिंचवड मनपा', 'पीसीएमसी भवन', 18.6289, 73.8037, ST_SetSRID(ST_MakePoint(73.8037, 18.6289), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"PCMC Main Building"},{"id":"Gate B","direction":"Old Mumbai-Pune Hwy"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":true,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["304","317","348"],"auto_rickshaw_stand":true,"e_rickshaw_available":true,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', NULL),
  ('stn-sant-tukaram', 'STN', 'Sant Tukaram Nagar', 'संत तुकाराम नगर', 'संत तुकाराम नगर', 18.6203, 73.8165, ST_SetSRID(ST_MakePoint(73.8165, 18.6203), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Vallabhnagar ST Stand"},{"id":"Gate B","direction":"YCM Hospital Road"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["301","305"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', NULL),
  ('stn-bhosari', 'BHS', 'Bhosari (Nashik Phata)', 'भोसरी (नाशिक फाटा)', 'भोसरी (नासिक फाटा)', 18.6095, 73.8229, ST_SetSRID(ST_MakePoint(73.8229, 18.6095), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Nashik Phata Flyover"},{"id":"Gate B","direction":"Bhosari MIDC Road"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":true,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["302","312","357"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', NULL),
  ('stn-kasarwadi', 'KSW', 'Kasarwadi', 'कासारवाडी', 'कासरवाडी', 18.5990, 73.8247, ST_SetSRID(ST_MakePoint(73.8247, 18.5990), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Kasarwadi Railway Stn"},{"id":"Gate B","direction":"Old Pune-Mumbai Hwy"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["301","304"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', NULL),
  ('stn-phugewadi', 'PHG', 'Phugewadi', 'फुगेवाडी', 'फुगेवाडी', 18.5877, 73.8286, ST_SetSRID(ST_MakePoint(73.8286, 18.5877), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Phugewadi Chowk"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["301"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', NULL),
  ('stn-dapodi', 'DPD', 'Dapodi', 'दापोडी', 'दापोडी', 18.5782, 73.8331, ST_SetSRID(ST_MakePoint(73.8331, 18.5782), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Dapodi Bridge"},{"id":"Gate B","direction":"CME Gate"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["301","309"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', NULL),
  ('stn-bopodi', 'BPD', 'Bopodi', 'बोपोडी', 'बोपोडी', 18.5679, 73.8380, ST_SetSRID(ST_MakePoint(73.8380, 18.5679), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Bopodi Chowk"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["301","11"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', NULL),
  ('stn-khadki', 'KHK', 'Khadki', 'खडकी', 'खड़की', 18.5594, 73.8419, ST_SetSRID(ST_MakePoint(73.8419, 18.5594), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Khadki Railway Station"},{"id":"Gate B","direction":"Khadki Bazaar"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["301","11"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', NULL),
  ('stn-range-hills', 'RGH', 'Range Hills', 'रेंज हिल्स', 'रेंज हिल्स', 18.5457, 73.8442, ST_SetSRID(ST_MakePoint(73.8442, 18.5457), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Range Hills Road"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":true,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["11","301"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', NULL),
  ('stn-shivajinagar', 'SVN', 'Shivajinagar', 'शिवाजीनगर', 'शिवाजीनगर', 18.5314, 73.8490, ST_SetSRID(ST_MakePoint(73.8490, 18.5314), 4326)::geography, 'underground', 'operational', TRUE,
    '[{"id":"Gate 1","direction":"Shivajinagar Railway Station"},{"id":"Gate 2","direction":"MSRTC Bus Stand"},{"id":"Gate 3","direction":"COEP / Sancheti"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["2","5","11","50","108"],"auto_rickshaw_stand":true,"e_rickshaw_available":true,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', 'Underground Purple Line station; walk transfer to Line 3 Shivaji Nagar.'),
  ('stn-district-court', 'DCT', 'District Court (Civil Court)', 'जिल्हा न्यायालय (सिव्हिल कोर्ट)', 'जिला न्यायालय (सिविल कोर्ट)', 18.5284, 73.8548, ST_SetSRID(ST_MakePoint(73.8548, 18.5284), 4326)::geography, 'underground', 'operational', TRUE,
    '[{"id":"Gate 1","direction":"District Court Main"},{"id":"Gate 2","direction":"Kamgar Putala"},{"id":"Gate 3","direction":"Mutha Riverfront"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":true,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["2","10","50","94"],"auto_rickshaw_stand":true,"e_rickshaw_available":true,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', 'Primary multi-level interchange: Purple Line (UG), Aqua Line (EL), Line 3 (EL).'),
  ('stn-kasba-peth', 'KSP', 'Kasba Peth', 'कसबा पेठ', 'कसबा पेठ', 18.5210, 73.8576, ST_SetSRID(ST_MakePoint(73.8576, 18.5210), 4326)::geography, 'underground', 'operational', FALSE,
    '[{"id":"Gate 1","direction":"Kasba Ganpati Mandir"},{"id":"Gate 2","direction":"Phadke Haud"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["2","3"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', NULL),
  ('stn-mandai', 'MND', 'Mahatma Phule Mandai (Mandai)', 'महात्मा फुले मंडई (मंडई)', 'महात्मा फुले मंडई (मंडई)', 18.5131, 73.8569, ST_SetSRID(ST_MakePoint(73.8569, 18.5131), 4326)::geography, 'underground', 'operational', FALSE,
    '[{"id":"Gate 1","direction":"Mandai Market"},{"id":"Gate 2","direction":"Shukrawar Peth / Tulshibaug"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["2","3","50"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', NULL),
  ('stn-swargate', 'SWG', 'Swargate', 'स्वारगेट', 'स्वारगेट', 18.5018, 73.8636, ST_SetSRID(ST_MakePoint(73.8636, 18.5018), 4326)::geography, 'underground', 'operational', FALSE,
    '[{"id":"Gate 1","direction":"Swargate MSRTC Bus Stand"},{"id":"Gate 2","direction":"Jedhe Chowk / Tilak Road"},{"id":"Gate 3","direction":"Sarasbaug"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":true,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["1","2","3","11","50","94","100"],"auto_rickshaw_stand":true,"e_rickshaw_available":true,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', NULL),

  -- Aqua Line (14 remaining stations; District Court is shared)
  ('stn-vanaz', 'VNZ', 'Vanaz', 'वनाज', 'वनाज', 18.5105, 73.8065, ST_SetSRID(ST_MakePoint(73.8065, 18.5105), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Paud Road / Kothrud Depot"},{"id":"Gate B","direction":"Vanaz Corner"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":true,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["64","82","94"],"auto_rickshaw_stand":true,"e_rickshaw_available":true,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', NULL),
  ('stn-anand-nagar', 'AND', 'Anand Nagar', 'आनंद नगर', 'आनंद नगर', 18.5112, 73.8165, ST_SetSRID(ST_MakePoint(73.8165, 18.5112), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Paud Road North"},{"id":"Gate B","direction":"Anand Nagar"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["64","82"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', NULL),
  ('stn-ideal-colony', 'IDL', 'Ideal Colony', 'आयडियल कॉलनी', 'आइडियल कॉलोनी', 18.5110, 73.8240, ST_SetSRID(ST_MakePoint(73.8240, 18.5110), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Ideal Colony Ground"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["64","82"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', NULL),
  ('stn-nal-stop', 'NLS', 'Nal Stop', 'नळ स्टॉप', 'नल स्टॉप', 18.5114, 73.8331, ST_SetSRID(ST_MakePoint(73.8331, 18.5114), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Karve Road / Law College Rd"},{"id":"Gate B","direction":"Erandwane"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["64","82","94"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', NULL),
  ('stn-garware-college', 'GRW', 'Garware College', 'गरवारे कॉलेज', 'गरवारे कॉलेज', 18.5142, 73.8390, ST_SetSRID(ST_MakePoint(73.8390, 18.5142), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Garware College Gate"},{"id":"Gate B","direction":"Karve Road"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["64","94"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', NULL),
  ('stn-deccan-gymkhana', 'DCN', 'Deccan Gymkhana', 'डेक्कन जिमखाना', 'डेक्कन जिमखाना', 18.5162, 73.8415, ST_SetSRID(ST_MakePoint(73.8415, 18.5162), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"JM Road / Goodluck Chowk"},{"id":"Gate B","direction":"Deccan Bus Stand"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["50","64","94","108"],"auto_rickshaw_stand":true,"e_rickshaw_available":true,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', NULL),
  ('stn-sambhaji-udyan', 'SMU', 'Chhatrapati Sambhaji Udyan', 'छत्रपती संभाजी उद्यान', 'छत्रपति संभाजी उद्यान', 18.5194, 73.8466, ST_SetSRID(ST_MakePoint(73.8466, 18.5194), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Sambhaji Park / JM Road"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["50","94"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', NULL),
  ('stn-pmc-bhavan', 'PMC', 'PMC Bhavan', 'पुणे मनपा भवन', 'पीएमसी भवन', 18.5236, 73.8529, ST_SetSRID(ST_MakePoint(73.8529, 18.5236), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"PMC Main Building"},{"id":"Gate B","direction":"Mangla Theatre"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["2","5","10","50","94"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', NULL),
  ('stn-pune-railway', 'PRS', 'Pune Railway Station', 'पुणे रेल्वे स्टेशन', 'पुणे रेलवे स्टेशन', 18.5289, 73.8744, ST_SetSRID(ST_MakePoint(73.8744, 18.5289), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate 1","direction":"Pune Junction Main Concourse"},{"id":"Gate 2","direction":"Sassoon Hospital Road"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":true,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["1","5","158","204"],"auto_rickshaw_stand":true,"e_rickshaw_available":true,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', NULL),
  ('stn-ruby-hall', 'RHC', 'Ruby Hall Clinic', 'रुबी हॉल क्लिनिक', 'रूबी हॉल क्लिनिक', 18.5332, 73.8772, ST_SetSRID(ST_MakePoint(73.8772, 18.5332), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Ruby Hall Hospital"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["5","158"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', NULL),
  ('stn-bund-garden', 'BGD', 'Bund Garden', 'बंड गार्डन', 'बंड गार्डन', 18.5393, 73.8832, ST_SetSRID(ST_MakePoint(73.8832, 18.5393), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Bund Garden Road"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["5","158"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', NULL),
  ('stn-yerawada', 'YRW', 'Yerawada', 'येरवडा', 'येरवडा', 18.5471, 73.8914, ST_SetSRID(ST_MakePoint(73.8914, 18.5471), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Yerawada Gunjan Chowk"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["5","158","165"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', NULL),
  ('stn-kalyani-nagar', 'KYN', 'Kalyani Nagar', 'कल्याणी नगर', 'कल्याणी नगर', 18.5484, 73.9022, ST_SetSRID(ST_MakePoint(73.9022, 18.5484), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Nagar Road / Kalyani Nagar"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["5","158","165"],"auto_rickshaw_stand":true,"e_rickshaw_available":true,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', NULL),
  ('stn-ramwadi', 'RMW', 'Ramwadi', 'रामवाडी', 'रामवाडी', 18.5542, 73.9135, ST_SetSRID(ST_MakePoint(73.9135, 18.5542), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Viman Nagar / Nagar Road"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":true,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["5","158","165"],"auto_rickshaw_stand":true,"e_rickshaw_available":true,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'verified', NULL),

  -- Line 3 / Pink Line (22 remaining stations; District Court is shared)
  ('stn-maan', 'L3_MAAN', 'Maan', 'माण', 'माण', 18.5890, 73.6810, ST_SetSRID(ST_MakePoint(73.6810, 18.5890), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Maan Village Road"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":true,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["115","327"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punerimetro.in', '2026-12-03T11:45:00Z', 'partial', 'Coordinates approximate; verify against PMRDA GIS.'),
  ('stn-megapolis', 'L3_MEGA', 'Maan - MIDC Circle, Phase II (Megapolis)', 'माण - एमआयडीसी सर्कल फेज २ (मेगापोलिस)', 'माण - एमआईडीसी सर्कल फेज 2 (मेगापोलिस)', 18.5862, 73.6885, ST_SetSRID(ST_MakePoint(73.6885, 18.5862), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Megapolis Circle"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["115"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punerimetro.in', '2026-12-03T11:45:00Z', 'partial', NULL),
  ('stn-maan-depot', 'L3_DEPOT', 'Maan Bus Depot', 'माण बस डेपो', 'माण बस डिपो', 18.5845, 73.6942, ST_SetSRID(ST_MakePoint(73.6942, 18.5845), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Maan PMPML Depot"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["115","327"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punerimetro.in', '2026-12-03T11:45:00Z', 'partial', NULL),
  ('stn-quadron', 'L3_QUAD', 'Hinjawadi Phase II - Circle II (Quadron)', 'हिंजवडी फेज २ - सर्कल २ (क्वाड्रॉन)', 'हिंजवडी फेज 2 - सर्कल 2 (क्वाड्रॉन)', 18.5912, 73.7025, ST_SetSRID(ST_MakePoint(73.7025, 18.5912), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Embassy Quadron Business Park"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["115","327"],"auto_rickshaw_stand":true,"e_rickshaw_available":true,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punerimetro.in', '2026-12-03T11:45:00Z', 'partial', NULL),
  ('stn-infosys-p2', 'L3_INFY', 'Hinjawadi Phase II - Circle I (Infosys Phase II)', 'हिंजवडी फेज २ - सर्कल १ (इन्फोसिस)', 'हिंजवडी फेज 2 - सर्कल 1 (इन्फोसिस)', 18.5934, 73.7095, ST_SetSRID(ST_MakePoint(73.7095, 18.5934), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Infosys Phase 2 Gate"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["115","327"],"auto_rickshaw_stand":true,"e_rickshaw_available":true,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punerimetro.in', '2026-12-03T11:45:00Z', 'partial', NULL),
  ('stn-dohler', 'L3_DOHL', 'Padmabhushan Chowk (Dohler)', 'पद्मभूषण चौक (डोहलर)', 'पद्मभूषण चौक (डोहलर)', 18.5941, 73.7168, ST_SetSRID(ST_MakePoint(73.7168, 18.5941), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Dohler / Phase 2 Road"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["115"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punerimetro.in', '2026-12-03T11:45:00Z', 'partial', NULL),
  ('stn-wipro-p2', 'L3_WIPR', 'Shree Shiv Chhatrapati Shivaji Maharaj Chowk (Wipro)', 'शिवछत्रपती चौक, हिंजवडी (विप्रो)', 'शिवाजी चौक, हिंजवडी (विप्रो)', 18.5918, 73.7252, ST_SetSRID(ST_MakePoint(73.7252, 18.5918), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Shivaji Chowk Hinjawadi"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["115","327"],"auto_rickshaw_stand":true,"e_rickshaw_available":true,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punerimetro.in', '2026-12-03T11:45:00Z', 'partial', NULL),
  ('stn-hinjawadi-p1', 'L3_HP1', 'Hinjawadi Phase I (Pallod)', 'हिंजवडी फेज १ (पलोड)', 'हिंजवडी फेज 1 (पलोड)', 18.5911, 73.7385, ST_SetSRID(ST_MakePoint(73.7385, 18.5911), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Hinjawadi Phase 1 IT Park"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":true,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["115","327","205"],"auto_rickshaw_stand":true,"e_rickshaw_available":true,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punerimetro.in', '2026-12-03T11:45:00Z', 'partial', NULL),
  ('stn-wakad-chowk', 'L3_WKD', 'Wakad Chowk', 'वाकड चौक', 'वाकड चौक', 18.5917, 73.7535, ST_SetSRID(ST_MakePoint(73.7535, 18.5917), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Wakad Flyover / NH-48"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["115","327"],"auto_rickshaw_stand":true,"e_rickshaw_available":true,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punerimetro.in', '2026-12-03T11:45:00Z', 'partial', NULL),
  ('stn-balewadi-stadium', 'L3_BST', 'Shree Shiv Chhatrapati Sports Complex (Balewadi Stadium)', 'बालेवाडी स्टेडियम', 'बालेवाडी स्टेडियम', 18.5790, 73.7618, ST_SetSRID(ST_MakePoint(73.7618, 18.5790), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Balewadi Sports Complex"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":true,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["115"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punerimetro.in', '2026-12-03T11:45:00Z', 'partial', NULL),
  ('stn-mitcon-balewadi', 'L3_MIT', 'Mitcon Balewadi (NICMAR)', 'मिटकॉन बालेवाडी (निकमार)', 'मिटकॉन बालेवाडी (निकमार)', 18.5745, 73.7695, ST_SetSRID(ST_MakePoint(73.7695, 18.5745), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"NICMAR / MITCON"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["115"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punerimetro.in', '2026-12-03T11:45:00Z', 'partial', NULL),
  ('stn-rk-laxman', 'L3_RKL', 'R K Laxman Museum Balewadi (Ramnagar)', 'आर. के. लक्ष्मण संग्रहालय (रामनगर)', 'आर. के. लक्ष्मण संग्रहालय (रामनगर)', 18.5712, 73.7758, ST_SetSRID(ST_MakePoint(73.7758, 18.5712), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"R K Laxman Museum"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["115"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punerimetro.in', '2026-12-03T11:45:00Z', 'partial', NULL),
  ('stn-balewadi-hs', 'L3_BHS', 'Balewadi High Street', 'बालेवाडी हाय स्ट्रीट', 'बालेवाडी हाई स्ट्रीट', 18.5678, 73.7812, ST_SetSRID(ST_MakePoint(73.7812, 18.5678), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Balewadi High Street"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["115"],"auto_rickshaw_stand":true,"e_rickshaw_available":true,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punerimetro.in', '2026-12-03T11:45:00Z', 'partial', NULL),
  ('stn-balewadi-phata', 'L3_BPH', 'Balewadi Phata', 'बालेवाडी फाटा', 'बालेवाडी फाटा', 18.5634, 73.7865, ST_SetSRID(ST_MakePoint(73.7865, 18.5634), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Baner-Balewadi Junction"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["115","114"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punerimetro.in', '2026-12-03T11:45:00Z', 'partial', NULL),
  ('stn-baner-gaon', 'L3_BNG', 'Baner Gaon', 'बाणेर गाव', 'बाणेर गांव', 18.5592, 73.7918, ST_SetSRID(ST_MakePoint(73.7918, 18.5592), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Baner Gaon Road"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["114","115"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punerimetro.in', '2026-12-03T11:45:00Z', 'partial', NULL),
  ('stn-baner', 'L3_BNR', 'Baner Pashan Link Road (Baner)', 'बाणेर पाषाण लिंक रोड', 'बाणेर पाषाण लिंक रोड', 18.5540, 73.7995, ST_SetSRID(ST_MakePoint(73.7995, 18.5540), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Baner-Pashan Link Road"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["114","115"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punerimetro.in', '2026-12-03T11:45:00Z', 'partial', NULL),
  ('stn-aundh-l3', 'L3_AUD', 'Aundh (Krushi Anusandhan)', 'औंध (कृषी संशोधन)', 'औंध (कृषि अनुसंधान)', 18.5515, 73.8092, ST_SetSRID(ST_MakePoint(73.8092, 18.5515), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"YASHADA / Aundh Road"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["114","115"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punerimetro.in', '2026-12-03T11:45:00Z', 'partial', NULL),
  ('stn-sakal-nagar', 'L3_SKL', 'Sakal Nagar', 'सकाळ नगर', 'सकाल नगर', 18.5482, 73.8165, ST_SetSRID(ST_MakePoint(73.8165, 18.5482), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Sakal Nagar / Baner Rd"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["114","115"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punerimetro.in', '2026-12-03T11:45:00Z', 'partial', NULL),
  ('stn-sppu', 'L3_SPPU', 'Savitribai Phule Pune University', 'सावित्रीबाई फुले पुणे विद्यापीठ', 'सावित्रीबाई फुले पुणे विश्वविद्यालय', 18.5468, 73.8258, ST_SetSRID(ST_MakePoint(73.8258, 18.5468), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"SPPU Main Gate"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["2","114","115"],"auto_rickshaw_stand":true,"e_rickshaw_available":true,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punerimetro.in', '2026-12-03T11:45:00Z', 'partial', NULL),
  ('stn-bhosale-nagar', 'L3_BHN', 'Bhosale Nagar (RBI)', 'भोसले नगर (आरबीआय)', 'भोसले नगर (आरबीआई)', 18.5401, 73.8335, ST_SetSRID(ST_MakePoint(73.8335, 18.5401), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"RBI / Ganeshkhind Road"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["2","114"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punerimetro.in', '2026-12-03T11:45:00Z', 'partial', NULL),
  ('stn-agri-college', 'L3_AGR', 'Agriculture College', 'कृषी महाविद्यालय', 'कृषि महाविद्यालय', 18.5355, 73.8412, ST_SetSRID(ST_MakePoint(73.8412, 18.5355), 4326)::geography, 'elevated', 'operational', FALSE,
    '[{"id":"Gate A","direction":"Sinchan Nagar / Agri College"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["2","114"],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punerimetro.in', '2026-12-03T11:45:00Z', 'partial', NULL),
  ('stn-shivajinagar-l3', 'L3_SVN', 'Shivaji Nagar (Line 3)', 'शिवाजीनगर (मार्ग ३)', 'शिवाजीनगर (लाइन 3)', 18.5320, 73.8498, ST_SetSRID(ST_MakePoint(73.8498, 18.5320), 4326)::geography, 'elevated', 'operational', TRUE,
    '[{"id":"Gate A","direction":"Shivajinagar Terminus / Walk to Purple Line"}]'::jsonb,
    '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":["2","5","11","50"],"auto_rickshaw_stand":true,"e_rickshaw_available":true,"best_effort_note":"Best-effort PMPML/auto info"}'::jsonb,
    'https://www.punerimetro.in', '2026-12-03T11:45:00Z', 'partial', 'Elevated Line 3 station adjacent to underground Purple Line Shivajinagar.'),

  -- Under-Construction & Proposed Extension Key Stations
  ('stn-nigdi', 'NGD', 'Bhakti Shakti (Nigdi)', 'भक्ती शक्ती (निगडी)', 'भक्ति शक्ति (निगडी)', 18.6531, 73.7695, ST_SetSRID(ST_MakePoint(73.7695, 18.6531), 4326)::geography, 'elevated', 'under_construction', FALSE,
    '[]'::jsonb, '{"lifts":true,"escalators":true,"washrooms":true,"parking":true,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":[],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Under construction"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'partial', 'Northern terminal of PCMC–Nigdi extension.'),
  ('stn-katraj', 'KTR', 'Katraj', 'कात्रज', 'कात्रज', 18.4529, 73.8652, ST_SetSRID(ST_MakePoint(73.8652, 18.4529), 4326)::geography, 'underground', 'under_construction', FALSE,
    '[]'::jsonb, '{"lifts":true,"escalators":true,"washrooms":true,"parking":true,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":[],"auto_rickshaw_stand":true,"e_rickshaw_available":false,"best_effort_note":"Under construction"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'partial', 'Southern terminal of Swargate–Katraj underground extension.'),
  ('stn-chandani-chowk', 'CHC', 'Chandani Chowk', 'चांदणी चौक', 'चांदनी चौक', 18.5067, 73.7798, ST_SetSRID(ST_MakePoint(73.7798, 18.5067), 4326)::geography, 'elevated', 'proposed', FALSE,
    '[]'::jsonb, '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":[],"auto_rickshaw_stand":false,"e_rickshaw_available":false,"best_effort_note":"Proposed extension"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'partial', 'Proposed Vanaz–Chandani Chowk extension.'),
  ('stn-wagholi', 'WGH', 'Wagholi', 'वाघोली', 'वाघोली', 18.5794, 73.9806, ST_SetSRID(ST_MakePoint(73.9806, 18.5794), 4326)::geography, 'elevated', 'proposed', FALSE,
    '[]'::jsonb, '{"lifts":true,"escalators":true,"washrooms":true,"parking":true,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":[],"auto_rickshaw_stand":false,"e_rickshaw_available":false,"best_effort_note":"Proposed extension"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'partial', 'Proposed Ramwadi–Wagholi extension.'),
  ('stn-khadakwasla', 'KDK', 'Khadakwasla', 'खडकवासला', 'खड़कवासला', 18.4426, 73.7676, ST_SetSRID(ST_MakePoint(73.7676, 18.4426), 4326)::geography, 'elevated', 'proposed', FALSE,
    '[]'::jsonb, '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":[],"auto_rickshaw_stand":false,"e_rickshaw_available":false,"best_effort_note":"Proposed corridor"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'unverified', 'Proposed Khadakwasla–Kharadi corridor endpoint.'),
  ('stn-kharadi', 'KHR', 'Kharadi', 'खराडी', 'खराडी', 18.5515, 73.9348, ST_SetSRID(ST_MakePoint(73.9348, 18.5515), 4326)::geography, 'elevated', 'proposed', FALSE,
    '[]'::jsonb, '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":[],"auto_rickshaw_stand":false,"e_rickshaw_available":false,"best_effort_note":"Proposed corridor"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'unverified', 'Proposed Khadakwasla–Kharadi corridor endpoint.'),
  ('stn-hadapsar', 'HDP', 'Hadapsar', 'हडपसर', 'हडपसर', 18.5089, 73.9259, ST_SetSRID(ST_MakePoint(73.9259, 18.5089), 4326)::geography, 'elevated', 'proposed', FALSE,
    '[]'::jsonb, '{"lifts":true,"escalators":true,"washrooms":true,"parking":false,"wheelchair_access":true}'::jsonb,
    '{"pmpml_routes":[],"auto_rickshaw_stand":false,"e_rickshaw_available":false,"best_effort_note":"Proposed corridor"}'::jsonb,
    'https://www.punemetrorail.org', '2026-12-03T11:45:00Z', 'unverified', 'Proposed Hadapsar corridor hub.')
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 3. LINE_STATIONS (EXACT ORDERING & DISTANCES)
-- ============================================================================
INSERT INTO line_stations (
  line_id, station_id, ordering, direction_forward, direction_reverse,
  distance_from_start_km, travel_time_from_prev_min, platform_forward, platform_reverse, status
) VALUES
  -- Purple Line (1 -> 14)
  ('line-1', 'stn-pcmc', 1, 'Towards Swargate', 'Towards PCMC Bhavan', 0.00, 0, 'Platform 1', 'Platform 2', 'operational'),
  ('line-1', 'stn-sant-tukaram', 2, 'Towards Swargate', 'Towards PCMC Bhavan', 1.50, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-1', 'stn-bhosari', 3, 'Towards Swargate', 'Towards PCMC Bhavan', 2.80, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-1', 'stn-kasarwadi', 4, 'Towards Swargate', 'Towards PCMC Bhavan', 4.00, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-1', 'stn-phugewadi', 5, 'Towards Swargate', 'Towards PCMC Bhavan', 5.30, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-1', 'stn-dapodi', 6, 'Towards Swargate', 'Towards PCMC Bhavan', 6.50, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-1', 'stn-bopodi', 7, 'Towards Swargate', 'Towards PCMC Bhavan', 7.80, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-1', 'stn-khadki', 8, 'Towards Swargate', 'Towards PCMC Bhavan', 8.90, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-1', 'stn-range-hills', 9, 'Towards Swargate', 'Towards PCMC Bhavan', 10.60, 3, 'Platform 1', 'Platform 2', 'operational'),
  ('line-1', 'stn-shivajinagar', 10, 'Towards Swargate', 'Towards PCMC Bhavan', 12.30, 3, 'Platform 1', 'Platform 2', 'operational'),
  ('line-1', 'stn-district-court', 11, 'Towards Swargate', 'Towards PCMC Bhavan', 13.10, 2, 'Platform 1 (UG)', 'Platform 2 (UG)', 'operational'),
  ('line-1', 'stn-kasba-peth', 12, 'Towards Swargate', 'Towards PCMC Bhavan', 14.00, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-1', 'stn-mandai', 13, 'Towards Swargate', 'Towards PCMC Bhavan', 15.00, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-1', 'stn-swargate', 14, 'Towards Swargate', 'Towards PCMC Bhavan', 16.59, 3, 'Platform 1', 'Platform 2', 'operational'),

  -- Aqua Line (1 -> 15)
  ('line-2', 'stn-vanaz', 1, 'Towards Ramwadi', 'Towards Vanaz', 0.00, 0, 'Platform 1', 'Platform 2', 'operational'),
  ('line-2', 'stn-anand-nagar', 2, 'Towards Ramwadi', 'Towards Vanaz', 1.10, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-2', 'stn-ideal-colony', 3, 'Towards Ramwadi', 'Towards Vanaz', 1.90, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-2', 'stn-nal-stop', 4, 'Towards Ramwadi', 'Towards Vanaz', 2.90, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-2', 'stn-garware-college', 5, 'Towards Ramwadi', 'Towards Vanaz', 3.70, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-2', 'stn-deccan-gymkhana', 6, 'Towards Ramwadi', 'Towards Vanaz', 4.30, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-2', 'stn-sambhaji-udyan', 7, 'Towards Ramwadi', 'Towards Vanaz', 5.00, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-2', 'stn-pmc-bhavan', 8, 'Towards Ramwadi', 'Towards Vanaz', 5.90, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-2', 'stn-district-court', 9, 'Towards Ramwadi', 'Towards Vanaz', 6.70, 2, 'Platform 3 (EL)', 'Platform 4 (EL)', 'operational'),
  ('line-2', 'stn-pune-railway', 10, 'Towards Ramwadi', 'Towards Vanaz', 8.90, 3, 'Platform 1', 'Platform 2', 'operational'),
  ('line-2', 'stn-ruby-hall', 11, 'Towards Ramwadi', 'Towards Vanaz', 9.60, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-2', 'stn-bund-garden', 12, 'Towards Ramwadi', 'Towards Vanaz', 10.60, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-2', 'stn-yerawada', 13, 'Towards Ramwadi', 'Towards Vanaz', 12.10, 3, 'Platform 1', 'Platform 2', 'operational'),
  ('line-2', 'stn-kalyani-nagar', 14, 'Towards Ramwadi', 'Towards Vanaz', 13.50, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-2', 'stn-ramwadi', 15, 'Towards Ramwadi', 'Towards Vanaz', 15.70, 3, 'Platform 1', 'Platform 2', 'operational'),

  -- Line 3 / Pink Line (1 -> 23)
  ('line-3', 'stn-maan', 1, 'Towards District Court', 'Towards Maan (Hinjawadi)', 0.00, 0, 'Platform 1', 'Platform 2', 'operational'),
  ('line-3', 'stn-megapolis', 2, 'Towards District Court', 'Towards Maan (Hinjawadi)', 0.90, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-3', 'stn-maan-depot', 3, 'Towards District Court', 'Towards Maan (Hinjawadi)', 1.70, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-3', 'stn-quadron', 4, 'Towards District Court', 'Towards Maan (Hinjawadi)', 2.80, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-3', 'stn-infosys-p2', 5, 'Towards District Court', 'Towards Maan (Hinjawadi)', 3.60, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-3', 'stn-dohler', 6, 'Towards District Court', 'Towards Maan (Hinjawadi)', 4.40, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-3', 'stn-wipro-p2', 7, 'Towards District Court', 'Towards Maan (Hinjawadi)', 5.40, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-3', 'stn-hinjawadi-p1', 8, 'Towards District Court', 'Towards Maan (Hinjawadi)', 6.80, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-3', 'stn-wakad-chowk', 9, 'Towards District Court', 'Towards Maan (Hinjawadi)', 8.40, 3, 'Platform 1', 'Platform 2', 'operational'),
  ('line-3', 'stn-balewadi-stadium', 10, 'Towards District Court', 'Towards Maan (Hinjawadi)', 10.10, 3, 'Platform 1', 'Platform 2', 'operational'),
  ('line-3', 'stn-mitcon-balewadi', 11, 'Towards District Court', 'Towards Maan (Hinjawadi)', 11.10, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-3', 'stn-rk-laxman', 12, 'Towards District Court', 'Towards Maan (Hinjawadi)', 12.00, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-3', 'stn-balewadi-hs', 13, 'Towards District Court', 'Towards Maan (Hinjawadi)', 12.80, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-3', 'stn-balewadi-phata', 14, 'Towards District Court', 'Towards Maan (Hinjawadi)', 13.70, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-3', 'stn-baner-gaon', 15, 'Towards District Court', 'Towards Maan (Hinjawadi)', 14.50, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-3', 'stn-baner', 16, 'Towards District Court', 'Towards Maan (Hinjawadi)', 15.50, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-3', 'stn-aundh-l3', 17, 'Towards District Court', 'Towards Maan (Hinjawadi)', 16.60, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-3', 'stn-sakal-nagar', 18, 'Towards District Court', 'Towards Maan (Hinjawadi)', 17.50, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-3', 'stn-sppu', 19, 'Towards District Court', 'Towards Maan (Hinjawadi)', 18.60, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-3', 'stn-bhosale-nagar', 20, 'Towards District Court', 'Towards Maan (Hinjawadi)', 19.70, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-3', 'stn-agri-college', 21, 'Towards District Court', 'Towards Maan (Hinjawadi)', 20.80, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-3', 'stn-shivajinagar-l3', 22, 'Towards District Court', 'Towards Maan (Hinjawadi)', 22.10, 2, 'Platform 1', 'Platform 2', 'operational'),
  ('line-3', 'stn-district-court', 23, 'Towards District Court', 'Towards Maan (Hinjawadi)', 23.30, 2, 'Platform 5 (L3)', 'Platform 6 (L3)', 'operational')
ON CONFLICT (line_id, station_id) DO NOTHING;

-- ============================================================================
-- 4. INTERCHANGES
-- ============================================================================
INSERT INTO interchanges (
  station_id, from_line_id, to_line_id, walking_time_sec, penalty_sec, is_paid_area, notes, source_url, verified_at
) VALUES
  ('stn-district-court', 'line-1', 'line-2', 180, 240, TRUE, 'Paid-area subway & escalators between UG Purple and EL Aqua.', 'https://www.punemetrorail.org', '2026-12-03T11:45:00Z'),
  ('stn-district-court', 'line-2', 'line-1', 180, 240, TRUE, 'Paid-area subway & escalators between EL Aqua and UG Purple.', 'https://www.punemetrorail.org', '2026-12-03T11:45:00Z'),
  ('stn-district-court', 'line-1', 'line-3', 210, 270, TRUE, 'Paid-area interchange to Line 3.', 'https://www.punerimetro.in', '2026-12-03T11:45:00Z'),
  ('stn-district-court', 'line-3', 'line-1', 210, 270, TRUE, 'Paid-area interchange to Purple Line.', 'https://www.punerimetro.in', '2026-12-03T11:45:00Z'),
  ('stn-district-court', 'line-2', 'line-3', 150, 210, TRUE, 'Elevated concourse interchange between Aqua and Line 3.', 'https://www.punerimetro.in', '2026-12-03T11:45:00Z'),
  ('stn-district-court', 'line-3', 'line-2', 150, 210, TRUE, 'Elevated concourse interchange between Line 3 and Aqua.', 'https://www.punerimetro.in', '2026-12-03T11:45:00Z')
ON CONFLICT (station_id, from_line_id, to_line_id) DO NOTHING;

-- ============================================================================
-- 5. MULTILINGUAL STATION ALIASES (EN / MR / HI + PHONETIC)
-- ============================================================================
INSERT INTO station_aliases (station_id, language, text, is_primary, phonetic_key) VALUES
  ('stn-swargate', 'en', 'Swargate', TRUE, 'swargate'),
  ('stn-swargate', 'mr', 'स्वारगेट', TRUE, 'swargate'),
  ('stn-swargate', 'hi', 'स्वारगेट', TRUE, 'swargate'),
  ('stn-swargate', 'en', 'Svar Gate', FALSE, 'swargate'),
  ('stn-district-court', 'en', 'District Court', TRUE, 'district court'),
  ('stn-district-court', 'en', 'Civil Court', FALSE, 'civil court'),
  ('stn-district-court', 'mr', 'जिल्हा न्यायालय', TRUE, 'jilha nyayalaya'),
  ('stn-district-court', 'mr', 'सिव्हिल कोर्ट', FALSE, 'civil court'),
  ('stn-district-court', 'hi', 'जिला न्यायालय', TRUE, 'jila nyayalaya'),
  ('stn-district-court', 'hi', 'सिविल कोर्ट', FALSE, 'civil court'),
  ('stn-shivajinagar', 'en', 'Shivajinagar', TRUE, 'shivajinagar'),
  ('stn-shivajinagar', 'en', 'Shivaji Nagar', FALSE, 'shivajinagar'),
  ('stn-shivajinagar', 'mr', 'शिवाजीनगर', TRUE, 'shivajinagar'),
  ('stn-shivajinagar', 'hi', 'शिवाजीनगर', TRUE, 'shivajinagar'),
  ('stn-mandai', 'en', 'Mandai', TRUE, 'mandai'),
  ('stn-mandai', 'en', 'Mahatma Phule Mandai', FALSE, 'mandai'),
  ('stn-mandai', 'mr', 'मंडई', TRUE, 'mandai'),
  ('stn-mandai', 'hi', 'मंडई', TRUE, 'mandai'),
  ('stn-pcmc', 'en', 'PCMC', TRUE, 'pcmc'),
  ('stn-pcmc', 'en', 'PCMC Bhavan', FALSE, 'pcmc bhavan'),
  ('stn-pcmc', 'en', 'Pimpri Chinchwad', FALSE, 'pimpri chinchwad'),
  ('stn-pcmc', 'mr', 'पिंपरी चिंचवड', TRUE, 'pimpri chinchwad'),
  ('stn-bhosari', 'en', 'Bhosari', TRUE, 'bhosari'),
  ('stn-bhosari', 'en', 'Nashik Phata', FALSE, 'nashik phata'),
  ('stn-vanaz', 'en', 'Vanaz', TRUE, 'vanaz'),
  ('stn-vanaz', 'mr', 'वनाज', TRUE, 'vanaz'),
  ('stn-vanaz', 'hi', 'वनाज', TRUE, 'vanaz'),
  ('stn-ramwadi', 'en', 'Ramwadi', TRUE, 'ramwadi'),
  ('stn-ramwadi', 'mr', 'रामवाडी', TRUE, 'ramwadi'),
  ('stn-ramwadi', 'hi', 'रामवाडी', TRUE, 'ramwadi'),
  ('stn-deccan-gymkhana', 'en', 'Deccan', TRUE, 'deccan'),
  ('stn-deccan-gymkhana', 'en', 'Deccan Gymkhana', FALSE, 'deccan gymkhana'),
  ('stn-deccan-gymkhana', 'mr', 'डेक्कन', TRUE, 'deccan'),
  ('stn-pune-railway', 'en', 'Pune Railway Station', TRUE, 'pune railway station'),
  ('stn-pune-railway', 'en', 'Pune Station', FALSE, 'pune station'),
  ('stn-pune-railway', 'en', 'Pune Junction', FALSE, 'pune junction'),
  ('stn-hinjawadi-p1', 'en', 'Hinjawadi Phase 1', TRUE, 'hinjawadi phase 1'),
  ('stn-hinjawadi-p1', 'en', 'Hinjewadi Phase 1', FALSE, 'hinjewadi phase 1'),
  ('stn-hinjawadi-p1', 'mr', 'हिंजवडी', TRUE, 'hinjawadi'),
  ('stn-infosys-p2', 'en', 'Infosys Phase 2', TRUE, 'infosys phase 2'),
  ('stn-wipro-p2', 'en', 'Wipro Phase 2', TRUE, 'wipro phase 2'),
  ('stn-wakad-chowk', 'en', 'Wakad Chowk', TRUE, 'wakad chowk'),
  ('stn-sppu', 'en', 'Pune University', TRUE, 'pune university'),
  ('stn-sppu', 'en', 'University', FALSE, 'university')
ON CONFLICT (station_id, language, text) DO NOTHING;

-- ============================================================================
-- 6. SCHEDULES, FARE SLABS & FARE RULES
-- ============================================================================
INSERT INTO routes_schedules (
  line_id, day_type, first_train, last_train, peak_headway_min, offpeak_headway_min,
  source_url, verified_at
) VALUES
  ('line-1', 'weekday', '06:00:00', '22:30:00', 7, 12, 'https://www.punemetrorail.org', '2026-12-03T11:45:00Z'),
  ('line-1', 'saturday', '06:00:00', '22:30:00', 8, 12, 'https://www.punemetrorail.org', '2026-12-03T11:45:00Z'),
  ('line-1', 'sunday', '06:00:00', '22:30:00', 10, 15, 'https://www.punemetrorail.org', '2026-12-03T11:45:00Z'),
  ('line-2', 'weekday', '06:00:00', '22:30:00', 7, 12, 'https://www.punemetrorail.org', '2026-12-03T11:45:00Z'),
  ('line-2', 'saturday', '06:00:00', '22:30:00', 8, 12, 'https://www.punemetrorail.org', '2026-12-03T11:45:00Z'),
  ('line-2', 'sunday', '06:00:00', '22:30:00', 10, 15, 'https://www.punemetrorail.org', '2026-12-03T11:45:00Z'),
  ('line-3', 'weekday', '06:00:00', '22:00:00', 8, 15, 'https://www.punerimetro.in', '2026-12-03T11:45:00Z'),
  ('line-3', 'saturday', '06:00:00', '22:00:00', 10, 15, 'https://www.punerimetro.in', '2026-12-03T11:45:00Z'),
  ('line-3', 'sunday', '06:00:00', '22:00:00', 12, 15, 'https://www.punerimetro.in', '2026-12-03T11:45:00Z')
ON CONFLICT DO NOTHING;

INSERT INTO fare_slabs (min_km, max_km, base_fare_inr, effective_from, source_url, verified_at) VALUES
  (0.00, 2.00, 10, '2026-01-01', 'https://www.punemetrorail.org', '2026-12-03T11:45:00Z'),
  (2.01, 4.00, 20, '2026-01-01', 'https://www.punemetrorail.org', '2026-12-03T11:45:00Z'),
  (4.01, 12.00, 30, '2026-01-01', 'https://www.punemetrorail.org', '2026-12-03T11:45:00Z'),
  (12.01, 18.00, 40, '2026-01-01', 'https://www.punemetrorail.org', '2026-12-03T11:45:00Z'),
  (18.01, 100.00, 50, '2026-01-01', 'https://www.punemetrorail.org', '2026-12-03T11:45:00Z')
ON CONFLICT (min_km, max_km, effective_from) DO NOTHING;

INSERT INTO fare_rules (rider_type, discount_percent, multiplier, min_fare_inr, description, source_url, verified_at) VALUES
  ('regular', 0.00, 1.00, 10, 'Standard single journey QR / token fare', 'https://www.punemetrorail.org', '2026-12-03T11:45:00Z'),
  ('smart_card', 10.00, 0.90, 9, 'One Pune NCMC Smart Card 10% discount', 'https://www.punemetrorail.org', '2026-12-03T11:45:00Z'),
  ('student', 30.00, 0.70, 7, 'Student pass concession (configurable)', 'https://www.punemetrorail.org', '2026-12-03T11:45:00Z'),
  ('weekend_discount', 15.00, 0.85, 8, 'Weekend / off-peak promotional discount', 'https://www.punemetrorail.org', '2026-12-03T11:45:00Z')
ON CONFLICT (rider_type) DO NOTHING;

-- ============================================================================
-- 7. INITIAL VERSION, ESTIMATED CROWD & SAMPLE ALERT
-- ============================================================================
INSERT INTO data_versions (version, checksum, notes) VALUES
  ('1.0.0', 'pune-metro-verified-2026-12-03', 'Initial verified seed for Purple, Aqua, Line 3 & extensions')
ON CONFLICT (version) DO NOTHING;

INSERT INTO crowd_levels (station_id, line_id, source, level, occupancy_percent) VALUES
  ('stn-district-court', 'line-1', 'estimated', 'high', 72),
  ('stn-swargate', 'line-1', 'estimated', 'moderate', 55),
  ('stn-hinjawadi-p1', 'line-3', 'estimated', 'high', 78);

INSERT INTO service_alerts (
  title_en, title_mr, title_hi, body_en, body_mr, body_hi,
  severity, affected_line_ids, affected_station_ids, is_active, source_url
) VALUES (
  'Normal Service on Purple, Aqua & Line 3',
  'जांभळी, अ‍ॅक्वा आणि मार्ग ३ वर सेवा सुरळीत सुरू आहे',
  'पर्पल, एक्वा और लाइन 3 पर सेवा सामान्य रूप से चल रही है',
  'Trains are running on schedule. Helpline: 1800-270-5501.',
  'सर्व गाड्या वेळेवर धावत आहेत. मदत क्रमांक: १८००-२७०-५५०१.',
  'सभी ट्रेनें समय पर चल रही हैं। हेल्पलाइन: 1800-270-5501।',
  'info',
  ARRAY['line-1','line-2','line-3'],
  ARRAY[]::TEXT[],
  TRUE,
  'https://www.punemetrorail.org'
);

COMMIT;
