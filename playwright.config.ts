import { defineConfig } from '@playwright/test';

// Runs each scenario's check from `checks/` in a fresh browser, against a Composer that loads this plugin from the dev
// server. COMPOSER_URL names the Composer (Composer Preview by default). A fresh browser has no identity there and stops
// at Composer's sign-in page, so these tests pass only once the pipeline has a way in. COMPOSER_STORAGE_STATE can name a
// Playwright storage-state file for one; whether such a file carries a DXOS identity is not yet tried.
export default defineConfig({
  testDir: 'e2e',
  timeout: 10 * 60_000,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: process.env.COMPOSER_URL ?? 'https://preview.composer.space',
    storageState: process.env.COMPOSER_STORAGE_STATE,
    viewport: { width: 1448, height: 756 },
  },
  webServer: {
    command: 'npx vite',
    url: 'http://localhost:3967/manifest.json',
    reuseExistingServer: true,
  },
});
