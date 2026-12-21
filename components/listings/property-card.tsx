'use client'

import Image from 'next/image'
import { BadgeCheck, MapPin, Ruler, ArrowRight, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import type { Property } from '@/lib/data'
import { useAuth } from '@/lib/use-auth'
import {
  formatBDTLoc,
  formatLakhLoc,
  formatSizeLoc,
  getDistrictLabel,
  getUpazilaLabel,
  useLanguage,
} from '@/lib/i18n'

export function PropertyCard({ property, onView }: { property: Property; onView: () => void }) {
  const { isAuthenticated } = useAuth()
  const { lang, t } = useLanguage()
  const title = property.title
  const mouza = property.mouza
  const district = getDistrictLabel(property.district, lang)
  const upazila = getUpazilaLabel(property.upazila, lang)

  return (
    <article
      onClick={onView}
      className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-lg border bg-card shadow-xs transition-shadow hover:shadow-md"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <Image
          src={property.images[0] || '/placeholder.svg'}
          alt={`${title} — ${mouza}, ${upazila}`}
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {property.verified && (
          <Badge className="absolute top-3 left-3 h-6 gap-1 bg-card px-2 text-primary shadow-sm">
            <BadgeCheck aria-hidden="true" />
            {t.card.verified}
          </Badge>
        )}
        <span className="absolute right-3 bottom-3 rounded-md bg-foreground/80 px-2 py-1 font-mono text-xs text-background">
          {property.id}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="flex flex-col gap-1">
          <p className="text-2xl font-semibold tracking-tight">
            {formatBDTLoc(property.price, lang)}
          </p>
          <p className="text-xs text-muted-foreground">{formatLakhLoc(property.price, lang)}</p>
        </div>
        <h3 className="text-pretty font-medium leading-snug">{title}</h3>
        <dl className="flex flex-col gap-2 text-sm text-muted-foreground">
          <div className="flex items-start gap-2">
            <dt>
              <MapPin className="mt-0.5 size-4 text-primary" aria-hidden="true" />
              <span className="sr-only">{t.card.locationSr}</span>
            </dt>
            <dd>
              {district}, {upazila} · {t.card.mouzaLabel} {mouza}
            </dd>
          </div>
          <div className="flex items-center gap-2">
            <dt>
              <Ruler className="size-4 text-primary" aria-hidden="true" />
              <span className="sr-only">{t.card.sizeSr}</span>
            </dt>
            <dd>{formatSizeLoc(property.sizeShatak, lang)}</dd>
          </div>
        </dl>
        <Button
          variant="outline"
          className="mt-auto w-full"
          onClick={(e) => {
            e.stopPropagation()
            onView()
          }}
        >
          {!isAuthenticated && <Lock className="size-3.5 text-muted-foreground" aria-hidden="true" />}
          {t.card.viewDetails}
          <ArrowRight aria-hidden="true" />
        </Button>
      </div>
    </article>
  )
}
