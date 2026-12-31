import { test, expect } from '../support/fixtures.js';

async function logIn(page, email, password) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Login' }).click();
}

test.describe('Login', () => {
  test('a correct password opens the logged-in home page', async ({ page, account }) => {
    await logIn(page, account.email, account.password);

    await expect(page).toHaveURL('/');
    await expect(page.getByRole('heading', { name: 'Welcome back, Tester!' })).toBeVisible();
  });

  test('a wrong password shows an error and stays on the login page', async ({ page, account }) => {
    await logIn(page, account.email, 'wrong-password');

    await expect(page.getByText('Invalid credentials')).toBeVisible();
    await expect(page).toHaveURL('/login');
  });

  test('a logged-out visitor cannot open the spots page', async ({ page }) => {
    await page.goto('/spots');

    await expect(page).toHaveURL('/login');
  });
});
