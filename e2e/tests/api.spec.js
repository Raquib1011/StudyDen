import { test, expect } from '../support/fixtures.js';

// The same checks as the Newman suite (server/StudyDen_API_TestSuite.json),
// with stricter checks on the shape of each answer. No browser is involved.
test.describe('API', () => {
  test('GET /api/health answers within 500 ms', async ({ request }) => {
    // The first request also opens the connection, so time the second one.
    await request.get('/api/health');

    const start = performance.now();
    const response = await request.get('/api/health');
    const duration = performance.now() - start;

    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ ok: true, message: 'Server running' });
    expect(duration).toBeLessThan(500);
  });

  test('GET /api/home/stats returns the public totals', async ({ request }) => {
    const response = await request.get('/api/home/stats');

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('application/json');
    expect(await response.json()).toEqual({
      totalSpots: expect.any(Number),
      upcomingEvents: expect.any(Number),
      totalUsers: expect.any(Number),
    });
  });

  test('GET /api/spots returns spots and page information', async ({ request, api }) => {
    // Searching for a unique title keeps spots from other tests out of the answer.
    const title = `API spot ${Date.now()}`;
    const created = await api.createSpot({ title, amenities: ['WiFi'] });

    const response = await request.get('/api/spots', { params: { search: title } });

    expect(response.status()).toBe(200);
    const { spots, pagination } = await response.json();
    expect(pagination).toEqual({ total: 1, page: 1, limit: 9, pages: 1 });
    expect(spots).toHaveLength(1);
    expect(spots[0]).toMatchObject({
      _id: created._id,
      title,
      type: 'Public',
      address: 'Dhaka',
      amenities: ['WiFi'],
      averageRating: 0,
      totalReviews: 0,
      crowdStatus: 'N/A',
    });
  });

  test('GET /api/spots treats special characters as plain text', async ({ request, api }) => {
    // Regression: searching for "(" used to crash with a 500 error.
    const created = await api.createSpot({ title: `Roof (level 2) ${Date.now()}` });

    const response = await request.get('/api/spots', { params: { search: created.title } });

    expect(response.status()).toBe(200);
    expect((await response.json()).spots.map((spot) => spot._id)).toEqual([created._id]);
  });
});
