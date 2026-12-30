'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Check,
  X,
  Loader2,
  Eye,
  FileText,
  MapPin,
  Search,
  Download,
  RefreshCw,
  Plus,
  ClipboardList,
  Hourglass,
  CheckSquare,
  XCircle,
  BarChart3,
  CreditCard,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DISTRICTS } from '@/lib/data'
import { getAllPayments, updateListingStatus } from '@/lib/firestore'
import { getAdminListings } from '@/app/actions/admin'
import { timestampToIso } from '@/lib/listing-mapper'
import { useAuth } from '@/lib/use-auth'
import type {
  AdminListingRow,
  ListingStatus,
  PaymentDoc,
  PaymentStatus,
} from '@/lib/types'
import {
  DISTRICT_LABELS_BN,
  UPAZILA_LABELS_BN,
  formatBDTLoc,
  formatDateLoc,
  getDistrictLabel,
  getUpazilaLabel,
  localizeDigits,
  useLanguage,
} from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { ReviewListingModal } from '@/components/admin/review-listing-modal'

const STATUS_DOT: Record<ListingStatus, string> = {
  pending: 'bg-amber-500',
  approved: 'bg-emerald-500',
  rejected: 'bg-rose-500',
}

const STATUS_PILL: Record<ListingStatus, string> = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200/80',
  approved: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
  rejected: 'bg-rose-50 text-rose-800 border-rose-200/80',
}

const AVATAR_TONES = [
  'bg-emerald-100 text-emerald-800',
  'bg-teal-100 text-teal-800',
  'bg-sky-100 text-sky-800',
  'bg-amber-100 text-amber-800',
]

const PAY_STATUS_PILL: Record<PaymentStatus, string> = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200/80',
  verified: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
  rejected: 'bg-rose-50 text-rose-800 border-rose-200/80',
}

const PAY_STATUS_DOT: Record<PaymentStatus, string> = {
  pending: 'bg-amber-500',
  verified: 'bg-emerald-500',
  rejected: 'bg-rose-500',
}

function getOwnerInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '—'
  if (parts.length === 1) return parts[0].slice(0, 2)
  return `${parts[0][0]}${parts[1][0]}`
}

function escapeCsvCell(val: unknown) {
  const s = String(val ?? '')
  return `"${s.replace(/"/g, '""')}"`
}

