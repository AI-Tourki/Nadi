import { existsSync } from 'node:fs'
import { defineConfig, devices } from '@playwright/test'

if (existsSync('.env.local')) process.loadEnvFile('.env.local')

const E2E = 'http://127.0.0.1:3100'
const server = (port: number, env: Record<string, string> = {}) => ({
  command: `npx next start -H 127.0.0.1 -p ${port}`, url: `http://127.0.0.1:${port}/ar`, reuseExistingServer: false, timeout: 30_000,
  env: { SITE_URL: `http://127.0.0.1:${port}`, RIGHTS_CONTACT: 'rights@example.org', NODE_OPTIONS: '--import ./tests/e2e/open-library.mjs', ...env },
})
// The installed Google Chrome, with a throwaway profile.
const channel = 'chrome'
const phone = { channel, viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true }
const desktop = { channel, viewport: { width: 1280, height: 900 } }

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
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'ar-phone', testIgnore: 'safari.spec.ts', use: { ...phone, locale: 'ar' } },
    { name: 'en-phone', testIgnore: 'safari.spec.ts', use: { ...phone, locale: 'en' } },
    { name: 'ar-desktop', testIgnore: 'safari.spec.ts', use: { ...desktop, locale: 'ar' } },
    { name: 'en-desktop', testIgnore: 'safari.spec.ts', use: { ...desktop, locale: 'en' } },
    // Safari's engine, for what only it gets wrong. Needs `npx playwright install webkit` once. It is far slower on GitHub's Linux machines.
    { name: 'ar-safari', testMatch: 'safari.spec.ts', timeout: 120_000, use: { ...devices['iPhone 13'], locale: 'ar' } },
    { name: 'en-safari', testMatch: 'safari.spec.ts', timeout: 120_000, use: { ...devices['Desktop Safari'], locale: 'en' } },
  ],
  // Their own ports, so they never meet a dev server. The second is NADI before its first club. Build first: `npm run build`.
  webServer: [server(3100), server(3101, { NO_CLUBS: '1' })],
})
