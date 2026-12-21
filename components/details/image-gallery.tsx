'use client'

import { useState } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useLanguage } from '@/lib/i18n'

export function ImageGallery({ images, title }: { images: string[]; title: string }) {
  const { t } = useLanguage()
  const [index, setIndex] = useState(0)
  const go = (d: number) => setIndex((i) => (i + d + images.length) % images.length)

  return (
    <section aria-label={t.gallery.aria} className="flex flex-col gap-3">
      <div className="relative aspect-[16/9] overflow-hidden rounded-lg bg-muted md:aspect-[21/9]">
        <Image
          key={images[index]}
          src={images[index] || '/placeholder.svg'}
          alt={`${title} — ${t.gallery.photoOf(index + 1, images.length)}`}
          fill
          priority
          sizes="(min-width: 1280px) 1280px, 100vw"
          className="animate-in fade-in object-cover duration-300"
        />
        <div className="absolute inset-x-3 top-1/2 flex -translate-y-1/2 justify-between">
          <Button variant="secondary" size="icon" className="rounded-full bg-card/90 shadow-sm" onClick={() => go(-1)} aria-label={t.gallery.prev}>
            <ChevronLeft aria-hidden="true" />
          </Button>
          <Button variant="secondary" size="icon" className="rounded-full bg-card/90 shadow-sm" onClick={() => go(1)} aria-label={t.gallery.next}>
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
        <span className="absolute right-3 bottom-3 rounded-md bg-foreground/80 px-2 py-1 text-xs text-background" aria-live="polite">
          {t.gallery.photoOf(index + 1, images.length)}
        </span>
      </div>
      <div className="flex gap-3">
        {images.map((src, i) => (
          <button
            key={src + i}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={t.gallery.showPhoto(i + 1)}
            aria-current={i === index}
            className={cn(
              'relative aspect-[4/3] w-24 overflow-hidden rounded-md border-2 transition-opacity md:w-32',
              i === index ? 'border-primary' : 'border-transparent opacity-70 hover:opacity-100',
            )}
          >
            <Image src={src || '/placeholder.svg'} alt="" fill sizes="128px" className="object-cover" />
          </button>
        ))}
      </div>
    </section>
  )
}
