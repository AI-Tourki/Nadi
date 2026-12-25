import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

if (existsSync('.env.local')) process.loadEnvFile('.env.local')

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))
const alias = {
  '@': path('./src'),
  // Next.js resolves this marker itself; outside Next it would throw.
  'server-only': path('./tests/empty.ts'),
}

export default defineConfig({
  test: {
    projects: [
      { resolve: { alias }, test: { name: 'unit', include: ['tests/unit/**/*.test.ts'] } },
      { resolve: { alias }, test: { name: 'db', include: ['tests/db/**/*.test.ts'], testTimeout: 20_000, hookTimeout: 30_000 } },
    ],
  },
})
