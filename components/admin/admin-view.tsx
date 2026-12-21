'use client'

import { useCallback, useEffect, useState } from 'react'
import { Check, X, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { getAllListings, updateListingStatus } from '@/lib/firestore'
import { timestampToIso } from '@/lib/listing-mapper'
import { useAuth } from '@/lib/use-auth'
import type { ListingDoc, ListingStatus } from '@/lib/types'
import {
  formatDateLoc,
  getDistrictLabel,
  getUpazilaLabel,
  localizeDigits,
  useLanguage,
} from '@/lib/i18n'
import { cn } from '@/lib/utils'

const STATUS_STYLES: Record<ListingStatus, string> = {
  pending: 'bg-warning text-warning-foreground',
  approved: 'bg-secondary text-secondary-foreground',
  rejected: 'bg-destructive/10 text-destructive',
}

const STATUSES: ListingStatus[] = ['pending', 'approved', 'rejected']

export function AdminView({ onChanged }: { onChanged?: () => void }) {
  const { lang, t } = useLanguage()
  const { user } = useAuth()
  const [rows, setRows] = useState<ListingDoc[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(false)
    try {
      const docs = await getAllListings()
      setRows(docs)
    } catch (err) {
      console.error('Failed to load admin listings:', err)
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const statusLabel: Record<ListingStatus, string> = {
    pending: t.admin.statusPending,
    approved: t.admin.statusApproved,
    rejected: t.admin.statusRejected,
  }

  const counts = STATUSES.map((status) => ({
    status,
    count: rows.filter((r) => r.status === status).length,
  }))

  async function setStatus(id: string, status: ListingStatus) {
    if (!user) return
    setBusyId(id)
    setActionError('')
    try {
      await updateListingStatus(id, status, user.id)
      setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)))
      onChanged?.()
    } catch (err) {
      console.error('Failed to update listing status:', err)
      setActionError(t.admin.actionError)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 md:px-6 md:py-12">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{t.admin.title}</h1>
          <p className="text-muted-foreground">{t.admin.desc}</p>
        </div>
        <ul className="flex flex-wrap gap-2" aria-label={t.admin.summaryAria}>
          {counts.map(({ status, count }) => (
            <li key={status} className={cn('rounded-md px-3 py-1.5 text-sm font-medium', STATUS_STYLES[status])}>
              {localizeDigits(count, lang)} {statusLabel[status]}
            </li>
          ))}
        </ul>
      </div>

      {actionError && (
        <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {actionError}
        </p>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-lg border bg-card px-6 py-16 text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          <span role="status">{t.admin.loading}</span>
        </div>
      ) : loadError ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed bg-card px-6 py-16 text-center">
          <p className="font-medium text-destructive">{t.admin.loadError}</p>
          <Button variant="outline" onClick={() => void load()}>
            {t.admin.retry}
          </Button>
        </div>
      ) : rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed bg-card px-6 py-16 text-center">
          <p className="text-muted-foreground">{t.admin.empty}</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/60 hover:bg-muted/60">
                <TableHead className="px-4">{t.admin.colId}</TableHead>
                <TableHead>{t.admin.colOwner}</TableHead>
                <TableHead>{t.admin.colLocation}</TableHead>
                <TableHead>{t.admin.colSubmitted}</TableHead>
                <TableHead>{t.admin.colDocs}</TableHead>
                <TableHead>{t.admin.colStatus}</TableHead>
                <TableHead className="px-4 text-right">{t.admin.colActions}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => {
                const submittedIso = timestampToIso(r.createdAt)
                const busy = busyId === r.id
                return (
                  <TableRow key={r.id}>
                    <TableCell className="px-4 font-mono text-xs">{r.id}</TableCell>
                    <TableCell>
                      <div className="font-medium">{r.ownerName}</div>
                      <div className="font-mono text-xs text-muted-foreground">{r.ownerPhone}</div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      <div>
                        {t.admin.mouzaLabel} {r.mouza}
                      </div>
                      <div className="text-xs">
                        {getUpazilaLabel(r.upazila, lang)}, {getDistrictLabel(r.district, lang)}
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {submittedIso ? formatDateLoc(submittedIso, lang) : '—'}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {t.admin.docsCount(Array.isArray(r.docPaths) ? r.docPaths.length : 0)}
                    </TableCell>
                    <TableCell>
                      <Badge className={cn('h-6 px-2', STATUS_STYLES[r.status])}>
                        {statusLabel[r.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-4">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          disabled={r.status === 'approved' || busy}
                          onClick={() => void setStatus(r.id, 'approved')}
                        >
                          <Check aria-hidden="true" />
                          {t.admin.approve}
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          className="bg-destructive text-primary-foreground hover:bg-destructive/90"
                          disabled={r.status === 'rejected' || busy}
                          onClick={() => void setStatus(r.id, 'rejected')}
                        >
                          <X aria-hidden="true" />
                          {t.admin.reject}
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
    </div>
  )
}
