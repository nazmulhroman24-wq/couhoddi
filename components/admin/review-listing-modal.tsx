'use client'

import { useEffect, useState } from 'react'
import {
  Check,
  X,
  FileText,
  ExternalLink,
  Download,
  Loader2,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Clock,
  ImageIcon,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { getAdminDocumentUrls } from '@/app/actions/documents'
import { useAuth } from '@/lib/use-auth'
import type { ListingDoc, ListingStatus, SignedDocumentItem } from '@/lib/types'
import {
  formatBDTLoc,
  formatSizeLoc,
  getDistrictLabel,
  getPossessionLabel,
  getUpazilaLabel,
  useLanguage,
} from '@/lib/i18n'
import { cn } from '@/lib/utils'

const STATUS_BADGE_STYLES: Record<ListingStatus, string> = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  rejected: 'bg-rose-50 text-rose-800 border-rose-200',
}

export function ReviewListingModal({
  listing,
  open,
  busy,
  onOpenChange,
  onUpdateStatus,
}: {
  listing: ListingDoc | null
  open: boolean
  busy: boolean
  onOpenChange: (open: boolean) => void
  onUpdateStatus: (id: string, status: ListingStatus) => Promise<void>
}) {
  const { lang, t } = useLanguage()
  const { getIdToken } = useAuth()
  const [docsLoading, setDocsLoading] = useState(false)
  const [docsError, setDocsError] = useState<string | null>(null)
  const [signedDocs, setSignedDocs] = useState<SignedDocumentItem[]>([])

  useEffect(() => {
    if (!open || !listing) {
      setSignedDocs([])
      setDocsError(null)
      setDocsLoading(false)
      return
    }

    const rawPaths = Array.isArray(listing.docPaths) ? listing.docPaths : []
    if (rawPaths.length === 0) {
      setSignedDocs([])
      setDocsError(null)
      setDocsLoading(false)
      return
    }

    let cancelled = false
    async function loadDocs() {
      setDocsLoading(true)
      setDocsError(null)
      try {
        const idToken = await getIdToken()
        if (!idToken) {
          if (!cancelled) setDocsError('Authentication token unavailable.')
          return
        }
        const res = await getAdminDocumentUrls({ listingId: listing!.id, idToken })
        if (cancelled) return
        if (res.ok) {
          setSignedDocs(res.documents)
        } else {
          setDocsError(res.message)
          setSignedDocs([])
        }
      } catch (err) {
        if (!cancelled) {
          setDocsError(err instanceof Error ? err.message : 'Failed to fetch signed URLs.')
          setSignedDocs([])
        }
      } finally {
        if (!cancelled) setDocsLoading(false)
      }
    }

    void loadDocs()
    return () => {
      cancelled = true
    }
  }, [open, listing, getIdToken])

  if (!listing) return null

  const sizeShatak = listing.sizeUnit === 'acre' ? listing.size * 100 : listing.size
  const rawPaths = Array.isArray(listing.docPaths) ? listing.docPaths : []
  const statusLabel: Record<ListingStatus, string> = {
    pending: t.admin.statusPending,
    approved: t.admin.statusApproved,
    rejected: t.admin.statusRejected,
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-3xl flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="border-b border-border/70 bg-muted/30 px-6 py-5 pr-12">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-secondary px-2 py-0.5 font-mono text-xs font-semibold text-primary">
              {listing.id}
            </span>
            <Badge className={cn('h-5 border px-2 text-[11px] font-semibold', STATUS_BADGE_STYLES[listing.status])}>
              {statusLabel[listing.status]}
            </Badge>
          </div>
          <DialogTitle className="mt-1 text-lg font-bold">
            {listing.title || t.admin.review.title}
          </DialogTitle>
          <DialogDescription>{t.admin.review.subtitle}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
          {/* Owner & land details grid */}
          <section className="flex flex-col gap-3">
            <h3 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
              {t.admin.review.detailsHeading}
            </h3>
            <dl className="grid grid-cols-1 gap-3 rounded-xl border bg-muted/25 p-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <dt className="text-xs text-muted-foreground">{t.admin.colOwner}</dt>
                <dd className="font-semibold text-foreground">{listing.ownerName}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t.admin.phoneLabel}</dt>
                <dd className="font-mono font-medium text-foreground">{listing.ownerPhone}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t.admin.review.nidLabel}</dt>
                <dd className="font-mono font-medium text-foreground">{listing.ownerNid || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t.admin.review.priceLabel}</dt>
                <dd className="font-bold text-primary">{formatBDTLoc(listing.price, lang)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t.admin.review.sizeLabel}</dt>
                <dd className="font-semibold text-foreground">{formatSizeLoc(sizeShatak, lang)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t.admin.review.possessionLabel}</dt>
                <dd className="font-medium text-foreground">{getPossessionLabel(listing.possession, lang)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t.admin.colLocation}</dt>
                <dd className="flex items-start gap-1 font-medium text-foreground">
                  <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
                  <span>
                    {getUpazilaLabel(listing.upazila, lang)}, {getDistrictLabel(listing.district, lang)} ·{' '}
                    {t.admin.mouzaLabel} {listing.mouza}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t.admin.review.dagLabel}</dt>
                <dd className="font-mono font-semibold text-foreground">{listing.dagNo}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t.admin.review.khatianLabel}</dt>
                <dd className="font-mono font-semibold text-foreground">{listing.khatianNo}</dd>
              </div>
            </dl>

            {listing.mapsLink && (
              <a
                href={listing.mapsLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-primary/25 bg-secondary/40 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-secondary/70"
              >
                <MapPin className="size-3.5" aria-hidden="true" />
                {t.admin.review.mapsLabel}: {t.admin.review.openMap}
                <ExternalLink className="size-3" aria-hidden="true" />
              </a>
            )}

            {listing.description && (
              <div className="rounded-xl border bg-card p-3.5 text-sm">
                <p className="mb-1 text-xs font-semibold text-muted-foreground">
                  {t.admin.review.descriptionLabel}
                </p>
                <p className="whitespace-pre-line leading-relaxed text-foreground/85">
                  {listing.description}
                </p>
              </div>
            )}
          </section>

          {/* Land Photos */}
          {Array.isArray(listing.images) && listing.images.length > 0 && (
            <section className="flex flex-col gap-2.5">
              <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-muted-foreground uppercase">
                <ImageIcon className="size-3.5" aria-hidden="true" />
                {t.admin.review.photosHeading} ({listing.images.length})
              </h3>
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                {listing.images.map((url, idx) => (
                  <a
                    key={url + idx}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative aspect-[4/3] overflow-hidden rounded-xl border bg-muted"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`${listing.id} photo ${idx + 1}`}
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />
                  </a>
                ))}
              </div>
            </section>
          )}

          {/* Protected PDF Documents */}
          <section className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-muted-foreground uppercase">
                <FileText className="size-3.5 text-primary" aria-hidden="true" />
                {t.admin.review.docsHeading} ({t.admin.filesChip(rawPaths.length)})
              </h3>
              {signedDocs.length > 0 && (
                <span className="inline-flex items-center gap-1 text-[11px] text-primary">
                  <Clock className="size-3" aria-hidden="true" />
                  {t.admin.review.docsExpiryNote}
                </span>
              )}
            </div>

            {rawPaths.length === 0 ? (
              <p className="rounded-xl border border-dashed bg-muted/30 px-4 py-6 text-center text-sm text-muted-foreground">
                {t.admin.noDocs}
              </p>
            ) : docsLoading ? (
              <div className="flex items-center justify-center gap-2 rounded-xl border bg-muted/25 px-4 py-6 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
                <span>{t.admin.review.docsLoading}</span>
              </div>
            ) : docsError ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950">
                  <ShieldAlert className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden="true" />
                  <div className="flex flex-col gap-1">
                    <p className="font-semibold">
                      {t.admin.review.docsErrorPrefix} {docsError}
                    </p>
                    <p className="text-amber-900/80">{t.admin.review.docsFallbackHint}</p>
                  </div>
                </div>
                <ul className="flex flex-col gap-2">
                  {rawPaths.map((path, idx) => (
                    <li
                      key={path + idx}
                      className="flex items-center gap-3 rounded-xl border bg-card px-3.5 py-2.5 text-sm"
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                        <FileText className="size-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1 truncate font-mono text-xs text-foreground">
                        {path.split('/').pop() || path}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <ul className="flex flex-col gap-2">
                {signedDocs.map((doc) => (
                  <li
                    key={doc.path}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                        <FileText className="size-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">{doc.name}</p>
                        <p className="truncate font-mono text-[11px] text-muted-foreground">
                          {doc.path}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        render={<a href={doc.url} target="_blank" rel="noopener noreferrer" />}
                        nativeButton={false}
                      >
                        <ExternalLink className="size-3.5" aria-hidden="true" />
                        {t.admin.review.openDoc}
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        render={<a href={doc.url} download={doc.name} rel="noopener noreferrer" />}
                        nativeButton={false}
                      >
                        <Download className="size-3.5" aria-hidden="true" />
                        {t.admin.review.downloadDoc}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Sticky modal footer actions */}
        <div className="flex flex-col-reverse gap-2.5 border-t border-border/70 bg-muted/20 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>
            {t.admin.review.closeBtn}
          </Button>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              variant="outline"
              className="border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800"
              disabled={listing.status === 'rejected' || busy}
              onClick={async () => {
                await onUpdateStatus(listing.id, 'rejected')
                onOpenChange(false)
              }}
            >
              <X className="size-4" aria-hidden="true" />
              {t.admin.review.rejectBtn}
            </Button>
            <Button
              className="font-semibold shadow-sm shadow-primary/25"
              disabled={listing.status === 'approved' || busy}
              onClick={async () => {
                await onUpdateStatus(listing.id, 'approved')
                onOpenChange(false)
              }}
            >
              {busy ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <ShieldCheck className="size-4" aria-hidden="true" />
              )}
              {t.admin.review.approveBtn}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
