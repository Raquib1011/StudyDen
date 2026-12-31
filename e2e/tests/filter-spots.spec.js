import { randomUUID } from 'node:crypto';
import { test, expect } from '../support/fixtures.js';

test.describe('Search and filter study spots', () => {
  let tag;

  // Three spots that differ in area, amenities and rating. The unique tag is in
  // every title, so searching for it hides spots made by other tests.
  test.beforeEach(async ({ api, loggedInPage: page }) => {
    tag = randomUUID().slice(0, 8);
    const cafe = await api.createSpot({
      title: `Cafe ${tag}`,
      address: `Dhanmondi ${tag}`,
      amenities: ['WiFi', 'Parking'],
    });
    const library = await api.createSpot({
      title: `Library ${tag}`,
      address: `Dhanmondi ${tag}`,
      amenities: ['WiFi'],
    });
    await api.createSpot({
      title: `Rooftop ${tag}`,
      address: `Gulshan ${tag}`,
      amenities: ['WiFi', 'Parking'],
    });
    for (const [spot, rating] of [[cafe, 5], [library, 3]]) {
      await api.checkIn(spot, { crowdLevel: 3, noiseLevel: 3 });
      await api.review(spot, rating);
    }

    await page.goto('/spots');
  });

  const search = async (page, text) => {
    await page.getByPlaceholder('Search by title, address, or description...').fill(text);
    await page.getByRole('button', { name: 'Search', exact: true }).click();
  };

  const applyFilters = async (page, { amenities = [], rating }) => {
    await page.getByRole('button', { name: /^Filters/ }).click();
    const popup = page.getByRole('dialog', { name: 'Filter study spots' });
    for (const amenity of amenities) await popup.getByText(amenity, { exact: true }).click();
    if (rating) await popup.getByText(rating, { exact: true }).click();
    await popup.getByRole('button', { name: 'Show spots' }).click();
    await expect(popup).toBeHidden();
  };

  // Checks the complete list, so an extra spot fails the test as well as a
  // missing one. Newest spots come first.
  const expectSpots = async (page, names) => {
    await expect(page.getByRole('heading', { level: 3 })).toHaveText(
      names.map((name) => `${name} ${tag}`)
    );
  };

  test('by area', async ({ loggedInPage: page }) => {
    await search(page, tag);
    await expectSpots(page, ['Rooftop', 'Library', 'Cafe']);

    await search(page, `Dhanmondi ${tag}`);
    await expectSpots(page, ['Library', 'Cafe']);
  });

  test('by several amenities at once', async ({ loggedInPage: page }) => {
    await search(page, tag);
    await applyFilters(page, { amenities: ['WiFi', 'Parking'] });
    await expectSpots(page, ['Rooftop', 'Cafe']);

    await page.getByRole('button', { name: 'Remove Parking filter' }).click();
    await expectSpots(page, ['Rooftop', 'Library', 'Cafe']);
  });

  test('by minimum rating', async ({ loggedInPage: page }) => {
    await search(page, tag);
    await applyFilters(page, { rating: '3+ Stars' });
    await expectSpots(page, ['Library', 'Cafe']);

    await applyFilters(page, { rating: '4+ Stars' });
    await expectSpots(page, ['Cafe']);
  });

  test('by area, amenity and rating together', async ({ loggedInPage: page }) => {
    await search(page, `Dhanmondi ${tag}`);
    await applyFilters(page, { amenities: ['Parking'], rating: '4+ Stars' });
    await expectSpots(page, ['Cafe']);

    await applyFilters(page, { amenities: ['Snacks'] });
    await expect(page.getByText('No study spots found')).toBeVisible();

    await page.getByRole('button', { name: 'Clear all' }).click();
    await expectSpots(page, ['Library', 'Cafe']);
  });

  test('ignores an old answer that arrives after a newer one', async ({ loggedInPage: page }) => {
    // Regression: a slow, outdated answer used to replace the newer results.
    // Hold back the answer to the first search until the second one is shown.
    let release;
    const released = new Promise((resolve) => (release = resolve));
    const isFirstSearch = (url) => new URL(url).searchParams.get('search') === tag;
    await page.route(isFirstSearch, async (route) => {
      const response = await route.fetch();
      await released;
      await route.fulfill({ response });
    });

    await search(page, tag);
    await search(page, `Dhanmondi ${tag}`);
    await expectSpots(page, ['Library', 'Cafe']);

    const oldAnswer = page.waitForResponse((response) => isFirstSearch(response.url()));
    release();
    await (await oldAnswer).finished();
    // Give the page two frames to draw, in case it does use the old answer.
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    );
    await expectSpots(page, ['Library', 'Cafe']);
  });
});