export function AdminView({
  onChanged,
  onPostListing,
}: {
  onChanged?: () => void
  onPostListing?: () => void
}) {
  const { lang, t } = useLanguage()
  const { user, getIdToken } = useAuth()
  const [rows, setRows] = useState<AdminListingRow[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string>('')

  const [tab, setTab] = useState<'listings' | 'payments'>('listings')

  const [payments, setPayments] = useState<PaymentDoc[] | null>(null)
  const [paymentsLoading, setPaymentsLoading] = useState(true)
  const [paymentsError, setPaymentsError] = useState(false)
  const [payStatusFilter, setPayStatusFilter] = useState<'all' | PaymentStatus>('all')
  const [payQuery, setPayQuery] = useState('')

  const [query, setQuery] = useState('')
  const [districtFilter, setDistrictFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | ListingStatus>('all')
  const [reviewing, setReviewing] = useState<AdminListingRow | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(false)
    try {
      const idToken = await getIdToken()
      if (!idToken) throw new Error('Not authenticated')
      const res = await getAdminListings({ idToken })
      if (!res.ok) throw new Error(res.message)
      setRows(res.listings)
      setLastUpdated(new Date().toISOString())
    } catch (err) {
      console.error('Failed to load admin listings:', err)
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }, [getIdToken])

  const loadPayments = useCallback(async () => {
    setPaymentsLoading(true)
    setPaymentsError(false)
    try {
      const list = await getAllPayments()
      setPayments(list)
    } catch (err) {
      console.error('Failed to load payments:', err)
      setPaymentsError(true)
    } finally {
      setPaymentsLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
    void loadPayments()
  }, [load, loadPayments])

  const statusLabel: Record<ListingStatus, string> = {
    pending: t.admin.statusPending,
    approved: t.admin.statusApproved,
    rejected: t.admin.statusRejected,
  }

  const totalCount = rows.length
  const pendingCount = rows.filter((r) => r.status === 'pending').length
  const approvedCount = rows.filter((r) => r.status === 'approved').length
  const rejectedCount = rows.filter((r) => r.status === 'rejected').length

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false
      if (districtFilter && r.district !== districtFilter) return false
      if (q) {
        const haystacks = [
          r.id,
          r.ownerName,
          r.ownerPhone,
          r.mouza,
          r.upazila,
          r.district,
          UPAZILA_LABELS_BN[r.upazila] ?? '',
          DISTRICT_LABELS_BN[r.district] ?? '',
        ]
        if (!haystacks.some((v) => v.toLowerCase().includes(q))) return false
      }
      return true
    })
  }, [rows, statusFilter, districtFilter, query])

  const paymentRows = payments ?? []
  const payPendingCount = paymentRows.filter((p) => p.status === 'pending').length
  const payVerifiedCount = paymentRows.filter((p) => p.status === 'verified').length
  const payRejectedCount = paymentRows.filter((p) => p.status === 'rejected').length

  const filteredPayments = useMemo(() => {
    const q = payQuery.trim().toLowerCase()
    return (payments ?? []).filter((p) => {
      if (payStatusFilter !== 'all' && p.status !== payStatusFilter) return false
      if (!q) return true
      const haystacks = [
        p.id,
        p.listingId,
        p.txId,
        p.buyerName ?? '',
        p.buyerEmail ?? '',
        p.buyerUid,
      ]
      return haystacks.some((v) => v.toLowerCase().includes(q))
    })
  }, [payments, payStatusFilter, payQuery])

  const payStatusLabel: Record<PaymentStatus, string> = {
    pending: t.admin.payStatusPending,
    verified: t.admin.payStatusVerified,
    rejected: t.admin.payStatusRejected,
  }

  async function setStatus(id: string, status: ListingStatus) {
    if (!user) return
    setBusyId(id)
    setActionError('')
    try {
      await updateListingStatus(id, status, user.id)
      setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)))
      setReviewing((prev) => (prev && prev.id === id ? { ...prev, status } : prev))
      onChanged?.()
    } catch (err) {
      console.error('Failed to update listing status:', err)
      setActionError(t.admin.actionError)
    } finally {
      setBusyId(null)
    }
  }

  function handleExportCsv() {
    const headers = [
      'Listing ID',
      'Owner Name',
      'Phone',
      'District',
      'Upazila',
      'Mouza',
      'Price (BDT)',
      'Size',
      'Unit',
      'Dag No',
      'Khatian No',
      'Docs Count',
      'Status',
      'Submitted',
    ]
    const csvRows = [
      headers.map(escapeCsvCell).join(','),
      ...filteredRows.map((r) =>
        [
          r.id,
          r.ownerName,
          r.ownerPhone,
          r.district,
          r.upazila,
          r.mouza,
          r.price,
          r.size,
          r.sizeUnit,
          r.dagNo,
          r.khatianNo,
          r.docCount,
          r.status,
          timestampToIso(r.createdAt) ?? '',
        ]
          .map(escapeCsvCell)
          .join(','),
      ),
    ]
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `couhoddi-listings-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const districtItems = [
    { label: t.admin.filterAllDistricts, value: '' },
    ...Object.keys(DISTRICTS).map((d) => ({ label: getDistrictLabel(d, lang), value: d })),
  ]

  const statCards = [
    {
      label: t.admin.statTotal,
      value: totalCount,
      badge: '100%',
      topBar: 'border-t-sky-500',
      iconWrap: 'bg-sky-50 text-sky-600',
      badgeStyle: 'bg-sky-50 text-sky-700',
      Icon: ClipboardList,
    },
    {
      label: t.admin.statPending,
      value: pendingCount,
      badge: localizeDigits(pendingCount, lang),
      topBar: 'border-t-amber-500',
      iconWrap: 'bg-amber-50 text-amber-600',
      badgeStyle: 'bg-amber-50 text-amber-700',
      Icon: Hourglass,
    },
    {
      label: t.admin.statApproved,
      value: approvedCount,
      badge: localizeDigits(approvedCount, lang),
      topBar: 'border-t-emerald-500',
      iconWrap: 'bg-emerald-50 text-emerald-600',
      badgeStyle: 'bg-emerald-50 text-emerald-700',
      Icon: CheckSquare,
    },
    {
      label: t.admin.statRejected,
      value: rejectedCount,
      badge: localizeDigits(rejectedCount, lang),
      topBar: 'border-t-rose-500',
      iconWrap: 'bg-rose-50 text-rose-600',
      badgeStyle: 'bg-rose-50 text-rose-700',
      Icon: XCircle,
    },
  ]

  const formattedUpdated = lastUpdated
    ? new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(lastUpdated))
    : ''

  return (
    <div className="flex flex-col">
      {/* Header Banner */}
      <section className="border-b border-border/60 bg-[radial-gradient(ellipse_75%_65%_at_12%_12%,rgba(16,185,129,0.12),transparent_65%),radial-gradient(ellipse_60%_55%_at_92%_85%,rgba(245,158,11,0.08),transparent_65%),linear-gradient(180deg,#f6fbf9_0%,#ffffff_100%)]">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-end sm:justify-between md:px-6 md:py-10">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
              {t.admin.titlePrefix}{' '}
              <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-amber-500 bg-clip-text text-transparent">
                {t.admin.titleHighlight}
              </span>
            </h1>
            <p className="text-sm text-muted-foreground md:text-base">{t.admin.desc}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              className="h-9 rounded-lg bg-card"
              onClick={handleExportCsv}
              disabled={filteredRows.length === 0}
            >
              <BarChart3 className="size-4 text-primary" aria-hidden="true" />
              {t.admin.reportBtn}
            </Button>
            {onPostListing && (
              <Button
                size="sm"
                className="h-9 rounded-lg font-semibold shadow-sm shadow-primary/25"
                onClick={onPostListing}
              >
                <Plus className="size-4" aria-hidden="true" />
                {t.admin.newListingBtn}
              </Button>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-8 md:px-6">
        {/* Section tabs: Listings / Payments */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-border/80 bg-card p-1.5 shadow-xs">
          <button
            type="button"
            onClick={() => setTab('listings')}
            aria-pressed={tab === 'listings'}
            className={cn(
              'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all',
              tab === 'listings'
                ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/25'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            <ClipboardList className="size-4" aria-hidden="true" />
            {t.admin.tabListings}
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 font-mono text-[10px]',
                tab === 'listings' ? 'bg-white/20' : 'bg-muted',
              )}
            >
              {localizeDigits(totalCount, lang)}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTab('payments')}
            aria-pressed={tab === 'payments'}
            className={cn(
              'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all',
              tab === 'payments'
                ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/25'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            <CreditCard className="size-4" aria-hidden="true" />
            {t.admin.tabPayments}
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 font-mono text-[10px]',
                tab === 'payments' ? 'bg-white/20' : 'bg-muted',
              )}
            >
              {localizeDigits(paymentRows.length, lang)}
            </span>
          </button>
        </div>

        {tab === 'listings' ? (
          <>
        {/* 4 Summary Stat Cards */}
        <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label={t.admin.summaryAria}>
          {statCards.map(({ label, value, badge, topBar, iconWrap, badgeStyle, Icon }) => (
            <li
              key={label}
              className={cn(
                'flex flex-col gap-4 rounded-2xl border border-t-4 border-border/80 bg-card p-5 shadow-xs',
                topBar,
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <span className={cn('flex size-10 items-center justify-center rounded-xl', iconWrap)}>
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className={cn('rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold', badgeStyle)}>
                  {lang === 'bn' && badge === '100%' ? '১০০%' : badge}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <p className="text-3xl font-bold tracking-tight text-foreground">
                  {localizeDigits(value, lang)}
                </p>
                <p className="text-xs font-medium text-muted-foreground">{label}</p>
              </div>
            </li>
          ))}
        </ul>

        {/* Search & Status Filter Bar */}
        <div className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-card p-4 shadow-xs lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.admin.searchPlaceholder}
              className="h-10 rounded-lg bg-muted/40 pl-10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              items={districtItems}
              value={districtFilter}
              onValueChange={(v) => setDistrictFilter((v as string) ?? '')}
            >
              <SelectTrigger aria-label={t.admin.filterAllDistricts} className="h-10 min-w-36 rounded-lg bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {districtItems.map((o) => (
                  <SelectItem key={o.value || 'all'} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: t.admin.filterAll, count: totalCount },
                  { id: 'pending', label: t.admin.statusPending, count: pendingCount },
                  { id: 'approved', label: t.admin.statusApproved, count: approvedCount },
                  { id: 'rejected', label: t.admin.statusRejected, count: rejectedCount },
                ] as const
              ).map((pill) => {
                const active = statusFilter === pill.id
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setStatusFilter(pill.id)}
                    aria-pressed={active}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all',
                      active
                        ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                        : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground',
                    )}
                  >
                    <span>{pill.label}</span>
                    <span
                      className={cn(
                        'rounded-full px-1.5 py-0.2 font-mono text-[10px]',
                        active ? 'bg-white/20 text-primary-foreground' : 'bg-muted text-muted-foreground',
                      )}
                    >
                      {localizeDigits(pill.count, lang)}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {actionError && (
          <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {actionError}
          </p>
        )}

        {/* Review Queue Table Card */}
        <section className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-foreground">{t.admin.queueTitle}</h2>
              {formattedUpdated && (
                <p className="text-xs text-muted-foreground">{t.admin.lastUpdated(formattedUpdated)}</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-8 rounded-lg text-xs"
                onClick={handleExportCsv}
                disabled={filteredRows.length === 0}
              >
                <Download className="size-3.5" aria-hidden="true" />
                {t.admin.exportBtn}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8 rounded-lg text-xs"
                onClick={() => void load()}
                disabled={loading}
              >
                <RefreshCw className={cn('size-3.5', loading && 'animate-spin')} aria-hidden="true" />
                {t.admin.refreshBtn}
              </Button>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 px-6 py-16 text-muted-foreground">
              <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
              <span role="status">{t.admin.loading}</span>
            </div>
          ) : loadError ? (
            <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
              <p className="font-medium text-destructive">{t.admin.loadError}</p>
              <Button variant="outline" onClick={() => void load()}>
                {t.admin.retry}
              </Button>
            </div>
          ) : rows.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
              <p className="text-muted-foreground">{t.admin.empty}</p>
            </div>
          ) : filteredRows.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
              <p className="text-muted-foreground">{t.admin.emptyFiltered}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setQuery('')
                  setDistrictFilter('')
                  setStatusFilter('all')
                }}
              >
                {t.listings.clearFilters}
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead className="px-5 text-xs font-semibold">{t.admin.colId}</TableHead>
                    <TableHead className="text-xs font-semibold">{t.admin.colOwner}</TableHead>
                    <TableHead className="text-xs font-semibold">{t.admin.colLocation}</TableHead>
                    <TableHead className="text-xs font-semibold">{t.admin.colSubmitted}</TableHead>
                    <TableHead className="text-xs font-semibold">{t.admin.colStatus}</TableHead>
                    <TableHead className="text-xs font-semibold">{t.admin.colDocs}</TableHead>
                    <TableHead className="px-5 text-right text-xs font-semibold">{t.admin.colActions}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRows.map((r, rowIdx) => {
                    const submittedIso = timestampToIso(r.createdAt)
                    const busy = busyId === r.id
                    const docCount = r.docCount
                    const avatarTone = AVATAR_TONES[rowIdx % AVATAR_TONES.length]

                    return (
                      <TableRow key={r.id} className="hover:bg-muted/30">
                        <TableCell className="px-5">
                          <span className="inline-flex rounded-md bg-secondary px-2 py-1 font-mono text-xs font-semibold text-primary">
                            {r.id}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <span
                              className={cn(
                                'flex size-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold',
                                avatarTone,
                              )}
                            >
                              {getOwnerInitials(r.ownerName)}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-foreground">{r.ownerName}</p>
                              <p className="font-mono text-xs text-muted-foreground">{r.ownerPhone || '—'}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-start gap-1.5">
                            <MapPin className="mt-0.5 size-3.5 shrink-0 text-rose-500" aria-hidden="true" />
                            <div>
                              <p className="text-sm font-medium text-foreground">
                                {getUpazilaLabel(r.upazila, lang)}, {getDistrictLabel(r.district, lang)}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {t.admin.mouzaLabel}: {r.mouza}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {submittedIso ? formatDateLoc(submittedIso, lang) : '—'}
                        </TableCell>
                        <TableCell>
                          <span
                            className={cn(
                              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap',
                              STATUS_PILL[r.status],
                            )}
                          >
                            <span className={cn('size-1.5 rounded-full', STATUS_DOT[r.status])} aria-hidden="true" />
                            {statusLabel[r.status]}
                          </span>
                        </TableCell>
                        <TableCell>
                          <button
                            type="button"
                            onClick={() => setReviewing(r)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/50 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-secondary/60 hover:text-primary"
                          >
                            <FileText className="size-3.5 text-primary" aria-hidden="true" />
                            {t.admin.filesChip(docCount)}
                          </button>
                        </TableCell>
                        <TableCell className="px-5">
                          <div className="flex justify-end gap-1.5">
                            <Button
                              variant="outline"
                              size="icon-sm"
                              aria-label={t.admin.viewDocsAria(r.id)}
                              title={t.admin.review.title}
                              onClick={() => setReviewing(r)}
                              className="rounded-lg hover:border-primary/40 hover:text-primary"
                            >
                              <Eye className="size-4" aria-hidden="true" />
                            </Button>
                            <Button
                              variant="outline"
                              size="icon-sm"
                              aria-label={`${t.admin.approve} ${r.id}`}
                              title={t.admin.approve}
                              disabled={r.status === 'approved' || busy}
                              onClick={() => void setStatus(r.id, 'approved')}
                              className="rounded-lg text-emerald-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-40"
                            >
                              {busy ? (
                                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                              ) : (
                                <Check className="size-4" aria-hidden="true" />
                              )}
                            </Button>
                            <Button
                              variant="outline"
                              size="icon-sm"
                              aria-label={`${t.admin.reject} ${r.id}`}
                              title={t.admin.reject}
                              disabled={r.status === 'rejected' || busy}
                              onClick={() => void setStatus(r.id, 'rejected')}
                              className="rounded-lg text-rose-600 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-40"
                            >
                              <X className="size-4" aria-hidden="true" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </section>
          </>
        ) : (
          <>
            <section className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-5 py-4">
                <div>
                  <h2 className="text-base font-bold text-foreground">{t.admin.paymentsTitle}</h2>
                  <p className="text-xs text-muted-foreground">{t.admin.paymentsDesc}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      value={payQuery}
                      onChange={(e) => setPayQuery(e.target.value)}
                      placeholder={t.admin.paymentsSearch}
                      className="h-8 w-56 rounded-lg bg-muted/40 pl-8 text-xs"
                    />
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 rounded-lg text-xs"
                    onClick={() => void loadPayments()}
                    disabled={paymentsLoading}
                  >
                    <RefreshCw className={cn('size-3.5', paymentsLoading && 'animate-spin')} aria-hidden="true" />
                    {t.admin.refreshBtn}
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 border-b border-border/60 px-5 py-3">
                {(
                  [
                    { id: 'all', label: t.admin.filterAll, count: paymentRows.length },
                    { id: 'pending', label: t.admin.payStatusPending, count: payPendingCount },
                    { id: 'verified', label: t.admin.payStatusVerified, count: payVerifiedCount },
                    { id: 'rejected', label: t.admin.payStatusRejected, count: payRejectedCount },
                  ] as const
                ).map((pill) => {
                  const active = payStatusFilter === pill.id
                  return (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setPayStatusFilter(pill.id)}
                      aria-pressed={active}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all',
                        active
                          ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                          : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground',
                      )}
                    >
                      <span>{pill.label}</span>
                      <span
                        className={cn(
                          'rounded-full px-1.5 font-mono text-[10px]',
                          active ? 'bg-white/20 text-primary-foreground' : 'bg-muted text-muted-foreground',
                        )}
                      >
                        {localizeDigits(pill.count, lang)}
                      </span>
                    </button>
                  )
                })}
              </div>

              {paymentsLoading ? (
                <div className="flex items-center justify-center gap-2 px-6 py-16 text-muted-foreground">
                  <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
                  <span role="status">{t.admin.paymentsLoading}</span>
                </div>
              ) : paymentsError ? (
                <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
                  <p className="font-medium text-destructive">{t.admin.paymentsLoadError}</p>
                  <Button variant="outline" onClick={() => void loadPayments()}>
                    {t.admin.retry}
                  </Button>
                </div>
              ) : paymentRows.length === 0 ? (
                <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
                  <p className="text-muted-foreground">{t.admin.paymentsEmpty}</p>
                </div>
              ) : filteredPayments.length === 0 ? (
                <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
                  <p className="text-muted-foreground">{t.admin.paymentsEmptyFiltered}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setPayQuery('')
                      setPayStatusFilter('all')
                    }}
                  >
                    {t.listings.clearFilters}
                  </Button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/40 hover:bg-muted/40">
                        <TableHead className="px-5 text-xs font-semibold">{t.admin.colBuyer}</TableHead>
                        <TableHead className="text-xs font-semibold">{t.admin.colListing}</TableHead>
                        <TableHead className="text-xs font-semibold">{t.admin.colAmount}</TableHead>
                        <TableHead className="text-xs font-semibold">{t.admin.colMethod}</TableHead>
                        <TableHead className="text-xs font-semibold">{t.admin.colTrx}</TableHead>
                        <TableHead className="text-xs font-semibold">{t.admin.colDate}</TableHead>
                        <TableHead className="px-5 text-xs font-semibold">{t.admin.colStatus}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredPayments.map((p) => {
                        const dateIso = timestampToIso(p.createdAt)
                        return (
                          <TableRow key={p.id} className="hover:bg-muted/30">
                            <TableCell className="px-5">
                              <p className="truncate font-semibold text-foreground">
                                {p.buyerName || t.admin.buyerFallback}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">
                                {p.buyerEmail || p.buyerUid.slice(0, 12)}
                              </p>
                            </TableCell>
                            <TableCell>
                              <span className="inline-flex rounded-md bg-secondary px-2 py-1 font-mono text-xs font-semibold text-primary">
                                {p.listingId}
                              </span>
                            </TableCell>
                            <TableCell className="font-semibold text-foreground">
                              {formatBDTLoc(p.amount, lang)}
                            </TableCell>
                            <TableCell>
                              <span className="text-sm font-medium text-foreground">
                                {p.method === 'bkash' ? t.locked.payment.bkash : t.locked.payment.nagad}
                              </span>
                              <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                                {p.mode === 'sandbox' ? t.admin.sandboxBadge : t.admin.manualBadge}
                              </span>
                            </TableCell>
                            <TableCell className="font-mono text-xs text-muted-foreground">{p.txId}</TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {dateIso ? formatDateLoc(dateIso, lang) : '—'}
                            </TableCell>
                            <TableCell>
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap',
                                  PAY_STATUS_PILL[p.status],
                                )}
                              >
                                <span className={cn('size-1.5 rounded-full', PAY_STATUS_DOT[p.status])} aria-hidden="true" />
                                {payStatusLabel[p.status]}
                              </span>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </section>
          </>
        )}
      </div>

      <ReviewListingModal
        listing={reviewing}
        open={reviewing !== null}
        busy={reviewing !== null && busyId === reviewing.id}
        onOpenChange={(open) => {
          if (!open) setReviewing(null)
        }}
        onUpdateStatus={setStatus}
      />
    </div>
  )
}
