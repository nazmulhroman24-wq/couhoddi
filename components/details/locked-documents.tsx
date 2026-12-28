'use client'

import { useState } from 'react'
import {
  Lock,
  Unlock,
  FileText,
  Phone,
  ShieldCheck,
  Download,
  CheckCircle2,
  Check,
  ArrowUpRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Property } from '@/lib/data'
import { useAuth } from '@/lib/use-auth'
import { useLanguage } from '@/lib/i18n'
import { cn } from '@/lib/utils'

export type UnlockTier = 'basic' | 'full'

const TIER_PRICE: Record<UnlockTier, number> = {
  basic: 300,
  full: 500,
}

export function LockedDocuments({
  property,
  onTierChange,
}: {
  property: Property
  onTierChange?: (tier: UnlockTier | undefined) => void
}) {
  const { isAuthenticated, openAuthModal } = useAuth()
  const { t } = useLanguage()
  const [selectedTier, setSelectedTier] = useState<UnlockTier>('full')
  const [unlockedTiers, setUnlockedTiers] = useState<Record<string, UnlockTier>>({})

  const activeTier = isAuthenticated ? unlockedTiers[property.id] : undefined
  const owner = property.owner
  const displayPhone = property.ownerPhone || '+880 1711 234 482'

  function unlockWithTier(tier: UnlockTier) {
    setUnlockedTiers((prev) => ({ ...prev, [property.id]: tier }))
    onTierChange?.(tier)
  }

  function handlePayToUnlock(tier: UnlockTier = selectedTier) {
    if (!isAuthenticated) {
      openAuthModal({
        reason: t.auth.reasonPayUnlock,
        onSuccess: () => unlockWithTier(tier),
      })
      return
    }
    unlockWithTier(tier)
  }

  function isDocUnlocked(index: number) {
    if (!activeTier) return false
    if (activeTier === 'full') return true
    return index < 2
  }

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
            activeTier ? 'bg-secondary text-primary' : 'bg-amber-100/80 text-amber-600',
          )}
        >
          {activeTier ? (
            <Unlock className="size-5" aria-hidden="true" />
          ) : (
            <Lock className="size-5" aria-hidden="true" />
          )}
        </span>
        <div className="flex flex-col gap-1">
          <h2 id="unlock-card-title" className="text-balance text-base font-bold leading-snug text-foreground">
            {t.locked.overlayTitle}
          </h2>
          <p className="text-xs text-muted-foreground">
            {activeTier
              ? activeTier === 'full'
                ? t.locked.unlockedFullBadge
                : t.locked.unlockedBasicBadge
              : t.details.planSubtitle}
          </p>
        </div>
      </div>

      {!activeTier ? (
        <div className="flex flex-col gap-3.5 p-5">
          {(['basic', 'full'] as const).map((tier) => {
            const plan = t.locked.plans[tier]
            const features = tier === 'basic' ? t.details.basicFeatures : t.details.fullFeatures
            const selected = selectedTier === tier

            return (
              <button
                key={tier}
                type="button"
                onClick={() => setSelectedTier(tier)}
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
                        tier === 'full'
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
            onClick={() => handlePayToUnlock(selectedTier)}
          >
            <Lock className="size-4" aria-hidden="true" />
            {t.locked.plans[selectedTier].cta}
          </Button>

          <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-foreground">
            <ShieldCheck className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span>{t.details.securePaymentNote}</span>
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4 p-5">
          <div className="flex items-start gap-2 rounded-xl border border-primary/20 bg-secondary/50 p-3 text-xs text-secondary-foreground">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <span>{t.locked.simulatedBanner(TIER_PRICE[activeTier])}</span>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-primary/20 bg-emerald-50/40 p-3.5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Phone className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs text-muted-foreground">{owner}</p>
              <a
                href={`tel:${displayPhone.replace(/\s+/g, '')}`}
                className="font-mono text-base font-bold text-foreground hover:text-primary"
              >
                {displayPhone}
              </a>
            </div>
          </div>

          <ul className="flex flex-col gap-2">
            {t.locked.docs.map((doc, idx) => {
              const docOpen = isDocUnlocked(idx)
              return (
                <li
                  key={doc}
                  className={cn(
                    'flex items-center gap-3 rounded-xl border p-3',
                    docOpen ? 'bg-card' : 'bg-muted/40 opacity-80',
                  )}
                >
                  {docOpen ? (
                    <FileText className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  ) : (
                    <Lock className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-foreground">{doc}</p>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      {docOpen ? t.locked.pdfMeta(property.dag) : t.locked.lockedDocTag}
                    </p>
                  </div>
                  {docOpen ? (
                    <Button variant="outline" size="xs" type="button" onClick={(e) => e.preventDefault()}>
                      <Download className="size-3" aria-hidden="true" />
                      {t.locked.downloadPdf}
                    </Button>
                  ) : (
                    <Button variant="secondary" size="xs" type="button" onClick={() => handlePayToUnlock('full')}>
                      <ArrowUpRight className="size-3" aria-hidden="true" />
                    </Button>
                  )}
                </li>
              )
            })}
          </ul>

          {activeTier === 'basic' && (
            <div className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950">
              <p>{t.locked.upgradeBanner}</p>
              <Button size="sm" className="w-full" onClick={() => handlePayToUnlock('full')}>
                {t.locked.upgradeBtn}
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
