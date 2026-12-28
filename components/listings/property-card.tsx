'use client'

import Image from 'next/image'
import { BadgeCheck, MapPin, Ruler, ArrowRight, Lock } from 'lucide-react'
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
import { cn } from '@/lib/utils'

export function PropertyCard({
  property,
  onView,
  layout = 'grid',
}: {
  property: Property
  onView: () => void
  layout?: 'grid' | 'list'
}) {
  const { isAuthenticated } = useAuth()
  const { lang, t } = useLanguage()
  const title = property.title
  const mouza = property.mouza
  const district = getDistrictLabel(property.district, lang)
  const upazila = getUpazilaLabel(property.upazila, lang)
  const isList = layout === 'list'

  return (
    <article
      onClick={onView}
      className={cn(
        'group flex h-full cursor-pointer overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg hover:shadow-emerald-950/8',
        isList ? 'flex-col sm:flex-row' : 'flex-col',
      )}
    >
      <div
        className={cn(
          'relative shrink-0 overflow-hidden bg-muted',
          isList ? 'aspect-[4/3] sm:aspect-auto sm:w-64 md:w-72' : 'aspect-[4/3]',
        )}
      >
        <Image
          src={property.images[0] || '/placeholder.svg'}
          alt={`${title} — ${mouza}, ${upazila}`}
          fill
          sizes={isList ? '(min-width: 640px) 288px, 100vw' : '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw'}
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {property.verified && (
          <Badge className="absolute top-3 left-3 h-6 gap-1 rounded-full bg-card/95 px-2.5 text-xs font-semibold text-primary shadow-sm backdrop-blur-xs">
            <BadgeCheck className="size-3.5" aria-hidden="true" />
            {t.card.verified}
          </Badge>
        )}
        <span className="absolute right-3 bottom-3 rounded-md bg-slate-900/80 px-2 py-0.5 font-mono text-[11px] font-medium text-white backdrop-blur-xs">
          {property.id}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className={cn('flex flex-1 flex-col gap-3', isList && 'sm:justify-between')}>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-0.5">
              <p className="text-2xl font-bold tracking-tight text-foreground">
                {formatBDTLoc(property.price, lang)}
              </p>
              <p className="text-xs font-medium text-muted-foreground">
                {formatLakhLoc(property.price, lang)}
              </p>
            </div>

            <h3 className="text-pretty text-base font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
              {title}
            </h3>

            <dl className="flex flex-col gap-1.5 text-sm text-muted-foreground">
              <div className="flex items-start gap-2">
                <dt>
                  <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span className="sr-only">{t.card.locationSr}</span>
                </dt>
                <dd>
                  {district}, {upazila} · {t.card.mouzaLabel} {mouza}
                </dd>
              </div>
              <div className="flex items-center gap-2">
                <dt>
                  <Ruler className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span className="sr-only">{t.card.sizeSr}</span>
                </dt>
                <dd className="font-medium text-foreground/85">
                  {formatSizeLoc(property.sizeShatak, lang)}
                </dd>
              </div>
            </dl>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onView()
            }}
            className="mt-2 flex w-full items-center justify-between border-t border-border/70 pt-3.5 text-sm font-semibold text-primary transition-colors hover:text-primary/80"
          >
            <span className="flex items-center gap-1.5">
              {!isAuthenticated && (
                <Lock className="size-3.5 text-amber-500" aria-hidden="true" />
              )}
              {t.card.viewDetails}
            </span>
            <ArrowRight
              className="size-4 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </article>
  )
}
