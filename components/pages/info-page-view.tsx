'use client'

import Link from 'next/link'
import { ArrowLeft, Mail, ShieldCheck } from 'lucide-react'
import { INFO_PAGES, type InfoSlug } from '@/lib/info-content'
import { useLanguage } from '@/lib/i18n'
import { SUPPORT_EMAIL } from '@/lib/site'
import { Button } from '@/components/ui/button'

export function InfoPageView({ slug }: { slug: InfoSlug }) {
  const { t, lang } = useLanguage()
  const page = INFO_PAGES[slug][lang]
  const isContact = slug === 'contact'

  return (
    <div className="flex flex-col">
      <section className="border-b border-border/60 bg-[radial-gradient(ellipse_75%_65%_at_12%_12%,rgba(16,185,129,0.12),transparent_65%),radial-gradient(ellipse_60%_55%_at_92%_85%,rgba(245,158,11,0.08),transparent_65%),linear-gradient(180deg,#f6fbf9_0%,#ffffff_100%)]">
        <div className="mx-auto w-full max-w-4xl px-4 py-10 md:px-6 md:py-14">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-primary focus-visible:outline-2"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            {t.auth.backToListings}
          </Link>
          <h1 className="mt-5 text-balance text-3xl font-bold tracking-tight text-foreground md:text-4xl">
            {page.title}
          </h1>
          <p className="mt-3 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground md:text-lg">
            {page.intro}
          </p>
        </div>
      </section>

      <section className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 py-8 md:px-6 md:py-12">
        {isContact &&
          (SUPPORT_EMAIL ? (
            <div className="flex flex-col gap-4 rounded-2xl border border-primary/25 bg-secondary/40 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <Mail className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">{t.infoPage.supportEmailLabel}</p>
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="break-all font-mono text-sm font-semibold text-primary hover:underline"
                  >
                    {SUPPORT_EMAIL}
                  </a>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="shrink-0"
                render={<a href={`mailto:${SUPPORT_EMAIL}`} />}
                nativeButton={false}
              >
                {t.infoPage.contactCta}
              </Button>
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-2xl border border-primary/20 bg-secondary/40 p-5 text-sm leading-relaxed text-muted-foreground sm:p-6">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
              <p>{t.infoPage.supportEmailPending}</p>
            </div>
          ))}

        {page.sections.map((section) => (
          <section
            key={section.heading}
            className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs sm:p-6"
          >
            <h2 className="text-base font-bold text-foreground sm:text-lg">{section.heading}</h2>
            {section.paragraphs?.map((paragraph) => (
              <p
                key={paragraph}
                className="mt-3 text-[15px] leading-relaxed text-muted-foreground"
              >
                {paragraph}
              </p>
            ))}
            {section.bullets && (
              <ul className="mt-3 flex list-disc flex-col gap-2 pl-5 text-[15px] leading-relaxed text-muted-foreground marker:text-primary">
                {section.bullets.map((bullet) => (
                  <li key={bullet} className="pl-1">
                    {bullet}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </section>
    </div>
  )
}
