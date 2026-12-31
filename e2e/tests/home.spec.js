import { test, expect } from '@playwright/test';

test('home page opens for a logged-out visitor', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveURL('/');
  await expect(
    page.getByRole('heading', { name: 'Discover your perfect study spot.' })
  ).toBeVisible();
});
