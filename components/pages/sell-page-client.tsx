'use client'

import Link from 'next/link'
import { Loader2, Lock } from 'lucide-react'
import { useAuth } from '@/lib/use-auth'
import { useLanguage } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { AddListingView } from '@/components/seller/add-listing-view'

export function SellPageClient() {
  const { isAuthenticated, authReady, openAuthModal } = useAuth()
  const { t } = useLanguage()

  if (!authReady) {
    return (
      <div className="mx-auto flex max-w-md items-center justify-center gap-2 px-4 py-28 text-muted-foreground">
        <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
        <span role="status">{t.auth.checkingAccess}</span>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-secondary text-primary">
          <Lock className="size-6" aria-hidden="true" />
        </span>
        <h1 className="text-2xl font-bold tracking-tight">{t.auth.signInToSellTitle}</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">{t.auth.signInToSellDesc}</p>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <Button onClick={() => openAuthModal({ reason: t.auth.reasonPostListing })}>
            {t.header.signIn}
          </Button>
          <Button variant="outline" render={<Link href="/" />} nativeButton={false}>
            {t.auth.backToListings}
          </Button>
        </div>
      </div>
    )
  }

  return <AddListingView />
}
