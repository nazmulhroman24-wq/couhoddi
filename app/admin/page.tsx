import type { Metadata } from 'next'
import { AdminPageClient } from '@/components/pages/admin-page-client'

export const metadata: Metadata = {
  title: 'অ্যাডমিন ড্যাশবোর্ড',
  description: 'লিস্টিং যাচাই ও অনুমোদন প্যানেল।',
  robots: {
    index: false,
    follow: false,
  },
}

export default function AdminPage() {
  return <AdminPageClient />
}
