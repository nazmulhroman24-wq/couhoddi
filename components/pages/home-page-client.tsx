'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import type { ListingSort, Property } from '@/lib/data'
import { useAuth } from '@/lib/use-auth'
import { useLanguage } from '@/lib/i18n'
import { ListingsView } from '@/components/listings/listings-view'
import type { Filters } from '@/components/listings/search-filters'

const EMPTY_FILTERS: Filters = { query: '', division: '', district: '', upazila: '', mouza: '' }

export function HomePageClient({
  listings,
  filters,
  sort,
  page,
  pageCount,
  total,
  mouzaOptions,
}: {
  listings: Property[]
  filters: Filters
  sort: ListingSort
  page: number
  pageCount: number
  total: number
  mouzaOptions: string[]
}) {
  const router = useRouter()
  const { isAuthenticated, openAuthModal } = useAuth()
  const { t } = useLanguage()
  const [isPending, startTransition] = useTransition()

  /** Pushes the canonical filter state to the URL; the server re-renders the results. */
  function navigate(next: { filters?: Filters; sort?: ListingSort; page?: number }) {
    const f = next.filters ?? filters
    const s = next.sort ?? sort
    const p = next.page ?? 1

    const params = new URLSearchParams()
    if (f.query.trim()) params.set('q', f.query.trim())
    if (f.division) params.set('division', f.division)
    if (f.district) params.set('district', f.district)
    if (f.upazila) params.set('upazila', f.upazila)
    if (f.mouza) params.set('mouza', f.mouza)
    if (s !== 'newest') params.set('sort', s)
    if (p > 1) params.set('page', String(p))

    const qs = params.toString()
    startTransition(() => {
      router.push(qs ? `/?${qs}` : '/', { scroll: false })
    })
  }

  function handleViewListing(id: string) {
    const go = () => {
      router.push(`/listings/${encodeURIComponent(id)}`)
    }
    if (!isAuthenticated) {
      openAuthModal({
        reason: t.auth.reasonViewListing,
        onSuccess: go,
      })
      return
    }
    go()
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
      loading={isPending}
      error={false}
      onRetry={() => startTransition(() => router.refresh())}
      onView={handleViewListing}
      onPostListing={handlePostListing}
      filters={filters}
      sort={sort}
      page={page}
      pageCount={pageCount}
      total={total}
      mouzaOptions={mouzaOptions}
      onFiltersChange={(next) => navigate({ filters: next, page: 1 })}
      onSortChange={(next) => navigate({ sort: next, page: 1 })}
      onPageChange={(next) => {
        navigate({ page: next })
        document.getElementById('results-heading')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }}
      onClearFilters={() => navigate({ filters: EMPTY_FILTERS, sort: 'newest', page: 1 })}
    />
  )
}
