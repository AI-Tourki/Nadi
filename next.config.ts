import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'

const nextConfig: NextConfig = {
  // Cache Components stays off: nearly every page depends on who is reading, and plain dynamic
  // rendering leaves no shared cache a private page could end up in.
  poweredByHeader: false,
  headers: async () => [{
    source: '/:path*',
    headers: [
      // Nobody may show NADI inside their own page and trick a reader into pressing its buttons.
      { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      // Not in search results yet: the covers are publishers' and the legal pages are drafts. Remove when the owner says so.
      { key: 'X-Robots-Tag', value: 'noindex' },
    ],
  }],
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
