'use client'

import { useMemo } from 'react'
import { Lock, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DIVISIONS, DISTRICTS, getDivisionForDistrict } from '@/lib/data'
import type { Property } from '@/lib/data'
import { useAuth } from '@/lib/use-auth'
import {
  getDistrictLabel,
  getDivisionLabel,
  getUpazilaLabel,
  useLanguage,
} from '@/lib/i18n'

export type Filters = {
  query: string
  division: string
  district: string
  upazila: string
  mouza: string
}

type Option = { label: string; value: string }

function FilterSelect({
  id,
  label,
  placeholder,
  value,
  options,
  disabled,
  onChange,
}: {
  id: string
  label: string
  placeholder: string
  value: string
  options: Option[]
  disabled?: boolean
  onChange: (v: string) => void
}) {
  const items = [{ label: placeholder, value: '' }, ...options]
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} className="text-sm font-semibold text-foreground/80">
        {label}
      </Label>
      <Select
        items={items}
        value={value}
        onValueChange={(v) => onChange((v as string) ?? '')}
        disabled={disabled}
      >
        <SelectTrigger
          id={id}
          className="h-12 w-full rounded-xl border-border/80 bg-card px-3.5 text-[15px] font-medium shadow-xs"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((o) => (
            <SelectItem key={o.value || 'any'} value={o.value} className="py-1.5 text-[15px]">
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

export function SearchFilters({
  value,
  onChange,
  listings,
}: {
  value: Filters
  onChange: (f: Filters) => void
  listings: Property[]
}) {
  const { isAuthenticated, openAuthModal } = useAuth()
  const { lang, t } = useLanguage()
  const set = (patch: Partial<Filters>) => onChange({ ...value, ...patch })

  const districtOptions = useMemo(() => {
    const districts = value.division
      ? (DIVISIONS[value.division] ?? [])
      : Object.keys(DISTRICTS)
    return districts.map((d) => ({ label: getDistrictLabel(d, lang), value: d }))
  }, [value.division, lang])

  const upazilas = value.district ? (DISTRICTS[value.district] ?? []) : []

  // Mouzas are derived from real listings, cascading from the selected location.
  const mouzas = useMemo(() => {
    if (!value.upazila) return []
    const names = new Set<string>()
    for (const p of listings) {
      if (value.division && getDivisionForDistrict(p.district) !== value.division) continue
      if (value.district && p.district !== value.district) continue
      if (p.upazila !== value.upazila) continue
      if (p.mouza?.trim()) names.add(p.mouza.trim())
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b, 'bn'))
  }, [listings, value.division, value.district, value.upazila])

  const mouzaPlaceholder = !value.upazila
    ? t.filters.selectUpazilaFirst
    : mouzas.length === 0
      ? t.filters.noMouza
      : t.filters.allMouzas

  function requireAuthForFilter(action?: () => void) {
    if (!isAuthenticated) {
      openAuthModal({
        reason: t.auth.reasonFilterListings,
        onSuccess: action,
      })
      return false
    }
    return true
  }

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        requireAuthForFilter()
      }}
      onClickCapture={(e) => {
        if (!isAuthenticated) {
          e.preventDefault()
          e.stopPropagation()
          openAuthModal({ reason: t.auth.reasonFilterListings })
        }
      }}
      className="flex flex-col gap-4 rounded-3xl border border-border/70 bg-card/95 p-5 shadow-[0_18px_50px_-20px_rgba(6,78,59,0.18)] backdrop-blur-sm md:p-6"
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="q" className="text-sm font-semibold text-foreground/80">
          {t.filters.searchLabel}
        </Label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-primary/70"
            aria-hidden="true"
          />
          <Input
            id="q"
            readOnly={!isAuthenticated}
            value={value.query}
            onChange={(e) => {
              if (requireAuthForFilter()) set({ query: e.target.value })
            }}
            placeholder={t.filters.searchPlaceholder}
            className="h-12 rounded-xl border-border/80 bg-muted/50 pl-11 text-base focus-visible:bg-card"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 items-end gap-3.5 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
        <FilterSelect
          id="division"
          label={t.filters.division}
          placeholder={t.filters.allDivisions}
          value={value.division}
          options={Object.keys(DIVISIONS).map((d) => ({ label: getDivisionLabel(d, lang), value: d }))}
          onChange={(v) => {
            if (requireAuthForFilter()) set({ division: v, district: '', upazila: '', mouza: '' })
          }}
        />
        <FilterSelect
          id="district"
          label={t.filters.district}
          placeholder={t.filters.allDistricts}
          value={value.district}
          options={districtOptions}
          onChange={(v) => {
            if (requireAuthForFilter()) set({ district: v, upazila: '', mouza: '' })
          }}
        />
        <FilterSelect
          id="upazila"
          label={t.filters.upazila}
          placeholder={value.district ? t.filters.allUpazilas : t.filters.selectDistrictFirst}
          value={value.upazila}
          options={upazilas.map((u) => ({ label: getUpazilaLabel(u, lang), value: u }))}
          disabled={!value.district}
          onChange={(v) => {
            if (requireAuthForFilter()) set({ upazila: v, mouza: '' })
          }}
        />
        <FilterSelect
          id="mouza"
          label={t.filters.mouza}
          placeholder={mouzaPlaceholder}
          value={value.mouza}
          options={mouzas.map((m) => ({ label: m, value: m }))}
          disabled={!value.upazila || mouzas.length === 0}
          onChange={(v) => {
            if (requireAuthForFilter()) set({ mouza: v })
          }}
        />
        <Button
          type="submit"
          size="lg"
          className="col-span-1 h-12 rounded-xl px-8 text-base font-semibold shadow-sm shadow-primary/25 sm:col-span-2 lg:col-span-1"
        >
          {!isAuthenticated && <Lock className="size-4" aria-hidden="true" />}
          {t.filters.searchBtn}
        </Button>
      </div>

      {!isAuthenticated && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Lock className="size-4 shrink-0 text-amber-500" aria-hidden="true" />
          <span>{t.auth.reasonFilterListings}</span>
        </p>
      )}
    </form>
  )
}
