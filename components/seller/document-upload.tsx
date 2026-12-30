'use client'

import { useRef, useState } from 'react'
import { Upload, FileText, X, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { formatBytesLoc, useLanguage } from '@/lib/i18n'

type DocItem = { id: string; file: File }

const MAX_BYTES = 25 * 1024 * 1024

export function DocumentUpload({ onChange }: { onChange: (files: File[]) => void }) {
  const { lang, t } = useLanguage()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')
  const [files, setFiles] = useState<DocItem[]>([])

  function addFiles(list: FileList | null) {
    if (!list) return
    const accepted: DocItem[] = []
    let rejected = 0
    for (const f of Array.from(list)) {
      // Some systems report PDFs with an empty / octet-stream MIME type, so fall
      // back to the file extension when the MIME type is not specific.
      const isPdf =
        f.type === 'application/pdf' ||
        ((!f.type || f.type === 'application/octet-stream') && /\.pdf$/i.test(f.name))
      if (!isPdf || f.size > MAX_BYTES) rejected++
      else accepted.push({ id: `${f.name}-${Date.now()}-${Math.random()}`, file: f })
    }
    setError(rejected ? t.upload.skippedErr(rejected) : '')
    if (accepted.length > 0) {
      const next = [...files, ...accepted]
      setFiles(next)
      onChange(next.map((d) => d.file))
    }
  }

  function removeFile(id: string) {
    const next = files.filter((d) => d.id !== id)
    setFiles(next)
    onChange(next.map((d) => d.file))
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
          addFiles(e.dataTransfer.files)
        }}
        className={cn(
          'flex flex-col items-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors',
          dragging ? 'border-primary bg-secondary' : 'border-input bg-muted/40',
        )}
      >
        <span className="flex size-12 items-center justify-center rounded-full bg-card text-primary shadow-sm">
          <Upload className="size-5" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1">
          <p className="font-medium">{t.upload.dropTitle}</p>
          <p className="text-sm text-muted-foreground">{t.upload.dropHint}</p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
          {t.upload.browse}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          multiple
          className="sr-only"
          aria-label={t.upload.ariaInput}
          onChange={(e) => {
            addFiles(e.target.files)
            e.target.value = ''
          }}
        />
      </div>

      <p className="flex items-start gap-2 rounded-md border border-warning-foreground/15 bg-warning/70 px-3 py-2 text-xs text-warning-foreground">
        <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>{t.upload.legalNote}</span>
      </p>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {files.length > 0 && (
        <ul className="flex flex-col gap-2" aria-label={t.upload.listAria}>
          {files.map((f) => (
            <li key={f.id} className="flex items-center gap-3 rounded-md border bg-card p-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-secondary text-primary">
                <FileText className="size-4" aria-hidden="true" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col">
                <p className="truncate text-sm font-medium">{f.file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatBytesLoc(f.file.size, lang)} · <span className="text-primary">{t.upload.selected}</span>
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t.upload.removeAria(f.file.name)}
                onClick={() => removeFile(f.id)}
              >
                <X aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
