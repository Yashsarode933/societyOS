import request from 'supertest';
import app from '../app';

describe('Settings Module', () => {
  it('returns settings for a tenant', async () => {
    // Assuming the existence of a helper to create a tenant; for now use the existing test helper
    const res = await request(app).get('/api/settings');
    expect(res.status).toBe(200);
  });
});