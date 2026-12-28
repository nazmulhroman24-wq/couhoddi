'use client'

import { Lock, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DISTRICTS, PRICE_RANGES, SIZE_RANGES } from '@/lib/data'
import { useAuth } from '@/lib/use-auth'
import {
  getDistrictLabel,
  getUpazilaLabel,
  PRICE_RANGE_LABELS_BN,
  SIZE_RANGE_LABELS_BN,
  useLanguage,
} from '@/lib/i18n'

export type Filters = {
  query: string
  district: string
  upazila: string
  price: string
  size: string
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
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-xs font-medium text-muted-foreground">
        {label}
      </Label>
      <Select
        items={items}
        value={value}
        onValueChange={(v) => onChange((v as string) ?? '')}
        disabled={disabled}
      >
        <SelectTrigger id={id} className="h-10 w-full rounded-lg bg-card">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((o) => (
            <SelectItem key={o.value || 'any'} value={o.value}>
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
}: {
  value: Filters
  onChange: (f: Filters) => void
}) {
  const { isAuthenticated, openAuthModal } = useAuth()
  const { lang, t } = useLanguage()
  const set = (patch: Partial<Filters>) => onChange({ ...value, ...patch })
  const upazilas = value.district ? DISTRICTS[value.district] : []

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
      className="flex flex-col gap-4 rounded-2xl border border-border/80 bg-card/95 p-5 shadow-[0_14px_45px_-16px_rgba(6,78,59,0.14)] backdrop-blur-sm md:p-6"
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="q" className="text-xs font-medium text-muted-foreground">
          {t.filters.searchLabel}
        </Label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-primary/70"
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
            className="h-11 rounded-lg border-border/80 bg-muted/50 pl-10 text-sm focus-visible:bg-card"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 items-end gap-3 lg:grid-cols-[1fr_1fr_1fr_1fr_auto]">
        <FilterSelect
          id="district"
          label={t.filters.district}
          placeholder={t.filters.allDistricts}
          value={value.district}
          options={Object.keys(DISTRICTS).map((d) => ({ label: getDistrictLabel(d, lang), value: d }))}
          onChange={(v) => {
            if (requireAuthForFilter()) set({ district: v, upazila: '' })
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
            if (requireAuthForFilter()) set({ upazila: v })
          }}
        />
        <FilterSelect
          id="price"
          label={t.filters.price}
          placeholder={t.filters.anyPrice}
          value={value.price}
          options={PRICE_RANGES.map((r) => ({
            label: lang === 'bn' ? (PRICE_RANGE_LABELS_BN[r.value] ?? r.label) : r.label,
            value: r.value,
          }))}
          onChange={(v) => {
            if (requireAuthForFilter()) set({ price: v })
          }}
        />
        <FilterSelect
          id="size"
          label={t.filters.size}
          placeholder={t.filters.anySize}
          value={value.size}
          options={SIZE_RANGES.map((r) => ({
            label: lang === 'bn' ? (SIZE_RANGE_LABELS_BN[r.value] ?? r.label) : r.label,
            value: r.value,
          }))}
          onChange={(v) => {
            if (requireAuthForFilter()) set({ size: v })
          }}
        />
        <Button
          type="submit"
          size="lg"
          className="col-span-2 h-10 rounded-lg px-7 font-semibold shadow-sm shadow-primary/25 lg:col-span-1"
        >
          {!isAuthenticated && <Lock className="size-3.5" aria-hidden="true" />}
          {t.filters.searchBtn}
        </Button>
      </div>

      {!isAuthenticated && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Lock className="size-3.5 shrink-0 text-amber-500" aria-hidden="true" />
          <span>{t.auth.reasonFilterListings}</span>
        </p>
      )}
    </form>
  )
}
