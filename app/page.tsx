import type { Metadata } from 'next'
import { getApprovedListingsServer } from '@/lib/listings-server'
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

export default async function HomePage() {
  const initialListings = await getApprovedListingsServer()
  return <HomePageClient initialListings={initialListings} />
}
