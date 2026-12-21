'use client'

import { useState } from 'react'
import { Lock, Unlock, FileText, Phone, ShieldCheck, Download, CheckCircle2, ArrowUpRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import type { Property } from '@/lib/data'
import { useAuth } from '@/lib/use-auth'
import { useLanguage } from '@/lib/i18n'
import { cn } from '@/lib/utils'

type UnlockTier = 'basic' | 'full'

const TIER_PRICE: Record<UnlockTier, number> = {
  basic: 300,
  full: 500,
}

export function LockedDocuments({ property }: { property: Property }) {
  const { isAuthenticated, openAuthModal } = useAuth()
  const { lang, t } = useLanguage()
  const [selectedTier, setSelectedTier] = useState<UnlockTier>('full')
  const [unlockedTiers, setUnlockedTiers] = useState<Record<string, UnlockTier>>({})

  const activeTier = isAuthenticated ? unlockedTiers[property.id] : undefined
  const isPhoneUnlocked = activeTier === 'basic' || activeTier === 'full'
  const isFullUnlocked = activeTier === 'full'
  const owner = property.owner

  function unlockWithTier(tier: UnlockTier) {
    setUnlockedTiers((prev) => ({ ...prev, [property.id]: tier }))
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
    return index < 2 // Basic (300 BDT) unlocks Khatian & Dag map
  }

  return (
    <section aria-labelledby="locked-heading" className="scroll-mt-32 overflow-hidden rounded-lg border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b px-5 py-4">
        <h2 id="locked-heading" className="font-semibold">
          {t.locked.heading}
        </h2>
        {activeTier ? (
          <span className="flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">
            <Unlock className="size-3.5 text-primary" aria-hidden="true" />
            {activeTier === 'full' ? t.locked.unlockedFullBadge : t.locked.unlockedBasicBadge}
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="size-3.5" aria-hidden="true" />
            {t.locked.locked}
          </span>
        )}
      </div>

      {activeTier && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-secondary/50 px-5 py-3 text-xs text-secondary-foreground">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0 text-primary" aria-hidden="true" />
            <span>{t.locked.simulatedBanner(TIER_PRICE[activeTier])}</span>
          </div>
          {activeTier === 'basic' && (
            <Button size="xs" onClick={() => handlePayToUnlock('full')}>
              {t.locked.upgradeBtn}
              <ArrowUpRight className="size-3" aria-hidden="true" />
            </Button>
          )}
        </div>
      )}

      <div className="relative">
        <div
          aria-hidden={!activeTier}
          className={cn(
            'grid gap-4 p-5 md:grid-cols-2',
            !activeTier && 'pointer-events-none absolute inset-0 overflow-hidden blur-[6px] select-none',
          )}
        >
          <div className="flex items-center gap-3 rounded-md border p-4">
            <Phone className="size-5 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <p className="text-xs text-muted-foreground">{owner}</p>
              <p className="font-mono text-lg">
                {isPhoneUnlocked ? '+880 1711 234 482' : '+880 17•• ••• 482'}
              </p>
            </div>
          </div>

          {t.locked.docs.map((doc, idx) => {
            const docOpen = isDocUnlocked(idx)
            return (
              <div
                key={doc}
                className={cn(
                  'flex items-center gap-3 rounded-md border p-4',
                  activeTier && !docOpen && 'bg-muted/40 opacity-85',
                )}
              >
                {docOpen || !activeTier ? (
                  <FileText className="size-5 shrink-0 text-primary" aria-hidden="true" />
                ) : (
                  <Lock className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{doc}</p>
                  <p className="font-mono text-xs text-muted-foreground">
                    {activeTier && !docOpen ? t.locked.lockedDocTag : t.locked.pdfMeta(property.dag)}
                  </p>
                </div>
                {docOpen && (
                  <Button variant="outline" size="xs" type="button" onClick={(e) => e.preventDefault()}>
                    <Download className="size-3" aria-hidden="true" />
                    {t.locked.downloadPdf}
                  </Button>
                )}
                {activeTier && !docOpen && (
                  <Button variant="secondary" size="xs" type="button" onClick={() => handlePayToUnlock('full')}>
                    {t.locked.upgradeBtn}
                  </Button>
                )}
              </div>
            )
          })}
        </div>

        {!activeTier && (
          <div className="relative flex items-center justify-center bg-card/75 px-4 py-8 backdrop-blur-[1px] sm:py-10">
            <div className="flex w-full max-w-xl flex-col items-center gap-4 rounded-xl border bg-card p-5 text-center shadow-lg sm:p-6">
              <span className="flex size-11 items-center justify-center rounded-full bg-secondary text-primary">
                <Lock className="size-5" aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-1">
                <p className="text-pretty font-semibold leading-snug">{t.locked.overlayTitle}</p>
                <p className="text-xs text-muted-foreground">{t.locked.selectPlanLabel}</p>
              </div>

              <div className="grid w-full gap-3 sm:grid-cols-2">
                {(['basic', 'full'] as const).map((tier) => {
                  const plan = t.locked.plans[tier]
                  const selected = selectedTier === tier
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setSelectedTier(tier)}
                      aria-pressed={selected}
                      className={cn(
                        'flex flex-col items-start gap-2 rounded-lg border p-3.5 text-left transition-all',
                        selected
                          ? 'border-primary bg-secondary/40 ring-2 ring-primary/30'
                          : 'border-border bg-background hover:border-primary/50',
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-sm font-semibold">{plan.title}</span>
                        <Badge
                          className={cn(
                            'h-5 px-1.5 text-[10px]',
                            tier === 'full'
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-muted text-muted-foreground',
                          )}
                        >
                          {plan.badge}
                        </Badge>
                      </div>
                      <p className="text-xl font-bold tracking-tight text-primary">
                        {plan.priceLabel}
                      </p>
                      <p className="text-xs leading-relaxed text-muted-foreground">{plan.desc}</p>
                    </button>
                  )
                })}
              </div>

              <Button
                size="lg"
                className="h-11 w-full text-sm sm:text-base"
                onClick={() => handlePayToUnlock(selectedTier)}
              >
                {t.locked.plans[selectedTier].cta}
              </Button>

              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />
                {isAuthenticated ? t.locked.trustSignedIn : t.locked.trustSignedOut}
              </p>
            </div>
          </div>
        )}
      </div>

      {activeTier === 'basic' && !isFullUnlocked && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-muted/40 px-5 py-3 text-xs text-muted-foreground">
          <span>{t.locked.upgradeBanner}</span>
          <Button variant="outline" size="xs" onClick={() => handlePayToUnlock('full')}>
            {t.locked.upgradeBtn}
          </Button>
        </div>
      )}
    </section>
  )
}
