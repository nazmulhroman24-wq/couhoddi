'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Property } from '@/lib/data'
import { getApprovedListings } from '@/lib/firestore'
import { listingToProperty } from '@/lib/listing-mapper'
import { useAuth } from '@/lib/use-auth'
import { useLanguage } from '@/lib/i18n'
import { ListingsView } from '@/components/listings/listings-view'

export function HomePageClient({ initialListings }: { initialListings?: Property[] }) {
  const router = useRouter()
  const { isAuthenticated, openAuthModal } = useAuth()
  const { t } = useLanguage()
  const hasInitial = Boolean(initialListings && initialListings.length > 0)
  const [listings, setListings] = useState<Property[]>(initialListings ?? [])
  const [loading, setLoading] = useState(!hasInitial)
  const [error, setError] = useState(false)

  const loadListings = useCallback(async (showSpinner: boolean) => {
    if (showSpinner) setLoading(true)
    setError(false)
    try {
      const docs = await getApprovedListings()
      setListings(docs.map(listingToProperty))
    } catch (err) {
      console.error('Failed to load approved listings:', err)
      if (showSpinner) setError(true)
    } finally {
      if (showSpinner) setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadListings(!hasInitial)
  }, [hasInitial, loadListings])

  function handleViewListing(id: string) {
    const navigate = () => {
      router.push(`/listings/${encodeURIComponent(id)}`)
    }
    if (!isAuthenticated) {
      openAuthModal({
        reason: t.auth.reasonViewListing,
        onSuccess: navigate,
      })
      return
    }
    navigate()
  }

  function handlePostListing() {
    if (!isAuthenticated) {
      openAuthModal({
        reason: t.auth.reasonPostListing,
        onSuccess: () => router.push('/sell'),
      })
      return
    }
    router.push('/sell')
  }

  return (
    <ListingsView
      listings={listings}
      loading={loading}
      error={error}
      onRetry={() => void loadListings(true)}
      onView={handleViewListing}
      onPostListing={handlePostListing}
    />
  )
}
