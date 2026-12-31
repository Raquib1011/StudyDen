import { test, expect } from '../support/fixtures.js';

test.describe('Home page', () => {
  test('shows the welcome content to a logged-out visitor', async ({ page }) => {
    await page.goto('/');

    // Regression: logged-out visitors used to be sent to /login from here.
    await expect(page).toHaveURL('/');
    await expect(
      page.getByRole('heading', { name: 'Discover your perfect study spot.' })
    ).toBeVisible();
    await expect(page.getByRole('link', { name: 'Explore Spots' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Top Rated Spots' })).toBeVisible();
    await expect(page.getByText('Members')).toBeVisible();
  });

  test('has navigation that leads to the login page', async ({ page, isMobile }) => {
    await page.goto('/');

    // On a phone the links are inside the menu.
    if (isMobile) await page.getByRole('button', { name: 'Open menu' }).click();
    await page.getByRole('banner').getByRole('link', { name: 'Login' }).click();

    await expect(page).toHaveURL('/login');
    await expect(page.getByRole('heading', { name: 'Login' })).toBeVisible();
  });
});
