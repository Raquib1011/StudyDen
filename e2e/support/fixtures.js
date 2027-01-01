import { randomUUID } from 'node:crypto';
import { test as base, expect } from '@playwright/test';
import { API_URL } from '../urls.js';
import { fakeServices } from './fakeServices.js';

// Fixtures are Playwright's reusable setup and cleanup. A test receives one by
// naming it, for example: test('...', async ({ loggedInPage, api }) => { ... })
export const test = base.extend({
  // Every page uses the fake map services.
  page: async ({ page }, use) => {
    await fakeServices(page);
    await use(page);
  },

  // A brand-new account for one test. The browser is NOT logged in yet.
  // Everything after `use` is cleanup and runs even if the test fails.
  account: async ({ request }, use) => {
    const account = {
      name: 'Tester Playwright',
      email: `e2e-${randomUUID()}@example.com`,
      password: randomUUID(),
    };
    await expect(await request.post(`${API_URL}/api/auth/register`, { data: account })).toBeOK();

    await use(account);

    const mySpots = await request.get(`${API_URL}/api/spots/my-spots`);
    await expect(mySpots).toBeOK();
    for (const spot of (await mySpots.json()).spots) {
      await expect(await request.delete(`${API_URL}/api/spots/${spot._id}`)).toBeOK();
    }
  },

  // A page already logged in as `account`. Copying the login cookie skips the
  // login form, which has its own tests.
  loggedInPage: async ({ page, request, account: _account }, use) => {
    await page.context().addCookies((await request.storageState()).cookies);
    await use(page);
  },

  // Shortcuts to prepare data as `account` without clicking through the screens.
  api: async ({ request, playwright, account: _account }, use) => {
    const post = async (path, data) => {
      const response = await request.post(`${API_URL}${path}`, { data });
      await expect(response).toBeOK();
      return response.json();
    };

    await use({
      createSpot: async (spot) => {
        const body = await post('/api/spots', {
          type: 'Public',
          address: 'Dhaka',
          amenities: [],
          lat: 23.78,
          lng: 90.41,
          ...spot,
        });
        return body.spot;
      },
      checkIn: async (spot, levels) =>
        (await post(`/api/spots/${spot._id}/check-in`, levels)).checkIn,
      // The app only accepts reviews from people who have checked in.
      review: (spot, rating) => post(`/api/spots/${spot._id}/reviews`, { rating }),

      // A written review by another, new account (one person can only leave one).
      reviewAs: async (name, spot, rating, reviewText, levels = { crowdLevel: 3, noiseLevel: 3 }) => {
        const person = await playwright.request.newContext();
        const steps = [
          ['/api/auth/register', { name, email: `e2e-${randomUUID()}@example.com`, password: randomUUID() }],
          [`/api/spots/${spot._id}/check-in`, levels],
          [`/api/spots/${spot._id}/reviews`, { rating, reviewText }],
        ];
        for (const [path, data] of steps) {
          await expect(await person.post(`${API_URL}${path}`, { data })).toBeOK();
        }
        await person.dispose();
      },
    });
  },
});

export { expect };
