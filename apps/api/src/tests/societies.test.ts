import request from 'supertest';
import app from '../app';

describe('Societies Module', () => {
  it('creates a new society', async () => {
    const res = await request(app).post('/api/societies').send({
      name: 'Test Society',
      address: '123 Test St',
      slug: 'test-society',
    });
    expect(res.status).toBe(201);
  });

  it('lists all societies', async () => {
    const res = await request(app).get('/api/societies');
    expect(res.status).toBe(200);
  });
});