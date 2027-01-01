import type { MetadataRoute } from 'next'
import { getApprovedListingsServer } from '@/lib/listings-server'
import { INFO_SLUGS } from '@/lib/info-content'
import { siteUrl } from '@/lib/site'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const listings = await getApprovedListingsServer()

  const listingEntries: MetadataRoute.Sitemap = listings.map((property) => ({
    url: siteUrl(`/listings/${encodeURIComponent(property.id)}`),
    lastModified: property.createdAt ? new Date(property.createdAt) : new Date(),
    changeFrequency: 'weekly',
    priority: 0.8,
  }))

  const infoEntries: MetadataRoute.Sitemap = INFO_SLUGS.map((slug) => ({
    url: siteUrl(`/${slug}`),
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.4,
  }))

  return [
    {
      url: siteUrl('/'),
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    ...listingEntries,
    ...infoEntries,
  ]
}
