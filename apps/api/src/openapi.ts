export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'MetroVoice Pune API',
    version: '1.0.0',
    description: 'Voice-first commuter assistant API for Pune Metro (Maha-Metro & PMRDA Line 3).',
  },
  servers: [{ url: '/api/v1' }],
  paths: {
    '/health': { get: { summary: 'Health check', responses: { '200': { description: 'OK' } } } },
    '/static/version': { get: { summary: 'Get offline bundle version', responses: { '200': { description: 'Version metadata' } } } },
    '/static/bundle': { get: { summary: 'Download offline transit bundle', responses: { '200': { description: 'Full offline bundle' } } } },
    '/lines': { get: { summary: 'List metro lines and extensions', responses: { '200': { description: 'Lines list' } } } },
    '/stations': { get: { summary: 'List stations with pagination', responses: { '200': { description: 'Stations list' } } } },
    '/stations/{id}': { get: { summary: 'Get station exits, gates, amenities', responses: { '200': { description: 'Station detail' } } } },
    '/route': { post: { summary: 'Compute metro route with interchange & fare', responses: { '200': { description: 'Route result' } } } },
    '/fare': { post: { summary: 'Calculate fare by stations or distance', responses: { '200': { description: 'Fare breakdown' } } } },
    '/timings/{stationId}': { get: { summary: 'Get timetable-aware wait time and first/last train', responses: { '200': { description: 'Timings' } } } },
    '/voice/intent': { post: { summary: 'Resolve voice utterance to strict Zod intent JSON', responses: { '200': { description: 'StructuredIntent' } } } },
    '/traffic': { get: { summary: 'Get approach road traffic for key stations', responses: { '200': { description: 'Traffic list' } } } },
    '/crowd': { get: { summary: 'Get station crowd levels (measured/reported/estimated)', responses: { '200': { description: 'Crowd list' } } } },
    '/alerts': { get: { summary: 'Get active multilingual service alerts', responses: { '200': { description: 'Alerts list' } } } },
  },
};
