'use client'

import { useMemo, useState } from 'react'
import type { Property } from '@/lib/data'
import {
  DISTRICT_LABELS_BN,
  UPAZILA_LABELS_BN,
  useLanguage,
} from '@/lib/i18n'
import { SearchFilters, type Filters } from '@/components/listings/search-filters'
import { PropertyCard } from '@/components/listings/property-card'
import { Button } from '@/components/ui/button'

const EMPTY: Filters = { query: '', district: '', upazila: '', price: '', size: '' }

function inRange(value: number, range: string) {
  if (!range) return true
  const [min, max] = range.split('-').map(Number)
  return value >= min && value <= max
}

export function ListingsView({
  listings,
  loading,
  error,
  onRetry,
  onView,
  onPostListing,
}: {
  listings: Property[]
  loading: boolean
  error: boolean
  onRetry: () => void
  onView: (id: string) => void
  onPostListing: () => void
}) {
  const { t } = useLanguage()
  const [filters, setFilters] = useState<Filters>(EMPTY)

  const results = useMemo(() => {
    const q = filters.query.trim().toLowerCase()
    return listings.filter((p) => {
      if (filters.district && p.district !== filters.district) return false
      if (filters.upazila && p.upazila !== filters.upazila) return false
      if (!inRange(p.price, filters.price)) return false
      if (!inRange(p.sizeShatak, filters.size)) return false
      if (q) {
        const haystacks = [
          p.title,
          p.mouza,
          p.upazila,
          p.district,
          UPAZILA_LABELS_BN[p.upazila] ?? '',
          DISTRICT_LABELS_BN[p.district] ?? '',
        ]
        if (!haystacks.some((v) => v.toLowerCase().includes(q))) return false
      }
      return true
    })
  }, [filters, listings])

  return (
    <>
      <section className="border-b bg-card">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-10 md:px-6 md:py-16">
          <div className="flex max-w-2xl flex-col gap-3">
            <p className="text-sm font-medium text-primary">{t.listings.eyebrow}</p>
            <h1 className="text-balance text-3xl font-semibold tracking-tight md:text-5xl">
              {t.listings.heading}
            </h1>
            <p className="text-pretty leading-relaxed text-muted-foreground md:text-lg">
              {t.listings.subheading}
            </p>
          </div>
          <SearchFilters value={filters} onChange={setFilters} />
        </div>
      </section>

      <section className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-10 md:px-6" aria-labelledby="results-heading">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 id="results-heading" className="text-xl font-semibold tracking-tight">
              {t.listings.resultsHeading}
            </h2>
            {!loading && !error && (
              <p className="text-sm text-muted-foreground" aria-live="polite">
                {t.listings.resultsCount(results.length)}
              </p>
            )}
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed bg-card px-6 py-16 text-center">
            <p className="text-muted-foreground" role="status">
              {t.listings.loading}
            </p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed bg-card px-6 py-16 text-center">
            <p className="font-medium text-destructive">{t.listings.loadError}</p>
            <Button variant="outline" onClick={onRetry}>
              {t.listings.retry}
            </Button>
          </div>
        ) : listings.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed bg-card px-6 py-16 text-center">
            <p className="font-medium">{t.listings.emptyAllTitle}</p>
            <p className="max-w-md text-sm text-muted-foreground">{t.listings.emptyAllDesc}</p>
            <Button onClick={onPostListing}>{t.listings.postFirst}</Button>
          </div>
        ) : results.length > 0 ? (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((p) => (
              <li key={p.id}>
                <PropertyCard property={p} onView={() => onView(p.id)} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed bg-card px-6 py-16 text-center">
            <p className="font-medium">{t.listings.emptyTitle}</p>
            <Button variant="outline" onClick={() => setFilters(EMPTY)}>
              {t.listings.clearFilters}
            </Button>
          </div>
        )}
      </section>
    </>
  )
}
