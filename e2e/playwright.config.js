import { defineConfig, devices } from '@playwright/test';
import { API_URL, BASE_URL, LLM_URL } from './urls.js';

// The tests run their own copy of StudyDen on separate ports with a separate
// database, so they never touch the app or data you use during development.
const MONGODB_URI = process.env.E2E_MONGODB_URI || 'mongodb://127.0.0.1:27017/studyden_e2e';

// Safety guard: the tests create and delete data, so refuse to run against
// anything that is not on this machine (the live site, MongoDB Atlas, ...).
const LOCAL = /^(https?|mongodb):\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/;
for (const [name, value] of Object.entries({ BASE_URL, API_URL, LLM_URL, E2E_MONGODB_URI: MONGODB_URI })) {
  if (!LOCAL.test(value)) {
    throw new Error(`${name} must point to localhost: these tests create and delete data.`);
  }
}

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,

  // Fail the CI run if someone leaves a test.only in the code.
  forbidOnly: !!process.env.CI,
  // One retry in CI, none locally, so flaky tests are noticed and fixed.
  retries: process.env.CI ? 1 : 0,

  reporter: [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL: BASE_URL,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },

  projects: [
    // API tests need no browser, so they run once and talk to the server directly.
    { name: 'API', testMatch: 'api.spec.js', use: { baseURL: API_URL } },
    { name: 'Desktop Chrome', testIgnore: 'api.spec.js', use: { ...devices['Desktop Chrome'] } },
    { name: 'Pixel 7', testIgnore: 'api.spec.js', use: { ...devices['Pixel 7'] } },
  ],

  // Playwright starts these servers, waits until each URL responds, runs the
  // tests, then stops them. Values in `env` win over the .env files.
  // Locally, a second run shares servers that are already up (for example when
  // the --ui window is open). These ports are only ever used by the tests.
  webServer: [
    {
      name: 'fake AI',
      command: 'node support/fakeLlm.js',
      url: LLM_URL,
      env: { PORT: new URL(LLM_URL).port },
      reuseExistingServer: !process.env.CI,
    },
    {
      name: 'server',
      command: 'node src/server.js',
      cwd: '../server',
      url: `${API_URL}/api/health`,
      env: {
        PORT: new URL(API_URL).port,
        MONGODB_URI,
        FRONTEND_URL: BASE_URL,
        JWT_SECRET: 'only-for-local-e2e-tests',
        BARIKOI_API_KEY: 'fake-key',
        LLM_API_KEY: 'fake-key',
        LLM_BASE_URL: LLM_URL,
        LLM_MODEL: 'fake-model',
      },
      reuseExistingServer: !process.env.CI,
    },
    {
      name: 'client',
      command: `npm run dev -- --port ${new URL(BASE_URL).port} --strictPort`,
      cwd: '../client',
      url: BASE_URL,
      env: { VITE_API_BASE_URL: API_URL, VITE_BARIKOI_API_KEY: 'fake-key' },
      reuseExistingServer: !process.env.CI,
    },
  ],
});
