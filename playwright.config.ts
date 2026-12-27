import { existsSync } from 'node:fs'
import { defineConfig, devices } from '@playwright/test'

if (existsSync('.env.local')) process.loadEnvFile('.env.local')

const E2E = 'http://127.0.0.1:3100'
const phone = { viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true }
const desktop = { viewport: { width: 1280, height: 900 } }

export default defineConfig({
  testDir: 'tests/e2e',
  tsconfig: 'tests/tsconfig.json',
  // Every test makes its own accounts and clubs, so languages and sizes can run side by side.
  fullyParallel: true,
  workers: 4,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  outputDir: 'test-results',
  use: {
    baseURL: E2E,
    ...devices['Desktop Chrome'],
    channel: 'chrome', // the installed Google Chrome, with a throwaway profile
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'ar-phone', use: { ...phone, locale: 'ar' } },
    { name: 'en-phone', use: { ...phone, locale: 'en' } },
    { name: 'ar-desktop', use: { ...desktop, locale: 'ar' } },
    { name: 'en-desktop', use: { ...desktop, locale: 'en' } },
  ],
  // Its own port, so it never meets a dev server. Build first: `npm run build`.
  webServer: { command: 'npx next start -H 127.0.0.1 -p 3100', url: `${E2E}/ar`, env: { SITE_URL: E2E, RIGHTS_CONTACT: 'rights@example.org', NODE_OPTIONS: '--import ./tests/e2e/open-library.mjs' }, reuseExistingServer: false, timeout: 30_000 },
})
