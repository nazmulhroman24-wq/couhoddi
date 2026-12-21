'use client'

import { ArrowLeft, BadgeCheck, MapPin, Ruler, User, KeyRound, Banknote, Layers } from 'lucide-react'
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
import { LockedDocuments } from '@/components/details/locked-documents'

export function PropertyDetailsView({ property, onBack }: { property: Property; onBack: () => void }) {
  const { isAuthenticated, openAuthModal } = useAuth()
  const { lang, t } = useLanguage()

  const title = property.title
  const mouza = property.mouza
  const owner = property.owner
  const possession = getPossessionLabel(property.possession, lang)
  const landType = property.landType
  const district = getDistrictLabel(property.district, lang)
  const upazila = getUpazilaLabel(property.upazila, lang)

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

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 md:px-6 md:py-10">
      <Button variant="ghost" size="sm" className="w-fit" onClick={onBack}>
        <ArrowLeft aria-hidden="true" />
        {t.details.back}
      </Button>

      <ImageGallery images={property.images} title={title} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {property.verified ? (
                <Badge className="h-6 gap-1 bg-secondary px-2 text-secondary-foreground">
                  <BadgeCheck aria-hidden="true" />
                  {t.details.verifiedBadge}
                </Badge>
              ) : (
                <Badge className="h-6 bg-warning px-2 text-warning-foreground">{t.details.pendingBadge}</Badge>
              )}
              <span className="font-mono text-xs text-muted-foreground">{property.id}</span>
            </div>
            <h1 className="text-balance text-2xl font-semibold tracking-tight md:text-3xl">{title}</h1>
            <p className="flex items-center gap-1.5 text-muted-foreground">
              <MapPin className="size-4" aria-hidden="true" />
              {district}, {upazila} · {t.details.mouzaLabel} {mouza}
            </p>
          </div>

          <section aria-labelledby="facts-heading" className="rounded-lg border bg-card">
            <h2 id="facts-heading" className="border-b px-5 py-4 font-semibold">
              {t.details.factsHeading}
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
              {facts.map(({ icon: Icon, label, value, sub }) => (
                <div key={label} className="flex gap-3 border-b p-5 sm:[&:nth-last-child(-n+2)]:border-b-0 md:[&:nth-last-child(-n+3)]:border-b-0">
                  <Icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="font-medium">{value}</dd>
                    <dd className="text-xs text-muted-foreground">{sub}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </section>

          {property.description && (
            <section aria-labelledby="desc-heading" className="rounded-lg border bg-card p-5">
              <h2 id="desc-heading" className="font-semibold">
                {t.details.descriptionHeading}
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {property.description}
              </p>
            </section>
          )}

          <section aria-labelledby="map-heading" className="flex flex-col gap-3">
            <h2 id="map-heading" className="font-semibold">
              {t.details.mapHeading}
            </h2>
            <div className="relative flex aspect-[16/7] items-center justify-center overflow-hidden rounded-lg border bg-muted bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:32px_32px]">
              <div className="flex flex-col items-center gap-2 text-center">
                <span className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md">
                  <MapPin className="size-6" aria-hidden="true" />
                </span>
                <p className="rounded-md bg-card px-3 py-1.5 text-sm font-medium shadow-sm">
                  {t.details.mapLabel(mouza)}
                </p>
                <p className="text-xs text-muted-foreground">{t.details.mapPlaceholder}</p>
              </div>
            </div>
          </section>
        </div>

        <aside className="flex flex-col gap-4">
          <div className="flex flex-col gap-4 rounded-lg border bg-card p-5 lg:sticky lg:top-32">
            <div>
              <p className="text-xs text-muted-foreground">{t.details.askingPrice}</p>
              <p className="text-3xl font-semibold tracking-tight">{formatBDTLoc(property.price, lang)}</p>
            </div>
            <dl className="grid grid-cols-2 gap-3 rounded-md bg-muted p-3 font-mono text-xs">
              <div>
                <dt className="text-muted-foreground">{t.details.dagNo}</dt>
                <dd className="text-sm font-medium">{property.dag}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{t.details.khatianNo}</dt>
                <dd className="text-sm font-medium">{property.khatian}</dd>
              </div>
            </dl>
            <Button size="lg" className="w-full" onClick={handleUnlockClick}>
              {t.details.unlockBtn}
            </Button>
          </div>
        </aside>
      </div>

      <LockedDocuments property={property} />
    </div>
  )
}
