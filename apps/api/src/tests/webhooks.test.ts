import request from 'supertest';
import app from '../app';

describe('Webhooks Module', () => {
  it('creates a new webhook', async () => {
    const res = await request(app).post('/api/webhooks').send({
      url: 'https://example.com/webhook',
      events: ['payment.completed'],
      secret: 'test-secret',
    });
    expect(res.status).toBe(201);
  });

  it('lists all webhooks', async () => {
    const res = await request(app).get('/api/webhooks');
    expect(res.status).toBe(200);
  });
});