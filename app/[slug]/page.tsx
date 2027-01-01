import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { INFO_PAGES, INFO_SLUGS, isInfoSlug } from '@/lib/info-content'
import { siteUrl } from '@/lib/site'
import { InfoPageView } from '@/components/pages/info-page-view'

/** Only the known info/legal pages are generated; any other single-segment URL is a 404. */
export const dynamicParams = false

type PageProps = {
  params: Promise<{ slug: string }>
}

export function generateStaticParams() {
  return INFO_SLUGS.map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  if (!isInfoSlug(slug)) {
    return {}
  }
  const page = INFO_PAGES[slug].bn
  const url = siteUrl(`/${slug}`)
  return {
    title: page.title,
    description: page.intro,
    alternates: {
      canonical: `/${slug}`,
    },
    openGraph: {
      type: 'website',
      url,
      title: `${page.title} | চৌহদ্দি`,
      description: page.intro,
    },
    twitter: {
      card: 'summary',
      title: `${page.title} | চৌহদ্দি`,
      description: page.intro,
    },
  }
}

export default async function InfoPage({ params }: PageProps) {
  const { slug } = await params
  if (!isInfoSlug(slug)) {
    notFound()
  }
  return <InfoPageView slug={slug} />
}
