'use client'

import { useState } from 'react'
import {
  BadgeCheck,
  MapPin,
  Ruler,
  User,
  KeyRound,
  Banknote,
  Layers,
  Home,
  ChevronRight,
  FileText,
  PhoneCall,
  Clock,
  ShieldCheck,
  ExternalLink,
  Lock,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import type { Property } from '@/lib/data'
import { useAuth } from '@/lib/use-auth'
import {
  formatBDTLoc,
  formatLakhLoc,
  formatSizeLoc,
  getDistrictLabel,
  getPossessionLabel,
  getUpazilaLabel,
  useLanguage,
} from '@/lib/i18n'
import { ImageGallery } from '@/components/details/image-gallery'
import {
  LockedDocuments,
  type UnlockInfo,
  type UnlockTier,
} from '@/components/details/locked-documents'

export function PropertyDetailsView({ property, onBack }: { property: Property; onBack: () => void }) {
  const { isAuthenticated, openAuthModal } = useAuth()
  const { lang, t } = useLanguage()
  const [unlockedMap, setUnlockedMap] = useState<
    Record<string, { tier: UnlockTier; info?: UnlockInfo } | undefined>
  >({})
  const unlockedInfo = unlockedMap[property.id]
  const visiblePhone = unlockedInfo?.info?.ownerPhone?.trim() ?? ''
  const visibleDag = unlockedInfo?.info?.dagNo?.trim() ?? ''
  const visibleKhatian = unlockedInfo?.info?.khatianNo?.trim() ?? ''
  const landIdsUnlocked = Boolean(unlockedInfo)

  const title = property.title
  const mouza = property.mouza
  const owner = property.owner
  const possession = getPossessionLabel(property.possession, lang)
  const landType = property.landType
  const district = getDistrictLabel(property.district, lang)
  const upazila = getUpazilaLabel(property.upazila, lang)

  const mapsHref =
    property.mapsLink ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${property.mouza}, ${property.upazila}, ${property.district}, Bangladesh`,
    )}`

  function scrollToLockedDocs() {
    document.getElementById('locked-heading')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function handleUnlockClick() {
    if (!isAuthenticated) {
      openAuthModal({
        reason: t.auth.reasonUnlockDocs,
        onSuccess: scrollToLockedDocs,
      })
      return
    }
    scrollToLockedDocs()
  }

  const facts = [
    { icon: Banknote, label: t.details.price, value: formatBDTLoc(property.price, lang), sub: formatLakhLoc(property.price, lang) },
    { icon: Ruler, label: t.details.landSize, value: formatSizeLoc(property.sizeShatak, lang), sub: t.details.decimalSub(property.sizeShatak) },
    { icon: User, label: t.details.owner, value: owner, sub: t.details.ownerSub },
    { icon: KeyRound, label: t.details.possession, value: possession, sub: t.details.possessionSub },
    { icon: Layers, label: t.details.landType, value: landType, sub: t.details.landTypeSub },
    { icon: MapPin, label: t.details.mouza, value: mouza, sub: `${upazila}, ${district}` },
  ]

  const isPhoneVisible = Boolean(isAuthenticated && unlockedInfo)

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-5 md:px-6 md:py-8">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground sm:text-sm">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-md font-medium text-muted-foreground transition-colors hover:text-primary"
        >
          <Home className="size-3.5" aria-hidden="true" />
          {t.nav.listings}
        </button>
        <ChevronRight className="size-3.5 text-muted-foreground/60" aria-hidden="true" />
        <span className="truncate font-semibold text-foreground">{title}</span>
      </nav>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px] xl:grid-cols-[1fr_385px]">
        <div className="flex min-w-0 flex-col gap-5">
          <ImageGallery images={property.images} title={title} />

          <section className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-card p-5 shadow-xs sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              {property.verified ? (
                <Badge className="h-6 gap-1 rounded-full bg-secondary px-2.5 text-xs font-semibold text-primary">
                  <BadgeCheck className="size-3.5" aria-hidden="true" />
                  {t.details.verifiedBadge}
                </Badge>
              ) : (
                <Badge className="h-6 rounded-full bg-warning px-2.5 text-xs font-semibold text-warning-foreground">
                  {t.details.pendingBadge}
                </Badge>
              )}
              <span className="rounded-full border bg-muted/60 px-2.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
                {property.id}
              </span>
            </div>
            <h1 className="text-balance text-2xl font-bold tracking-tight text-foreground md:text-3xl">
              {title}
            </h1>
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="size-4 shrink-0 text-primary" aria-hidden="true" />
              <span>
                {district}, {upazila} · {t.details.mouzaLabel} {mouza}
              </span>
            </p>
          </section>

          <section aria-labelledby="facts-heading" className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs">
            <h2 id="facts-heading" className="border-b border-border/70 px-5 py-4 text-base font-bold">
              {t.details.factsHeading}
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
              {facts.map(({ icon: Icon, label, value, sub }, idx) => (
                <div
                  key={label}
                  className={`flex gap-3 border-b border-border/60 p-5 ${
                    idx >= 3 ? 'md:border-b-0' : ''
                  } ${idx >= 4 ? 'sm:border-b-0' : ''} last:border-b-0 sm:odd:border-r md:border-r md:[&:nth-child(3n)]:border-r-0`}
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary/70 text-primary">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="font-semibold text-foreground">{value}</dd>
                    <dd className="text-xs text-muted-foreground">{sub}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </section>

          {property.description && (
            <section aria-labelledby="desc-heading" className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs sm:p-6">
              <h2 id="desc-heading" className="flex items-center gap-2 text-base font-bold">
                <FileText className="size-4 text-primary" aria-hidden="true" />
                {t.details.descriptionHeading}
              </h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {property.description}
              </p>
            </section>
          )}

          <section aria-labelledby="map-heading" className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs">
            <h2 id="map-heading" className="flex items-center gap-2 border-b border-border/70 px-5 py-4 text-base font-bold">
              <MapPin className="size-4 text-primary" aria-hidden="true" />
              {t.details.mapHeading}
            </h2>
            <div className="relative flex aspect-[16/7] items-center justify-center overflow-hidden bg-[#edf6f3] bg-[linear-gradient(to_right,rgba(15,138,101,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,138,101,0.08)_1px,transparent_1px)] bg-[size:30px_30px]">
              <div className="flex flex-col items-center gap-2.5 px-4 text-center">
                <span className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 ring-4 ring-primary/15">
                  <MapPin className="size-6" aria-hidden="true" />
                </span>
                <div className="rounded-xl border border-border/80 bg-card/95 px-4 py-2 shadow-sm backdrop-blur-xs">
                  <p className="text-sm font-semibold text-foreground">{t.details.mapLabel(mouza)}</p>
                  <p className="text-[11px] text-muted-foreground">{t.details.mapPlaceholder}</p>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 px-5 py-3 text-xs">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <MapPin className="size-3.5 text-rose-500" aria-hidden="true" />
                {t.details.mapApproxNote}
              </span>
              <a
                href={mapsHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
              >
                {t.details.openInMaps}
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            </div>
          </section>

          <section className="flex flex-col gap-4 rounded-2xl border border-primary/20 bg-gradient-to-br from-emerald-50/75 via-card to-card p-5 shadow-xs sm:p-6">
            <div>
              <p className="text-xs font-medium text-primary">{t.details.askingPrice}</p>
              <p className="text-3xl font-bold tracking-tight text-primary md:text-4xl">
                {formatBDTLoc(property.price, lang)}
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border/80 bg-card px-4 py-3">
                <dt className="text-xs text-muted-foreground">{t.details.dagNo}</dt>
                {landIdsUnlocked && visibleDag ? (
                  <dd className="mt-0.5 font-mono text-base font-bold text-foreground">{visibleDag}</dd>
                ) : (
                  <dd className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                    <Lock className="size-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                    {t.details.lockedValue}
                  </dd>
                )}
              </div>
              <div className="rounded-xl border border-border/80 bg-card px-4 py-3">
                <dt className="text-xs text-muted-foreground">{t.details.khatianNo}</dt>
                {landIdsUnlocked && visibleKhatian ? (
                  <dd className="mt-0.5 font-mono text-base font-bold text-foreground">
                    {visibleKhatian}
                  </dd>
                ) : (
                  <dd className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                    <Lock className="size-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                    {t.details.lockedValue}
                  </dd>
                )}
              </div>
            </dl>
            <Button
              size="lg"
              className="h-11 w-full rounded-xl font-semibold shadow-sm shadow-primary/25"
              onClick={handleUnlockClick}
            >
              <Lock className="size-4" aria-hidden="true" />
              {t.details.unlockBtn}
            </Button>
          </section>
        </div>

        <aside className="flex flex-col gap-5 lg:sticky lg:top-24">
          <LockedDocuments
            key={property.id}
            property={property}
            onTierChange={(tier, info) =>
              setUnlockedMap((prev) => {
                if (!tier) {
                  if (!prev[property.id]) return prev
                  return { ...prev, [property.id]: undefined }
                }
                return { ...prev, [property.id]: { tier, info } }
              })
            }
          />

          <section className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
            <h2 className="flex items-center gap-2 text-sm font-bold text-foreground">
              <PhoneCall className="size-4 text-primary" aria-hidden="true" />
              {t.details.quickContact.title}
            </h2>
            <ul className="mt-4 flex flex-col gap-3.5">
              <li className="flex items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                  <PhoneCall className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] text-muted-foreground">{t.details.quickContact.hotlineLabel}</p>
                  <p className="font-mono text-sm font-semibold text-foreground">
                    {isPhoneVisible
                      ? visiblePhone || t.locked.phoneUnavailable
                      : '+880 1XXX-XXXXXX'}
                  </p>
                </div>
              </li>
              <li className="flex items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <Clock className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] text-muted-foreground">{t.details.quickContact.replyLabel}</p>
                  <p className="text-sm font-semibold text-foreground">{t.details.quickContact.replyValue}</p>
                </div>
              </li>
              <li className="flex items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                  <ShieldCheck className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] text-muted-foreground">{t.details.quickContact.verifyLabel}</p>
                  <p className="text-sm font-semibold text-primary">{t.details.quickContact.verifyValue}</p>
                </div>
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  )
}
