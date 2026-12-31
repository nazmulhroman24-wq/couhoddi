'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Loader2, ShieldCheck } from 'lucide-react'
import { useAuth } from '@/lib/use-auth'
import { useLanguage } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { AdminView } from '@/components/admin/admin-view'

export function AdminPageClient() {
  const router = useRouter()
  const { user, authReady } = useAuth()
  const { t } = useLanguage()

  if (!authReady) {
    return (
      <div className="mx-auto flex max-w-md items-center justify-center gap-2 px-4 py-28 text-muted-foreground">
        <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
        <span role="status">{t.auth.checkingAccess}</span>
      </div>
    )
  }

  if (user?.role !== 'admin') {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-24 text-center">
        <ShieldCheck className="size-10 text-muted-foreground" aria-hidden="true" />
        <h1 className="text-xl font-bold">{t.auth.adminOnlyTitle}</h1>
        <p className="text-sm text-muted-foreground">{t.auth.adminOnlyDesc}</p>
        <Button variant="outline" render={<Link href="/" />} nativeButton={false}>
          {t.auth.backToListings}
        </Button>
      </div>
    )
  }

  return <AdminView onPostListing={() => router.push('/sell')} />
}
