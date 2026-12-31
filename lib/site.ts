export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://couhoddi.vercel.app').replace(
  /\/+$/,
  '',
)

export function siteUrl(path = ''): string {
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `${SITE_URL}${normalized === '/' ? '' : normalized}`
}
