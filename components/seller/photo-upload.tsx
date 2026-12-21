'use client'

import { useEffect, useRef, useState } from 'react'
import { ImagePlus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useLanguage } from '@/lib/i18n'

type PhotoItem = {
  id: string
  file: File
  previewUrl: string
}

const MAX_PHOTOS = 10
const MAX_PHOTO_BYTES = 5 * 1024 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export function PhotoUpload({ onChange }: { onChange: (files: File[]) => void }) {
  const { t } = useLanguage()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')
  const [photos, setPhotos] = useState<PhotoItem[]>([])

  const createdUrlsRef = useRef<string[]>([])

  useEffect(() => {
    const urls = createdUrlsRef.current
    return () => {
      for (const url of urls) {
        URL.revokeObjectURL(url)
      }
    }
  }, [])

  function addPhotos(list: FileList | null) {
    if (!list) return
    const remaining = MAX_PHOTOS - photos.length
    const accepted: PhotoItem[] = []
    let rejected = 0

    for (const file of Array.from(list)) {
      if (
        !ALLOWED_TYPES.includes(file.type) ||
        file.size > MAX_PHOTO_BYTES ||
        accepted.length >= remaining
      ) {
        rejected++
        continue
      }
      const previewUrl = URL.createObjectURL(file)
      createdUrlsRef.current.push(previewUrl)
      accepted.push({
        id: `${file.name}-${Date.now()}-${Math.random()}`,
        file,
        previewUrl,
      })
    }

    setError(rejected ? t.photoUpload.skippedErr(rejected) : '')
    if (accepted.length > 0) {
      const next = [...photos, ...accepted]
      setPhotos(next)
      onChange(next.map((p) => p.file))
    }
  }

  function removePhoto(item: PhotoItem) {
    URL.revokeObjectURL(item.previewUrl)
    createdUrlsRef.current = createdUrlsRef.current.filter((u) => u !== item.previewUrl)
    const next = photos.filter((p) => p.id !== item.id)
    setPhotos(next)
    onChange(next.map((p) => p.file))
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          addPhotos(e.dataTransfer.files)
        }}
        className={cn(
          'flex flex-col items-center gap-3 rounded-lg border-2 border-dashed px-6 py-8 text-center transition-colors',
          dragging ? 'border-primary bg-secondary' : 'border-input bg-muted/50',
        )}
      >
        <span className="flex size-12 items-center justify-center rounded-full bg-card text-primary shadow-sm">
          <ImagePlus className="size-5" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1">
          <p className="font-medium">{t.photoUpload.dropTitle}</p>
          <p className="text-sm text-muted-foreground">{t.photoUpload.dropHint}</p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => inputRef.current?.click()}
            disabled={photos.length >= MAX_PHOTOS}
          >
            {t.photoUpload.browse}
          </Button>
          <span className="text-xs text-muted-foreground">
            {t.photoUpload.countLabel(photos.length)}
          </span>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          aria-label={t.photoUpload.ariaInput}
          onChange={(e) => {
            addPhotos(e.target.files)
            e.target.value = ''
          }}
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {photos.length > 0 && (
        <ul
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4"
          aria-label={t.photoUpload.listAria}
        >
          {photos.map((photo, index) => (
            <li
              key={photo.id}
              className="group relative aspect-[4/3] overflow-hidden rounded-lg border bg-muted"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.previewUrl}
                alt={photo.file.name}
                className="h-full w-full object-cover"
              />
              {index === 0 && (
                <span className="absolute top-2 left-2 rounded-md bg-primary px-2 py-0.5 text-[10px] font-medium text-primary-foreground shadow-xs">
                  {t.photoUpload.coverBadge}
                </span>
              )}
              <Button
                type="button"
                variant="secondary"
                size="icon-xs"
                aria-label={t.photoUpload.removeAria(photo.file.name)}
                onClick={() => removePhoto(photo)}
                className="absolute top-2 right-2 rounded-full bg-card/90 text-foreground shadow-xs hover:bg-destructive hover:text-primary-foreground"
              >
                <X className="size-3" aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
