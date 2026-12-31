import { test, expect } from '../support/fixtures.js';

// The hour range the app should show, for example "19:00 - 20:00" in Dhaka time.
function dhakaHourRange(date) {
  const format = (time) =>
    new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
      timeZone: 'Asia/Dhaka',
    })
      .format(time)
      .replace(/:\d\d$/, ':00');
  const start = new Date(date);
  return `${format(start)} - ${format(new Date(start.getTime() + 60 * 60 * 1000))}`;
}

test.describe('Spot analytics', () => {
  test('shows crowd, noise and peak hour from check-ins', async ({ loggedInPage: page, api }) => {
    const spot = await api.createSpot({ title: 'Analytics spot' });
    const checkIn = await api.checkIn(spot, { crowdLevel: 4, noiseLevel: 2 });

    await page.goto(`/spots/${spot._id}`);

    await expect(page.getByRole('heading', { name: 'Spot Analytics' })).toBeVisible();
    await expect(page.getByTestId('analytics-crowd')).toContainText('4 - Busy');
    await expect(page.getByTestId('analytics-noise')).toContainText('2 - Quiet');
    await expect(page.getByTestId('analytics-total')).toHaveText(/^Total check-ins\s*1$/);
    // Regression: the peak hour used to be shown in UTC, six hours early.
    await expect(page.getByTestId('analytics-peak-hour')).toContainText(
      dhakaHourRange(checkIn.checkedInAt)
    );
  });

  test('updates after a check-in without reloading the page', async ({ loggedInPage: page, api }) => {
    const spot = await api.createSpot({ title: 'New spot' });

    await page.goto(`/spots/${spot._id}`);
    await expect(page.getByText('No analytics available yet for this study spot.')).toBeVisible();

    await page.getByRole('button', { name: 'Check In', exact: true }).click();
    await page.getByRole('button', { name: '5 - Packed' }).click();
    await page.getByRole('button', { name: '1 - Silent' }).click();
    await page.getByRole('button', { name: 'Submit Check-In' }).click();

    await expect(page.getByTestId('analytics-crowd')).toContainText('5 - Packed');
    await expect(page.getByTestId('analytics-noise')).toContainText('1 - Silent');
  });
});
