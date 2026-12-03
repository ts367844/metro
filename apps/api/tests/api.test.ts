import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

const app = createApp();

describe('MetroVoice Pune API v1', () => {
  it('GET /api/v1/health returns ok', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.headers['x-request-id']).toBeDefined();
  });

  it('GET /api/v1/static/bundle returns offline snapshot', async () => {
    const res = await request(app).get('/api/v1/static/bundle');
    expect(res.status).toBe(200);
    expect(res.body.lines.length).toBeGreaterThanOrEqual(3);
    expect(res.body.stations.length).toBeGreaterThanOrEqual(10);
  });

  it('POST /api/v1/route computes Vanaz -> Swargate with interchange', async () => {
    const res = await request(app).post('/api/v1/route').send({
      origin: 'stn-vanaz',
      destination: 'stn-swargate',
      preference: 'fastest',
      rider_type: 'smart_card',
    });
    expect(res.status).toBe(200);
    expect(res.body.interchanges_count).toBe(1);
    expect(res.body.fare.rider_type).toBe('smart_card');
  });

  it('POST /api/v1/voice/intent resolves Marathi/English query', async () => {
    const res = await request(app).post('/api/v1/voice/intent').send({
      text: 'Vanaz to Swargate',
      locale: 'en',
    });
    expect(res.status).toBe(200);
    expect(res.body.intent).toBe('FIND_ROUTE');
    expect(res.body.origin_station_id).toBe('stn-vanaz');
  });

  it('GET /api/v1/crowd and /api/v1/traffic return data with source', async () => {
    const crowd = await request(app).get('/api/v1/crowd');
    expect(crowd.status).toBe(200);
    expect(crowd.body.data[0].source).toBe('estimated');

    const traffic = await request(app).get('/api/v1/traffic');
    expect(traffic.status).toBe(200);
    expect(traffic.body.data.length).toBeGreaterThan(0);
  });

  it('Admin routes reject unauthenticated requests', async () => {
    const res = await request(app).put('/api/v1/admin/lines').send({
      id: 'line-1',
      status: 'operational',
    });
    expect(res.status).toBe(401);
  });
});
