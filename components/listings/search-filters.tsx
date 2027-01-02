'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DIVISIONS, DISTRICTS } from '@/lib/data'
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

/**
 * Search + cascading location filters (Division → District → Upazila → Mouza).
 * Browsing and filtering work without sign-in; results are fetched server-side
 * and the filter state lives in the URL.
 */
export function SearchFilters({
  value,
  onChange,
  mouzaOptions,
}: {
  value: Filters
  onChange: (f: Filters) => void
  mouzaOptions: string[]
}) {
  const { lang, t } = useLanguage()
  const [queryDraft, setQueryDraft] = useState(value.query)

  // Latest props for the debounce timer without resetting it on every render.
  const onChangeRef = useRef(onChange)
  const valueRef = useRef(value)
  useEffect(() => {
    onChangeRef.current = onChange
    valueRef.current = value
  })

  // Keep the input in sync when the URL changes externally (clear filters, back/forward).
  useEffect(() => {
    setQueryDraft(value.query)
  }, [value.query])

  // Debounced keyword search: commit to the URL once the user pauses typing.
  useEffect(() => {
    const draft = queryDraft.trim()
    if (draft === value.query.trim()) return
    const timer = window.setTimeout(() => {
      onChangeRef.current({ ...valueRef.current, query: draft })
    }, 450)
    return () => window.clearTimeout(timer)
  }, [queryDraft, value.query])

  // Include the pending keyword draft so a dropdown change never drops typed text.
  const set = (patch: Partial<Filters>) =>
    onChange({ ...value, query: queryDraft.trim(), ...patch })

  const districtOptions = useMemo(() => {
    const districts = value.division ? (DIVISIONS[value.division] ?? []) : Object.keys(DISTRICTS)
    return districts.map((d) => ({ label: getDistrictLabel(d, lang), value: d }))
  }, [value.division, lang])

  const upazilas = value.district ? (DISTRICTS[value.district] ?? []) : []

  const mouzaPlaceholder = !value.upazila
    ? t.filters.selectUpazilaFirst
    : mouzaOptions.length === 0
      ? t.filters.noMouza
      : t.filters.allMouzas

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        const q = queryDraft.trim()
        if (q !== value.query.trim()) onChange({ ...value, query: q })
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
            value={queryDraft}
            onChange={(e) => setQueryDraft(e.target.value)}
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
          onChange={(v) => set({ division: v, district: '', upazila: '', mouza: '' })}
        />
        <FilterSelect
          id="district"
          label={t.filters.district}
          placeholder={t.filters.allDistricts}
          value={value.district}
          options={districtOptions}
          onChange={(v) => set({ district: v, upazila: '', mouza: '' })}
        />
        <FilterSelect
          id="upazila"
          label={t.filters.upazila}
          placeholder={value.district ? t.filters.allUpazilas : t.filters.selectDistrictFirst}
          value={value.upazila}
          options={upazilas.map((u) => ({ label: getUpazilaLabel(u, lang), value: u }))}
          disabled={!value.district}
          onChange={(v) => set({ upazila: v, mouza: '' })}
        />
        <FilterSelect
          id="mouza"
          label={t.filters.mouza}
          placeholder={mouzaPlaceholder}
          value={value.mouza}
          options={mouzaOptions.map((m) => ({ label: m, value: m }))}
          disabled={!value.upazila || mouzaOptions.length === 0}
          onChange={(v) => set({ mouza: v })}
        />
        <Button
          type="submit"
          size="lg"
          className="col-span-1 h-12 rounded-xl px-8 text-base font-semibold shadow-sm shadow-primary/25 sm:col-span-2 lg:col-span-1"
        >
          {t.filters.searchBtn}
        </Button>
      </div>
    </form>
  )
}
