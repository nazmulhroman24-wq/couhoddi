'use client'

import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  FlaskConical,
  Loader2,
  ShieldCheck,
  Smartphone,
  TriangleAlert,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createPayment } from '@/app/actions/payments'
import { useAuth } from '@/lib/use-auth'
import { formatBDTLoc, useLanguage } from '@/lib/i18n'
import type { PaymentAmount, PaymentMethod } from '@/lib/types'
import { cn } from '@/lib/utils'

/** Mirrors server `PAYMENT_MODE`; defaults to sandbox when not configured. */
const PAYMENT_MODE: 'sandbox' | 'manual' =
  process.env.NEXT_PUBLIC_PAYMENT_MODE === 'manual' ? 'manual' : 'sandbox'

export function PaymentModal({
  open,
  onOpenChange,
  listingId,
  planLabel,
  amount,
  onSubmitted,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  listingId: string
  planLabel: string
  amount: PaymentAmount
  onSubmitted?: () => void
}) {
  const { t, lang } = useLanguage()
  const { getIdToken } = useAuth()

  const [method, setMethod] = useState<PaymentMethod>('bkash')
  const [txId, setTxId] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<{ txId: string; mode: 'sandbox' | 'manual' } | null>(null)

  useEffect(() => {
    if (open) {
      setMethod('bkash')
      setTxId('')
      setSubmitting(false)
      setError(null)
      setResult(null)
    }
  }, [open])

  const p = t.locked.payment
  const methodLabel = method === 'bkash' ? p.bkash : p.nagad
  const manualNumber =
    method === 'bkash'
      ? (process.env.NEXT_PUBLIC_PAYMENT_BKASH_NUMBER ?? '')
      : (process.env.NEXT_PUBLIC_PAYMENT_NAGAD_NUMBER ?? '')

  function mapError(code: string) {
    switch (code) {
      case 'unauthenticated':
        return p.errAuth
      case 'invalid_input':
        return p.errInvalid
      case 'listing_not_found':
      case 'listing_not_approved':
        return p.errNotAvailable
      case 'duplicate_tx':
        return p.errDuplicateTx
      case 'already_unlocked':
        return p.errAlreadyUnlocked
      default:
        return p.errGeneric
    }
  }

  async function handleSubmit() {
    if (PAYMENT_MODE === 'manual' && txId.trim().length < 6) {
      setError(p.errTxShort)
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const idToken = await getIdToken()
      if (!idToken) {
        setError(p.errAuth)
        return
      }
      const res = await createPayment({
        idToken,
        listingId,
        amount,
        method,
        txId: PAYMENT_MODE === 'manual' ? txId.trim() : undefined,
      })
      if (!res.ok) {
        setError(mapError(res.code))
        return
      }
      setResult({ txId: res.txId, mode: res.mode })
      onSubmitted?.()
    } catch (err) {
      console.error('createPayment failed:', err)
      setError(p.errGeneric)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-[440px] overflow-y-auto">
        {result ? (
          <div className="flex flex-col items-center gap-3 py-2 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-secondary text-primary">
              <CheckCircle2 className="size-8" aria-hidden="true" />
            </span>
            <DialogTitle className="text-lg font-bold">{p.successTitle}</DialogTitle>
            <DialogDescription className="max-w-xs text-pretty text-center text-sm">
              {p.successDesc}
            </DialogDescription>
            <div className="flex w-full flex-col gap-1 rounded-xl border border-primary/20 bg-secondary/50 px-4 py-3 text-xs">
              <span className="font-mono font-semibold text-foreground">{p.successTx(result.txId)}</span>
              <span className="text-muted-foreground">
                {formatBDTLoc(amount, lang)} · {methodLabel}
                {result.mode === 'sandbox' ? ` · ${p.sandboxBadge}` : ''}
              </span>
            </div>
            <Button className="mt-1 h-10 w-full" onClick={() => onOpenChange(false)}>
              {p.closeBtn}
            </Button>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex flex-wrap items-center gap-2 text-lg font-bold">
                {p.title}
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                    PAYMENT_MODE === 'sandbox'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-secondary text-primary',
                  )}
                >
                  {PAYMENT_MODE === 'sandbox' ? p.sandboxBadge : t.admin.manualBadge}
                </span>
              </DialogTitle>
              <DialogDescription className="text-pretty text-xs leading-relaxed">
                {p.subtitle}
              </DialogDescription>
            </DialogHeader>

            <dl className="grid grid-cols-1 gap-1.5 rounded-xl border bg-muted/30 p-3.5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">{p.listingLabel}</dt>
                <dd className="font-mono font-semibold text-foreground">{listingId}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">{p.planLabel}</dt>
                <dd className="font-semibold text-foreground">{planLabel}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-border/60 pt-1.5">
                <dt className="text-muted-foreground">{p.amountLabel}</dt>
                <dd className="text-base font-bold text-primary">{formatBDTLoc(amount, lang)}</dd>
              </div>
            </dl>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-medium text-muted-foreground">{p.methodLabel}</Label>
              <div className="grid grid-cols-2 gap-2" role="group" aria-label={p.methodLabel}>
                {(['bkash', 'nagad'] as const).map((m) => {
                  const selected = method === m
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMethod(m)}
                      aria-pressed={selected}
                      disabled={submitting}
                      className={cn(
                        'flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-semibold transition-all',
                        selected
                          ? 'border-primary bg-secondary/60 text-primary ring-2 ring-primary/20'
                          : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground',
                      )}
                    >
                      <Smartphone className="size-4" aria-hidden="true" />
                      {m === 'bkash' ? p.bkash : p.nagad}
                    </button>
                  )
                })}
              </div>
            </div>

            {PAYMENT_MODE === 'sandbox' ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs leading-relaxed text-amber-950">
                  <FlaskConical className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden="true" />
                  <span>{p.sandboxNote}</span>
                </div>
                <Button
                  className="h-11 w-full rounded-xl text-sm font-semibold shadow-sm shadow-primary/25"
                  onClick={() => void handleSubmit()}
                  disabled={submitting}
                >
                  {submitting ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <FlaskConical className="size-4" aria-hidden="true" />
                  )}
                  {submitting ? p.submitting : p.sandboxPayBtn}
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1.5 rounded-xl border border-primary/20 bg-secondary/40 p-3 text-xs">
                  <span className="text-muted-foreground">{p.manualNumberLabel}</span>
                  {manualNumber ? (
                    <span className="font-mono text-base font-bold tracking-wide text-foreground">
                      {manualNumber}
                    </span>
                  ) : (
                    <span className="text-destructive">{p.manualNumberMissing}</span>
                  )}
                  <span className="mt-1 text-muted-foreground">{p.manualNote}</span>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="payment-txid" className="text-xs font-medium text-muted-foreground">
                    {p.txIdLabel}
                  </Label>
                  <Input
                    id="payment-txid"
                    value={txId}
                    onChange={(e) => setTxId(e.target.value)}
                    placeholder={p.txIdPlaceholder}
                    className="h-10 rounded-lg font-mono"
                    autoComplete="off"
                    disabled={submitting}
                  />
                </div>
                <Button
                  className="h-11 w-full rounded-xl text-sm font-semibold shadow-sm shadow-primary/25"
                  onClick={() => void handleSubmit()}
                  disabled={submitting || !manualNumber}
                >
                  {submitting ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="size-4" aria-hidden="true" />
                  )}
                  {submitting ? p.submitting : p.submitBtn}
                </Button>
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="flex items-start gap-1.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </p>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
