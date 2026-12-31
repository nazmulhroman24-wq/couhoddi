'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { FileSearch, Loader2 } from 'lucide-react'
import type { Property } from '@/lib/data'
import { getApprovedListingById } from '@/lib/firestore'
import { listingToProperty } from '@/lib/listing-mapper'
import { useLanguage } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { PropertyDetailsView } from '@/components/details/property-details-view'

export function ListingDetailsClient({
  listingId,
  initialProperty,
}: {
  listingId: string
  initialProperty: Property | null
}) {
  const router = useRouter()
  const { t } = useLanguage()
  const [property, setProperty] = useState<Property | null>(initialProperty)
  const [loading, setLoading] = useState(!initialProperty)

  useEffect(() => {
    if (initialProperty) return
    let cancelled = false
    async function load() {
      setLoading(true)
      try {
        const doc = await getApprovedListingById(listingId)
        if (!cancelled) {
          setProperty(doc ? listingToProperty(doc) : null)
        }
      } catch (err) {
        console.error('Failed to load listing:', err)
        if (!cancelled) setProperty(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [initialProperty, listingId])

  if (loading) {
    return (
      <div className="mx-auto flex max-w-md items-center justify-center gap-2 px-4 py-28 text-muted-foreground">
        <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
        <span role="status">{t.listings.loading}</span>
      </div>
    )
  }

  if (!property) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-24 text-center">
        <FileSearch className="size-10 text-muted-foreground" aria-hidden="true" />
        <h1 className="text-xl font-bold">{t.notFound.title}</h1>
        <p className="text-sm text-muted-foreground">{t.details.notFound}</p>
        <Button variant="outline" onClick={() => router.push('/')}>
          {t.auth.backToListings}
        </Button>
      </div>
    )
  }

  return <PropertyDetailsView property={property} onBack={() => router.push('/')} />
}
