import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getApprovedListingByIdServer } from '@/lib/listings-server'
import { siteUrl } from '@/lib/site'
import { formatBDTLoc, formatSizeLoc, getDistrictLabel, getUpazilaLabel } from '@/lib/locale'
import { ListingDetailsClient } from '@/components/pages/listing-details-client'

export const dynamic = 'force-dynamic'

type PageProps = {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params
  const decodedId = decodeURIComponent(id)
  const result = await getApprovedListingByIdServer(decodedId)

  if (result.status !== 'found') {
    return {
      title: 'জমির বিবরণ',
      robots: result.status === 'not_found' ? { index: false, follow: false } : undefined,
    }
  }

  const p = result.property
  const location = `${getUpazilaLabel(p.upazila, 'bn')}, ${getDistrictLabel(p.district, 'bn')}`
  const summary = `${formatBDTLoc(p.price, 'bn')} · ${formatSizeLoc(p.sizeShatak, 'bn')} · ${location} (মৌজা ${p.mouza})`
  const description = p.description?.trim()
    ? `${summary} — ${p.description.trim().slice(0, 140)}`
    : `${summary}। খতিয়ান, দাগ ও দলিলসহ যাচাইকৃত জমির বিস্তারিত তথ্য দেখুন চৌহদ্দিতে।`
  const ogImage = p.images[0]

  return {
    title: `${p.title} — ${location}`,
    description,
    alternates: {
      canonical: `/listings/${encodeURIComponent(p.id)}`,
    },
    openGraph: {
      type: 'article',
      url: siteUrl(`/listings/${encodeURIComponent(p.id)}`),
      title: `${p.title} | চৌহদ্দি`,
      description,
      images: ogImage ? [{ url: ogImage, alt: p.title }] : undefined,
    },
    twitter: {
      card: ogImage ? 'summary_large_image' : 'summary',
      title: `${p.title} | চৌহদ্দি`,
      description,
      images: ogImage ? [ogImage] : undefined,
    },
  }
}

export default async function ListingDetailsPage({ params }: PageProps) {
  const { id } = await params
  const decodedId = decodeURIComponent(id)
  const result = await getApprovedListingByIdServer(decodedId)

  if (result.status === 'not_found') {
    notFound()
  }

  return (
    <ListingDetailsClient
      listingId={decodedId}
      initialProperty={result.status === 'found' ? result.property : null}
    />
  )
}
