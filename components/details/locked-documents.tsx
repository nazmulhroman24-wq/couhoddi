'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Lock,
  Phone,
  RefreshCw,
  ShieldCheck,
  Unlock,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Property } from '@/lib/data'
import { useAuth } from '@/lib/use-auth'
import { useLanguage } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { getBuyerPaymentsForListing } from '@/lib/firestore'
import { getSignedDocumentUrls } from '@/app/actions/documents'
import type { PaymentAmount, PaymentDoc, SignedDocumentsResult } from '@/lib/types'
import { PaymentModal } from '@/components/details/payment-modal'

export type UnlockTier = 'basic' | 'full'

type UnlockedData = Extract<SignedDocumentsResult, { ok: true }>

const PLAN_AMOUNT: Record<UnlockTier, PaymentAmount> = { basic: 300, full: 500 }
const UPGRADE_AMOUNT: PaymentAmount = 200
const BASIC_MIN = 300
const FULL_MIN = 500

export function LockedDocuments({
  property,
  onTierChange,
}: {
  property: Property
  onTierChange?: (tier: UnlockTier | undefined, ownerPhone?: string) => void
}) {
  const { user, isAuthenticated, getIdToken, openAuthModal } = useAuth()
  const { t } = useLanguage()

  const [payments, setPayments] = useState<PaymentDoc[] | null>(null)
  const [paymentsError, setPaymentsError] = useState(false)

  const [selectedTier, setSelectedTier] = useState<UnlockTier>('full')
  const [modal, setModal] = useState<{
    tier: UnlockTier
    amount: PaymentAmount
    label: string
  } | null>(null)

  const [unlocked, setUnlocked] = useState<UnlockedData | null>(null)
  const [unlocking, setUnlocking] = useState(false)
  const [unlockError, setUnlockError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const onTierChangeRef = useRef(onTierChange)
  onTierChangeRef.current = onTierChange

  const userId = user?.id ?? null

  const refreshPayments = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!userId) return
      try {
        const list = await getBuyerPaymentsForListing(userId, property.id)
        setPayments(list)
        setPaymentsError(false)
      } catch (err) {
        console.error('Failed to load payments:', err)
        if (!opts?.silent) setPaymentsError(true)
      }
    },
    [userId, property.id],
  )

  // Reset + load whenever the signed-in user or the listing changes.
  useEffect(() => {
    if (!userId) {
      setPayments(null)
      setUnlocked(null)
      setUnlockError(false)
      setPaymentsError(false)
      setUnlocking(false)
      onTierChangeRef.current?.(undefined)
      return
    }
    setPayments(null)
    setUnlocked(null)
    setUnlockError(false)
    void refreshPayments()
  }, [userId, property.id, refreshPayments])

  // Re-check payment state when the buyer returns to the tab (e.g. after paying in another tab).
  useEffect(() => {
    if (!userId) return
    const onFocus = () => {
      void refreshPayments({ silent: true })
    }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [userId, refreshPayments])

  const verifiedTotal = useMemo(
    () =>
      (payments ?? [])
        .filter((p) => p.status === 'verified')
        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
    [payments],
  )

  const tier: UnlockTier | undefined =
    verifiedTotal >= FULL_MIN ? 'full' : verifiedTotal >= BASIC_MIN ? 'basic' : undefined

  // If payments disappear (sign-out / different account), clear unlocked state.
  useEffect(() => {
    if (!tier) {
      setUnlocked(null)
      setUnlockError(false)
      onTierChangeRef.current?.(undefined)
    }
  }, [tier])

  // Once the server confirms a verified payment tier, fetch time-limited signed URLs.
  useEffect(() => {
    if (!tier || !userId) return
    if (unlocked && unlocked.tier === tier) return

    let cancelled = false
    setUnlocking(true)
    setUnlockError(false)

    void (async () => {
      try {
        const idToken = await getIdToken()
        if (!idToken) {
          if (!cancelled) setUnlockError(true)
          return
        }
        const res = await getSignedDocumentUrls({ listingId: property.id, idToken })
        if (cancelled) return
        if (res.ok) {
          setUnlocked(res)
          onTierChangeRef.current?.(res.tier, res.ownerPhone)
        } else {
          setUnlockError(true)
        }
      } catch (err) {
        console.error('Failed to unlock documents:', err)
        if (!cancelled) setUnlockError(true)
      } finally {
        if (!cancelled) setUnlocking(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [tier, userId, property.id, unlocked, getIdToken, reloadKey])

  function handlePay(targetTier: UnlockTier, amount: PaymentAmount, label: string) {
    if (!isAuthenticated) {
      openAuthModal({ reason: t.auth.reasonPayUnlock })
      return
    }
    setModal({ tier: targetTier, amount, label })
  }

  function openPlanModal(target: UnlockTier) {
    handlePay(target, PLAN_AMOUNT[target], t.locked.plans[target].title)
  }

  function openUpgradeModal() {
    handlePay('full', UPGRADE_AMOUNT, t.locked.payment.upgradePlanLabel)
  }

  function reloadLinks() {
    setUnlocked(null)
    setReloadKey((k) => k + 1)
  }

  const isVerified = Boolean(tier)
  const statusText = unlocked
    ? unlocked.tier === 'full'
      ? t.locked.unlockedFullBadge
      : t.locked.unlockedBasicBadge
    : tier
      ? t.locked.docsPreparing
      : t.details.planSubtitle

  const ownerPhone = unlocked?.ownerPhone?.trim() ?? ''

  return (
    <section
      id="locked-heading"
      aria-labelledby="unlock-card-title"
      className="scroll-mt-24 overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm"
    >
      <div className="flex flex-col items-center gap-2.5 border-b border-border/70 bg-gradient-to-b from-amber-50/60 via-card to-card px-5 pt-6 pb-5 text-center">
        <span
          className={cn(
            'flex size-12 items-center justify-center rounded-full shadow-xs',
            unlocked ? 'bg-secondary text-primary' : 'bg-amber-100/80 text-amber-600',
          )}
        >
          {unlocked ? (
            <Unlock className="size-5" aria-hidden="true" />
          ) : (
            <Lock className="size-5" aria-hidden="true" />
          )}
        </span>
        <div className="flex flex-col gap-1">
          <h2 id="unlock-card-title" className="text-balance text-base font-bold leading-snug text-foreground">
            {t.locked.overlayTitle}
          </h2>
          <p className="text-xs text-muted-foreground">{statusText}</p>
        </div>
      </div>

      {isAuthenticated && payments === null && !paymentsError ? (
        <div className="flex items-center justify-center gap-2 px-5 py-10 text-xs text-muted-foreground">
          <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
          <span role="status">{t.locked.paymentsLoading}</span>
        </div>
      ) : isAuthenticated && paymentsError ? (
        <div className="flex flex-col items-center gap-3 px-5 py-10 text-center">
          <p className="text-xs text-destructive">{t.locked.loadPaymentsError}</p>
          <Button variant="outline" size="sm" onClick={() => void refreshPayments()}>
            {t.listings.retry}
          </Button>
        </div>
      ) : isVerified && !unlocked ? (
        unlockError ? (
          <div className="flex flex-col items-center gap-3 px-5 py-10 text-center">
            <p className="text-xs text-destructive">{t.locked.unlockError}</p>
            <Button variant="outline" size="sm" onClick={() => setReloadKey((k) => k + 1)}>
              {t.listings.retry}
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2 px-5 py-10 text-xs text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
            <span role="status">{t.locked.docsPreparing}</span>
          </div>
        )
      ) : unlocked ? (
        <div className="flex flex-col gap-4 p-5">
          <div className="flex items-start gap-2 rounded-xl border border-primary/20 bg-secondary/50 p-3 text-xs text-secondary-foreground">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <span>{t.locked.unlockedBanner(unlocked.amount)}</span>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-primary/20 bg-emerald-50/40 p-3.5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Phone className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs text-muted-foreground">
                {unlocked.ownerName || property.owner}
              </p>
              {ownerPhone ? (
                <a
                  href={`tel:${ownerPhone.replace(/\s+/g, '')}`}
                  className="font-mono text-base font-bold text-foreground hover:text-primary"
                >
                  {ownerPhone}
                </a>
              ) : (
                <p className="text-sm font-semibold text-muted-foreground">
                  {t.locked.phoneUnavailable}
                </p>
              )}
            </div>
          </div>

          {(unlocked.dagNo || unlocked.khatianNo) && (
            <dl className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-primary/20 bg-card px-3.5 py-2.5">
                <dt className="text-[11px] text-muted-foreground">{t.details.dagNo}</dt>
                <dd className="mt-0.5 font-mono text-sm font-bold text-foreground">
                  {unlocked.dagNo || '—'}
                </dd>
              </div>
              <div className="rounded-xl border border-primary/20 bg-card px-3.5 py-2.5">
                <dt className="text-[11px] text-muted-foreground">{t.details.khatianNo}</dt>
                <dd className="mt-0.5 font-mono text-sm font-bold text-foreground">
                  {unlocked.khatianNo || '—'}
                </dd>
              </div>
            </dl>
          )}

          {unlocked.documents.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {unlocked.documents.map((doc) => (
                <li key={doc.path} className="flex items-center gap-3 rounded-xl border bg-card p-3">
                  <FileText className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-foreground">{doc.name}</p>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      {t.locked.pdfMeta(unlocked.dagNo || '—')}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="xs"
                    render={<a href={doc.url} target="_blank" rel="noopener noreferrer" />}
                    nativeButton={false}
                  >
                    <ExternalLink className="size-3" aria-hidden="true" />
                    {t.locked.openPdf}
                  </Button>
                  <Button
                    variant="secondary"
                    size="xs"
                    render={<a href={doc.url} download={doc.name} rel="noopener noreferrer" />}
                    nativeButton={false}
                  >
                    <Download className="size-3" aria-hidden="true" />
                    {t.locked.downloadPdf}
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl border border-dashed bg-muted/30 px-4 py-4 text-center text-xs text-muted-foreground">
              {t.admin.noDocs}
            </p>
          )}

          {unlocked.tier === 'basic' && (
            <>
              <ul className="flex flex-col gap-2">
                {t.locked.docs.slice(unlocked.documents.length).map((docName) => (
                  <li
                    key={docName}
                    className="flex items-center gap-3 rounded-xl border bg-muted/40 p-3 opacity-80"
                  >
                    <Lock className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-foreground">{docName}</p>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        {t.locked.lockedDocTag}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950">
                <p>{t.locked.upgradeBanner}</p>
                <Button size="sm" className="w-full" onClick={openUpgradeModal}>
                  {t.locked.upgradeBtn}
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </Button>
              </div>
            </>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Clock className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
              {t.locked.linksExpiryNote}
            </span>
            <button
              type="button"
              onClick={() => {
                void refreshPayments({ silent: true })
                reloadLinks()
              }}
              disabled={unlocking}
              className="inline-flex items-center gap-1 font-semibold text-primary hover:underline disabled:opacity-60"
            >
              <RefreshCw className={cn('size-3.5', unlocking && 'animate-spin')} aria-hidden="true" />
              {t.locked.reloadLinks}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3.5 p-5">
          {(['basic', 'full'] as const).map((planTier) => {
            const plan = t.locked.plans[planTier]
            const features = planTier === 'basic' ? t.details.basicFeatures : t.details.fullFeatures
            const selected = selectedTier === planTier

            return (
              <button
                key={planTier}
                type="button"
                onClick={() => setSelectedTier(planTier)}
                aria-pressed={selected}
                className={cn(
                  'flex flex-col gap-2.5 rounded-xl border p-4 text-left transition-all',
                  selected
                    ? 'border-primary bg-emerald-50/45 ring-2 ring-primary/20'
                    : 'border-border bg-card hover:border-primary/40',
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm font-bold text-foreground">{plan.title}</span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap',
                        planTier === 'full'
                          ? 'bg-amber-400/90 text-amber-950'
                          : 'bg-muted text-muted-foreground',
                      )}
                    >
                      {plan.badge}
                    </span>
                    <span
                      className={cn(
                        'flex size-5 items-center justify-center rounded-full border transition-colors',
                        selected
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-background',
                      )}
                    >
                      {selected && <Check className="size-3" strokeWidth={3} aria-hidden="true" />}
                    </span>
                  </div>
                </div>

                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold tracking-tight text-primary">
                    {plan.priceLabel}
                  </span>
                  <span className="text-xs text-muted-foreground">{t.details.oneTime}</span>
                </div>

                <ul className="flex flex-col gap-1.5 border-t border-border/60 pt-2.5">
                  {features.map((item) => (
                    <li key={item} className="flex items-center gap-2 text-xs text-foreground/80">
                      <Check className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </button>
            )
          })}

          <Button
            size="lg"
            className="mt-1 h-11 w-full rounded-xl text-sm font-semibold shadow-sm shadow-primary/25"
            onClick={() => openPlanModal(selectedTier)}
          >
            <Lock className="size-4" aria-hidden="true" />
            {t.locked.plans[selectedTier].cta}
          </Button>

          <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-foreground">
            <ShieldCheck className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span>{isAuthenticated ? t.details.securePaymentNote : t.locked.trustSignedOut}</span>
          </p>
        </div>
      )}

      {modal && (
        <PaymentModal
          open={modal !== null}
          onOpenChange={(open) => {
            if (!open) setModal(null)
          }}
          listingId={property.id}
          planLabel={modal.label}
          amount={modal.amount}
          onSubmitted={() => {
            void refreshPayments({ silent: true })
          }}
        />
      )}
    </section>
  )
}
