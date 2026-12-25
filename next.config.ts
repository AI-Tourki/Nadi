import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'

const nextConfig: NextConfig = {
  // Cache Components stays off: nearly every page depends on who is reading, and plain dynamic
  // rendering leaves no shared cache a private page could end up in.
  poweredByHeader: false,
  experimental: {
    // Above the 2 MB avatar limit, so an oversized photo gets our message and not a framework error.
    serverActions: { bodySizeLimit: '4mb' },
  },
  turbopack: {
    rules: {
      '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' },
    },
  },
}

export default createNextIntlPlugin()(nextConfig)
