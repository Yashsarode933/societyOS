import request from 'supertest';
import app from '../app';

describe('Uploads Module', () => {
  it('handles file upload', async () => {
    const res = await request(app)
      .post('/api/uploads')
      .attach('file', Buffer.from('test content'), 'test.txt');
    expect(res.status).toBe(201);
  });

  it('returns upload URL', async () => {
    const res = await request(app).get('/api/uploads');
    expect(res.status).toBe(200);
  });
});