import { randomUUID } from 'node:crypto';
import { test, expect } from '../support/fixtures.js';
import { FAKE_PLACE } from '../support/fakeServices.js';

test.describe('Create a study spot', () => {
  test('a posted spot appears in the list with its details', async ({ loggedInPage: page }) => {
    const title = `Quiet corner ${randomUUID().slice(0, 8)}`;

    await page.goto('/spots');
    await page.getByRole('button', { name: 'Post Spot', exact: true }).click();

    await page.getByPlaceholder('e.g., North End Coffee - Dhanmondi').fill(title);
    await page.getByRole('combobox').selectOption('Private');
    await page.getByPlaceholder(/^Describe the study environment/).fill('Calm in the mornings.');
    await page.getByPlaceholder('Search by place or address').fill('Dhanmondi');
    await page.getByRole('button', { name: FAKE_PLACE.address }).click();
    await page.getByRole('button', { name: 'WiFi', exact: true }).click();
    await page.getByRole('button', { name: 'Smoking Zone', exact: true }).click();
    await page.getByRole('button', { name: 'Post spot', exact: true }).click();

    // The form closes and the new spot is in the list.
    await expect(page.getByRole('heading', { name: 'Post new study spot' })).toBeHidden();
    const newSpot = page.getByRole('heading', { name: title });
    await expect(newSpot).toBeVisible();

    // Its own page shows what was entered, so it was really saved.
    await newSpot.click();
    await expect(page).toHaveURL(/\/spots\/[0-9a-f]{24}$/);
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    await expect(page.getByText(FAKE_PLACE.address)).toBeVisible();
    await expect(page.getByText('Calm in the mornings.')).toBeVisible();
    await expect(page.getByText('Private', { exact: true })).toBeVisible();
    await expect(page.getByText('WiFi', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Smoking Zone', { exact: true }).first()).toBeVisible();
  });

  test('a spot without a location is rejected', async ({ loggedInPage: page }) => {
    await page.goto('/spots');
    await page.getByRole('button', { name: 'Post Spot', exact: true }).click();
    await page.getByPlaceholder('e.g., North End Coffee - Dhanmondi').fill('No location');
    await page.getByRole('button', { name: 'Post spot', exact: true }).click();

    await expect(
      page.getByText('Please search or select the location from the map.')
    ).toBeVisible();
  });
});
