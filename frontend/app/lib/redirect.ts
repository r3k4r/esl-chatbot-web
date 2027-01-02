/**
 * A `?redirect=` value that is safe to follow after signing in: a page of this site, nothing
 * else. "//evil.com" and "/\evil.com" look like paths, but browsers open them as other sites.
 */
export function safeRedirect(value: unknown): string | null {
  return typeof value === 'string' && /^\/(?!\/)[^\\\s]*$/.test(value) ? value : null
}
