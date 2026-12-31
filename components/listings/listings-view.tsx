'use client'

import { useMemo, useState } from 'react'
import { LayoutGrid, List, Search, FileLock2, PhoneCall, X } from 'lucide-react'
import { getDivisionForDistrict } from '@/lib/data'
import type { Property } from '@/lib/data'
import {
  DISTRICT_LABELS_BN,
  DIVISION_LABELS_BN,
  UPAZILA_LABELS_BN,
  toBanglaDigits,
  useLanguage,
} from '@/lib/i18n'
import { SearchFilters, type Filters } from '@/components/listings/search-filters'
import { PropertyCard } from '@/components/listings/property-card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'

const EMPTY: Filters = { query: '', division: '', district: '', upazila: '', mouza: '' }

type SortKey = 'newest' | 'price-asc' | 'price-desc' | 'size-desc'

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
  const { lang, t } = useLanguage()
  const [filters, setFilters] = useState<Filters>(EMPTY)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [sortBy, setSortBy] = useState<SortKey>('newest')

  const hasActiveFilters = Boolean(
    filters.query.trim() ||
      filters.division ||
      filters.district ||
      filters.upazila ||
      filters.mouza,
  )

  const results = useMemo(() => {
    const q = filters.query.trim().toLowerCase()
    const filtered = listings.filter((p) => {
      if (filters.division && getDivisionForDistrict(p.district) !== filters.division) return false
      if (filters.district && p.district !== filters.district) return false
      if (filters.upazila && p.upazila !== filters.upazila) return false
      if (filters.mouza && p.mouza.trim() !== filters.mouza) return false
      if (q) {
        const division = getDivisionForDistrict(p.district)
        const haystacks = [
          p.title,
          p.mouza,
          p.upazila,
          p.district,
          UPAZILA_LABELS_BN[p.upazila] ?? '',
          DISTRICT_LABELS_BN[p.district] ?? '',
          DIVISION_LABELS_BN[division] ?? '',
        ]
        if (!haystacks.some((v) => v.toLowerCase().includes(q))) return false
      }
      return true
    })

    if (sortBy === 'price-asc') return [...filtered].sort((a, b) => a.price - b.price)
    if (sortBy === 'price-desc') return [...filtered].sort((a, b) => b.price - a.price)
    if (sortBy === 'size-desc') return [...filtered].sort((a, b) => b.sizeShatak - a.sizeShatak)
    return filtered
  }, [filters, listings, sortBy])

  const sortItems: { label: string; value: SortKey }[] = [
    { label: t.listings.sortNewest, value: 'newest' },
    { label: t.listings.sortPriceAsc, value: 'price-asc' },
    { label: t.listings.sortPriceDesc, value: 'price-desc' },
    { label: t.listings.sortSizeDesc, value: 'size-desc' },
  ]

  const stepIcons = [Search, FileLock2, PhoneCall]

  return (
    <>
      <section className="relative overflow-hidden border-b border-border/60 bg-[radial-gradient(ellipse_75%_65%_at_12%_12%,rgba(16,185,129,0.14),transparent_65%),radial-gradient(ellipse_60%_55%_at_92%_85%,rgba(245,158,11,0.12),transparent_65%),linear-gradient(180deg,#f6fbf9_0%,#ffffff_100%)]">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-12 md:px-6 md:py-16 lg:py-20">
          <div className="flex max-w-3xl flex-col gap-4">
            <p className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/20 bg-card/90 px-4 py-1.5 text-sm font-medium text-primary shadow-xs backdrop-blur-xs">
              <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
              {t.listings.eyebrow}
            </p>
            <h1 className="text-balance text-[32px] font-bold leading-[1.18] tracking-tight text-foreground sm:text-4xl md:text-5xl lg:text-[56px]">
              {t.listings.headingStart}{' '}
              <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-amber-500 bg-clip-text text-transparent">
                {t.listings.headingHighlight}
              </span>
              {t.listings.headingEnd ? ` ${t.listings.headingEnd}` : null}
            </h1>
            <p className="max-w-2xl text-pretty text-lg leading-relaxed text-muted-foreground md:text-xl">
              {t.listings.subheading}
            </p>
          </div>
          <SearchFilters value={filters} onChange={setFilters} listings={listings} />
        </div>
      </section>

      <section
        className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-10 md:px-6 md:py-12"
        aria-labelledby="results-heading"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <h2 id="results-heading" className="text-2xl font-bold tracking-tight md:text-[28px]">
              {t.listings.resultsPrefix}{' '}
              <span className="text-primary">{t.listings.resultsHighlight}</span>
            </h2>
            {!loading && !error && (
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-base text-muted-foreground" aria-live="polite">
                  {t.listings.resultsCount(results.length)}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => setFilters(EMPTY)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-sm font-medium text-primary transition-colors hover:bg-secondary/80"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                    {t.listings.clearFilters}
                  </button>
                )}
              </div>
            )}
          </div>

          {!loading && !error && listings.length > 0 && (
            <div className="flex flex-wrap items-center gap-2.5">
              <Select
                items={sortItems}
                value={sortBy}
                onValueChange={(v) => setSortBy((v as SortKey) ?? 'newest')}
              >
                <SelectTrigger
                  aria-label={t.listings.sortLabel}
                  className="h-10 min-w-44 rounded-xl bg-card px-3.5 text-sm font-medium"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {sortItems.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value} className="py-1.5 text-sm">
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div
                role="group"
                aria-label="Layout"
                className="flex items-center rounded-xl border bg-card p-1 shadow-xs"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-pressed={viewMode === 'grid'}
                  className={cn(
                    'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                    viewMode === 'grid'
                      ? 'bg-muted text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <LayoutGrid className="size-4" aria-hidden="true" />
                  {t.listings.viewGrid}
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-pressed={viewMode === 'list'}
                  className={cn(
                    'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                    viewMode === 'list'
                      ? 'bg-muted text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <List className="size-4" aria-hidden="true" />
                  {t.listings.viewList}
                </button>
              </div>
            </div>
          )}
        </div>

        {loading ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
            <p className="text-base text-muted-foreground" role="status">
              {t.listings.loading}
            </p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
            <p className="text-base font-medium text-destructive">{t.listings.loadError}</p>
            <Button variant="outline" onClick={onRetry}>
              {t.listings.retry}
            </Button>
          </div>
        ) : listings.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
            <p className="text-lg font-semibold">{t.listings.emptyAllTitle}</p>
            <p className="max-w-md text-base text-muted-foreground">{t.listings.emptyAllDesc}</p>
            <Button onClick={onPostListing}>{t.listings.postFirst}</Button>
          </div>
        ) : results.length > 0 ? (
          <ul
            className={cn(
              viewMode === 'grid'
                ? 'grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
                : 'flex flex-col gap-4',
            )}
          >
            {results.map((p) => (
              <li key={p.id}>
                <PropertyCard property={p} layout={viewMode} onView={() => onView(p.id)} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
            <p className="text-lg font-semibold">{t.listings.emptyTitle}</p>
            <Button variant="outline" onClick={() => setFilters(EMPTY)}>
              {t.listings.clearFilters}
            </Button>
          </div>
        )}
      </section>

      <section className="border-t border-border/60 bg-muted/35">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-12 md:px-6 md:py-16">
          <div className="flex flex-col gap-2 text-center">
            <p className="text-sm font-semibold tracking-wide text-primary">{t.howItWorks.eyebrow}</p>
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl">{t.howItWorks.title}</h2>
          </div>
          <ol className="grid gap-5 md:grid-cols-3">
            {t.howItWorks.steps.map((step, idx) => {
              const Icon = stepIcons[idx] ?? Search
              const stepNum = lang === 'bn' ? toBanglaDigits(`0${idx + 1}`) : `0${idx + 1}`
              return (
                <li
                  key={step.title}
                  className="flex flex-col gap-3.5 rounded-2xl border border-border/80 bg-card p-6 shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex size-11 items-center justify-center rounded-xl bg-secondary text-primary">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-2xl font-bold text-muted-foreground/30">
                      {stepNum}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold leading-snug text-foreground">{step.title}</h3>
                  <p className="text-[15px] leading-relaxed text-muted-foreground md:text-base">
                    {step.desc}
                  </p>
                </li>
              )
            })}
          </ol>
        </div>
      </section>
    </>
  )
}
