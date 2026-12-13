// playwright.config.js
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });   // always read .env next to this file

if (!process.env.ADMIN_PASSWORD) {
  throw new Error(
    'ADMIN_PASSWORD is empty. Make sure a file named exactly ".env" (not ".env.txt") sits in the project ' +
    'root, next to playwright.config.js, and contains a line like: ADMIN_PASSWORD=your-password'
  );
}
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  globalSetup: require.resolve('./global-setup.js'),   // wakes the sleeping server before tests start
  timeout: 90_000,             // max time for one test (the free server is slow)
  expect: { timeout: 15_000 },
  retries: 1,                  // re-try once if the (free) server hiccups
  workers: 1,                  // tests share live data (payments, settings)
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['junit', { outputFile: 'results/junit.xml' }],   // for CI dashboards / test-management tools
    ['json', { outputFile: 'results/results.json' }],
    ['./reporters/sheet-reporter.js'],                // results.csv in your test-case sheet format
  ],
  use: {
    baseURL: 'https://occupai-backend-final-last.onrender.com',
    headless: true,
    // Desktop by default. To run in a phone-sized window: set DEVICE=mobile in .env
    ...(process.env.DEVICE === 'mobile' ? devices['Pixel 7'] : devices['Desktop Chrome']),
    actionTimeout: 15_000,       // a missing button fails in 15s, not minutes
    navigationTimeout: 45_000,
    trace: 'retain-on-failure',
  },
});