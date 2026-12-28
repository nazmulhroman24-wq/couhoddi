'use client'

import { useState } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { toBanglaDigits, useLanguage } from '@/lib/i18n'

export function ImageGallery({ images, title }: { images: string[]; title: string }) {
  const { lang, t } = useLanguage()
  const safeImages = images.length > 0 ? images : ['/placeholder.svg']
  const [index, setIndex] = useState(0)
  const go = (d: number) => setIndex((i) => (i + d + safeImages.length) % safeImages.length)

  return (
    <section aria-label={t.gallery.aria} className="flex flex-col gap-3">
      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-border/70 bg-muted shadow-xs">
        <Image
          key={safeImages[index]}
          src={safeImages[index]}
          alt={`${title} — ${t.gallery.photoOf(index + 1, safeImages.length)}`}
          fill
          priority
          sizes="(min-width: 1024px) 66vw, 100vw"
          className="animate-in fade-in object-cover duration-300"
        />
        {safeImages.length > 1 && (
          <div className="absolute inset-x-3 top-1/2 flex -translate-y-1/2 justify-between sm:inset-x-4">
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label={t.gallery.prev}
              className="flex size-9 items-center justify-center rounded-full border border-border/60 bg-card/95 text-foreground shadow-md backdrop-blur-xs transition-transform hover:scale-105 hover:bg-card"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label={t.gallery.next}
              className="flex size-9 items-center justify-center rounded-full border border-border/60 bg-card/95 text-foreground shadow-md backdrop-blur-xs transition-transform hover:scale-105 hover:bg-card"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        )}
        <span
          className="absolute right-3 bottom-3 rounded-full bg-slate-900/75 px-2.5 py-1 font-mono text-xs font-medium text-white backdrop-blur-xs"
          aria-live="polite"
        >
          {lang === 'bn'
            ? `${toBanglaDigits(index + 1)} / ${toBanglaDigits(safeImages.length)}`
            : `${index + 1} / ${safeImages.length}`}
        </span>
      </div>

      {safeImages.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {safeImages.map((src, i) => (
            <button
              key={src + i}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={t.gallery.showPhoto(i + 1)}
              aria-current={i === index}
              className={cn(
                'relative aspect-[4/3] w-20 shrink-0 overflow-hidden rounded-xl border-2 transition-all sm:w-28',
                i === index
                  ? 'border-primary ring-2 ring-primary/20'
                  : 'border-transparent opacity-70 hover:opacity-100',
              )}
            >
              <Image src={src} alt="" fill sizes="112px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
