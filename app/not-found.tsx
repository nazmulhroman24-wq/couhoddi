'use client'

import Link from 'next/link'
import { FileSearch, Home } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useLanguage } from '@/lib/i18n'

export default function NotFound() {
  const { t } = useLanguage()

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 px-4 py-24 text-center">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-secondary text-primary">
        <FileSearch className="size-8" aria-hidden="true" />
      </span>
      <p className="font-mono text-sm font-bold tracking-widest text-primary">
        {t.notFound.code}
      </p>
      <h1 className="text-balance text-2xl font-bold tracking-tight text-foreground md:text-3xl">
        {t.notFound.title}
      </h1>
      <p className="text-pretty text-sm leading-relaxed text-muted-foreground md:text-base">
        {t.notFound.desc}
      </p>
      <Button
        size="lg"
        className="mt-2 h-11 rounded-xl px-6 font-semibold shadow-sm shadow-primary/25"
        render={<Link href="/" />}
        nativeButton={false}
      >
        <Home className="size-4" aria-hidden="true" />
        {t.notFound.homeBtn}
      </Button>
    </div>
  )
}
