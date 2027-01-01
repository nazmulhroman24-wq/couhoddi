export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://couhoddi.vercel.app').replace(
  /\/+$/,
  '',
)

/** Optional public support email shown on the Contact page. */
export const SUPPORT_EMAIL = (process.env.NEXT_PUBLIC_SUPPORT_EMAIL || '').trim()

export function siteUrl(path = ''): string {
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `${SITE_URL}${normalized === '/' ? '' : normalized}`
}
