import { randomUUID } from 'node:crypto';
import { test, expect } from '../support/fixtures.js';
import { API_URL, LLM_URL } from '../urls.js';

const uniqueTitle = () => `Insight spot ${randomUUID().slice(0, 8)}`;

test.describe('AI review insights', () => {
  test('condenses reviews, links to the sources and hides invented points', async ({
    loggedInPage: page,
    api,
  }) => {
    const spot = await api.createSpot({ title: uniqueTitle() });
    await api.reviewAs('Ayesha Khan', spot, 5, 'Very quiet with fast WiFi');
    await api.reviewAs('Tanvir Ahmed', spot, 2, 'Too few charging points');

    await page.goto(`/spots/${spot._id}`);

    const insights = page.getByRole('region', { name: 'Review insights' });
    await expect(insights.getByText('Summary of 2 reviews.')).toBeVisible();
    await expect(insights.getByRole('listitem')).toHaveText([
      /^Very quiet with fast WiFi\s*Ayesha 5★$/,
      /^Too few charging points\s*Tanvir 2★$/,
    ]);
    // The fake AI also returned two points without a real review behind them.
    await expect(insights.getByText('Invented')).toBeHidden();

    await insights.getByRole('button', { name: 'Show review by Tanvir Ahmed' }).click();
    await expect(page.getByRole('article', { name: 'Review by Tanvir Ahmed' })).toBeFocused();
  });

  test('updates after a student posts a review', async ({ loggedInPage: page, api }) => {
    const spot = await api.createSpot({ title: uniqueTitle() });
    await api.reviewAs('Ayesha Khan', spot, 5, 'Quiet');
    await api.checkIn(spot, { crowdLevel: 2, noiseLevel: 2 });

    await page.goto(`/spots/${spot._id}`);
    const insights = page.getByRole('region', { name: 'Review insights' });
    await expect(insights.getByText('Insights appear once a spot has 2 written reviews.')).toBeVisible();

    await page.getByRole('button', { name: 'Rate 2 out of 5' }).click();
    await page.getByPlaceholder('Share your experience...').fill('Weak air conditioning');
    await page.getByRole('button', { name: 'Submit Review' }).click();

    await expect(insights.getByText('Summary of 2 reviews.')).toBeVisible();
    await expect(insights.getByText('Weak air conditioning')).toBeVisible();
  });

  test('answers questions only when the data supports it', async ({ loggedInPage: page, api }) => {
    const spot = await api.createSpot({ title: uniqueTitle() });
    await api.reviewAs('Ayesha Khan', spot, 5, 'Fast WiFi', { crowdLevel: 5, noiseLevel: 2 });

    await page.goto(`/spots/${spot._id}`);
    const insights = page.getByRole('region', { name: 'Review insights' });
    const ask = async (question) => {
      await insights.getByLabel('Ask about this spot').fill(question);
      await insights.getByRole('button', { name: 'Ask', exact: true }).click();
    };

    await ask('How is the WiFi?');
    await expect(insights.getByText('Students say the WiFi is fast.')).toBeVisible();
    await expect(insights.getByRole('button', { name: 'Show review by Ayesha Khan' })).toBeVisible();

    await ask('Is it crowded?');
    await expect(insights.getByText('Crowd is Packed.')).toBeVisible();
    await expect(insights.getByText('Based on check-ins.')).toBeVisible();

    // The AI admits it does not know.
    await ask('Is there parking?');
    await expect(insights.getByText("The reviews and check-ins don't mention that yet.")).toBeVisible();

    // The AI makes something up and points to a review that does not exist.
    await ask('Is there free pizza?');
    await expect(insights.getByText("The reviews and check-ins don't mention that yet.")).toBeVisible();
    await expect(insights.getByText('Yes, free pizza!')).toBeHidden();
  });

  test('keeps the page usable when the AI is down', async ({ loggedInPage: page, api }) => {
    const spot = await api.createSpot({ title: uniqueTitle() });
    await api.reviewAs('Ayesha Khan', spot, 4, 'AI-IS-DOWN but the chairs are good');
    await api.reviewAs('Tanvir Ahmed', spot, 4, 'Nice view');

    await page.goto(`/spots/${spot._id}`);

    await expect(page.getByText('Insights are not available right now.')).toBeVisible();
    await expect(page.getByText('Nice view')).toBeVisible();
    await expect(page.getByTestId('analytics-crowd')).toBeVisible();
  });

  test('reuses saved insights until a review is added', async ({ api, request }) => {
    const spot = await api.createSpot({ title: uniqueTitle() });
    await api.reviewAs('Ayesha Khan', spot, 5, 'Quiet');
    await api.reviewAs('Tanvir Ahmed', spot, 4, 'Clean');

    const getInsights = async () =>
      (await request.get(`${API_URL}/api/spots/${spot._id}/insights`)).json();
    const aiCalls = async () => (await (await request.get(LLM_URL)).json())[spot.title];

    const first = await getInsights();
    expect(first.reviewCount).toBe(2);
    expect(await getInsights()).toEqual(first);
    // Two visitors at the same moment must not cost two requests either.
    await Promise.all([getInsights(), getInsights()]);
    expect(await aiCalls()).toBe(1);

    await api.reviewAs('Nadia Islam', spot, 1, 'Loud music');
    const [updated] = await Promise.all([getInsights(), getInsights()]);
    expect(updated.reviewCount).toBe(3);
    expect(updated.cons.map((point) => point.text)).toEqual(['Loud music']);
    expect(await aiCalls()).toBe(2);
  });

  test('rejects anonymous visitors and unusable questions', async ({ api, request, playwright }) => {
    const spot = await api.createSpot({ title: uniqueTitle() });
    const url = `${API_URL}/api/spots/${spot._id}`;

    const visitor = await playwright.request.newContext();
    expect((await visitor.get(`${url}/insights`)).status()).toBe(401);
    expect((await visitor.post(`${url}/ask`, { data: { question: 'Quiet?' } })).status()).toBe(401);
    await visitor.dispose();

    for (const question of ['', '  a ', 'x'.repeat(201), { $gt: '' }]) {
      expect((await request.post(`${url}/ask`, { data: { question } })).status()).toBe(400);
    }

    // Nothing to read yet, so the AI is not asked at all.
    const insights = await (await request.get(`${url}/insights`)).json();
    expect(insights).toEqual({ status: 'not_enough_reviews', minReviews: 2 });
    const answer = await request.post(`${url}/ask`, { data: { question: 'How is the WiFi?' } });
    expect(await answer.json()).toEqual({ answered: false });
  });
});
