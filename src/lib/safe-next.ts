/**
 * The only paths a `next` parameter may send someone to: pages of this site.
 * Everything else, including "//evil.com" and "/\evil.com", becomes the fallback.
 */
export function safeNext(value: unknown, fallback: string): string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.length > 500) return fallback
  try {
    // Browsers strip tabs and newlines and read "\" as "/", so judge what the URL parser makes of it.
    const url = new URL(value, 'http://nadi.invalid')
    if (url.origin !== 'http://nadi.invalid' || url.pathname.startsWith('//')) return fallback
    return url.pathname + url.search + url.hash
  } catch {
    return fallback
  }
}
