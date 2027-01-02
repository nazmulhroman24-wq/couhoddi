import type { Metadata } from 'next'
import {
  LISTINGS_PAGE_SIZE,
  normalizeListingSearch,
  searchApprovedListingsServer,
} from '@/lib/listings-server'
import { HomePageClient } from '@/components/pages/home-page-client'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'চৌহদ্দি — যাচাইকৃত জমির লিস্টিং, বাংলাদেশ',
  description:
    'বিভাগ, জেলা, উপজেলা ও মৌজা অনুযায়ী যাচাইকৃত জমি খুঁজুন। খতিয়ান, দাগ, দলিল ও ওয়ারিশান সনদসহ মালিকের সাথে সরাসরি যোগাযোগ করুন।',
  alternates: {
    canonical: '/',
  },
}

type RawSearchParams = Record<string, string | string[] | undefined>

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '')
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>
}) {
  const sp = await searchParams

  // URL is the single source of truth for filters / sort / page (shareable links).
  const normalized = normalizeListingSearch({
    division: first(sp.division),
    district: first(sp.district),
    upazila: first(sp.upazila),
    mouza: first(sp.mouza),
    query: first(sp.q),
    sort: first(sp.sort),
    page: Number(first(sp.page)),
    pageSize: LISTINGS_PAGE_SIZE,
  })

  const result = await searchApprovedListingsServer(normalized)

  return (
    <HomePageClient
      listings={result.listings}
      filters={{
        query: normalized.query,
        division: normalized.division,
        district: normalized.district,
        upazila: normalized.upazila,
        mouza: normalized.mouza,
      }}
      sort={normalized.sort}
      page={result.page}
      pageCount={result.pageCount}
      total={result.total}
      mouzaOptions={result.mouzaOptions}
    />
  )
}
