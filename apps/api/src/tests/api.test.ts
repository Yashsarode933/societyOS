import request from 'supertest';
import app from '../app';

describe('API Module', () => {
  it('loads the API routes without errors', async () => {
    const res = await request(app).get('/api');
    expect(res.status).toBe(200);
  });

  it('returns 404 for unknown routes', async () => {
    const res = await request(app).get('/api/unknown');
    expect(res.status).toBe(404);
  });
});