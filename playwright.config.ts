import { existsSync } from 'node:fs'
import { defineConfig, devices } from '@playwright/test'

if (existsSync('.env.local')) process.loadEnvFile('.env.local')

const E2E = 'http://127.0.0.1:3100'
const server = (port: number, env: Record<string, string> = {}) => ({
  command: `npx next start -H 127.0.0.1 -p ${port}`, url: `http://127.0.0.1:${port}/ar`, reuseExistingServer: false, timeout: 30_000,
  env: { SITE_URL: `http://127.0.0.1:${port}`, RIGHTS_CONTACT: 'rights@example.org', NODE_OPTIONS: '--import ./tests/e2e/open-library.mjs', ...env },
})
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
  // Their own ports, so they never meet a dev server. The second is NADI before its first club. Build first: `npm run build`.
  webServer: [server(3100), server(3101, { NO_CLUBS: '1' })],
})
