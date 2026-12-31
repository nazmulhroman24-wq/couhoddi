import type { Metadata } from 'next'
import { SellPageClient } from '@/components/pages/sell-page-client'

export const metadata: Metadata = {
  title: 'জমি বিক্রি করুন',
  description: 'আপনার বিক্রয়যোগ্য জমির তথ্য, ছবি ও প্রয়োজনীয় পিডিএফ নথি জমা দিন।',
  robots: {
    index: false,
    follow: false,
  },
}

export default function SellPage() {
  return <SellPageClient />
}
