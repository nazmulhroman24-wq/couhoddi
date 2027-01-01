'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  Home,
  FileSearch,
  PlusSquare,
  ShieldCheck,
  Landmark,
  LogOut,
  TriangleAlert,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/use-auth'
import { useLanguage } from '@/lib/i18n'
import { AuthModal } from '@/components/auth/auth-modal'

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, isAuthenticated, openAuthModal, signOut } = useAuth()
  const { lang, setLang, t } = useLanguage()

  const isAdmin = user?.role === 'admin'
  const displayName = user?.name ?? ''
  const displayInitials = user?.initials ?? ''

  const navItems: {
    id: 'listings' | 'details' | 'seller' | 'admin'
    href: string
    label: string
    icon: typeof Home
    active: boolean
    requiresAuth?: boolean
  }[] = [
    {
      id: 'listings',
      href: '/',
      label: t.nav.listings,
      icon: Home,
      active: pathname === '/',
    },
    ...(pathname.startsWith('/listings/')
      ? [
          {
            id: 'details' as const,
            href: pathname,
            label: t.nav.details,
            icon: FileSearch,
            active: true,
          },
        ]
      : []),
    {
      id: 'seller',
      href: '/sell',
      label: t.nav.seller,
      icon: PlusSquare,
      active: pathname === '/sell',
      requiresAuth: true,
    },
    ...(isAdmin
      ? [
          {
            id: 'admin' as const,
            href: '/admin',
            label: t.nav.admin,
            icon: ShieldCheck,
            active: pathname === '/admin',
          },
        ]
      : []),
  ]

  const footerColumns = [
    {
      title: t.footer.columns.platform,
      links: [
        { label: t.footer.links.listings, href: '/' },
        { label: t.footer.links.sell, href: '/sell' },
        { label: t.footer.links.pricing, href: '/pricing' },
      ],
    },
    {
      title: t.footer.columns.support,
      links: [
        { label: t.footer.links.faq, href: '/faq' },
        { label: t.footer.links.contact, href: '/contact' },
        { label: t.footer.links.refund, href: '/refund-policy' },
      ],
    },
    {
      title: t.footer.columns.legal,
      links: [
        { label: t.footer.links.terms, href: '/terms' },
        { label: t.footer.links.privacy, href: '/privacy' },
        { label: t.footer.links.disclaimer, href: '/disclaimer' },
      ],
    },
  ]

  function handleSellClick(e: React.MouseEvent<HTMLElement>) {
    if (!isAuthenticated) {
      e.preventDefault()
      openAuthModal({
        reason: t.auth.reasonPostListing,
        onSuccess: () => router.push('/sell'),
      })
    }
  }

  async function handleSignOut() {
    await signOut()
    if (pathname === '/admin' || pathname === '/sell') {
      router.push('/')
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 md:px-6">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 rounded-md focus-visible:outline-2"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/25">
              <Landmark className="size-5" aria-hidden="true" />
            </span>
            <span className="flex flex-col items-start leading-tight">
              <span className="text-base font-bold tracking-tight text-foreground">{t.brand}</span>
              <span className="hidden text-[11px] text-muted-foreground sm:inline">{t.tagline}</span>
            </span>
          </Link>

          <nav aria-label={t.header.navAria} className="hidden lg:block">
            <ul className="flex items-center gap-1.5">
              {navItems.map(({ id, href, label, icon: Icon, active, requiresAuth }) => (
                <li key={id}>
                  <Link
                    href={href}
                    onClick={requiresAuth ? handleSellClick : undefined}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium transition-all',
                      active
                        ? 'bg-secondary text-primary shadow-xs ring-1 ring-primary/15'
                        : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
                    )}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <div
              role="group"
              aria-label={t.header.switchLangAria}
              className="flex items-center rounded-lg border bg-muted/60 p-0.5 text-xs font-medium"
            >
              <button
                type="button"
                onClick={() => setLang('bn')}
                aria-pressed={lang === 'bn'}
                className={cn(
                  'rounded-md px-2.5 py-1 transition-all',
                  lang === 'bn'
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                aria-pressed={lang === 'en'}
                className={cn(
                  'rounded-md px-2.5 py-1 transition-all',
                  lang === 'en'
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                EN
              </button>
            </div>

            {user ? (
              <div className="flex items-center gap-1.5">
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="hidden items-center gap-1 rounded-full border border-amber-300/80 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 md:inline-flex"
                  >
                    <ShieldCheck className="size-3" aria-hidden="true" />
                    {t.nav.admin}
                  </Link>
                )}
                <div className="flex items-center gap-2 rounded-full border bg-muted/50 py-1 pr-2.5 pl-1">
                  {user.photoURL ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={user.photoURL}
                      alt={displayName}
                      referrerPolicy="no-referrer"
                      className="size-6 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex size-6 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                      {displayInitials}
                    </span>
                  )}
                  <span className="hidden max-w-28 truncate text-xs font-medium text-foreground sm:inline">
                    {displayName}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSignOut}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <LogOut className="size-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{t.header.signOut}</span>
                </Button>
              </div>
            ) : (
              <Button variant="outline" size="sm" className="h-9 px-3.5" onClick={() => openAuthModal()}>
                {t.header.signIn}
              </Button>
            )}
            <Button
              size="sm"
              className="hidden h-9 px-4 font-semibold shadow-sm shadow-primary/20 md:inline-flex"
              render={<Link href="/sell" onClick={handleSellClick} />}
              nativeButton={false}
            >
              {t.header.postListing}
            </Button>
          </div>
        </div>

        <nav aria-label={t.header.navAria} className="mx-auto max-w-7xl border-t border-border/50 px-2 lg:hidden">
          <ul className="flex gap-1 overflow-x-auto py-1.5">
            {navItems.map(({ id, href, label, icon: Icon, active, requiresAuth }) => (
              <li key={id}>
                <Link
                  href={href}
                  onClick={requiresAuth ? handleSellClick : undefined}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    active
                      ? 'bg-secondary text-primary'
                      : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-auto border-t border-slate-800/80 bg-[#0b1220] text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-12 md:px-6 md:py-16">
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-[1.55fr_1fr_1fr_1fr] lg:gap-8">
            <div className="col-span-2 max-w-md sm:col-span-3 lg:col-span-1 lg:pr-6">
              <p className="text-xl font-bold tracking-tight text-white">{t.brand}</p>
              <p className="mt-3 text-sm leading-7 text-slate-400">{t.footer.description}</p>
            </div>

            {footerColumns.map((column) => (
              <nav key={column.title} aria-label={column.title} className="flex flex-col gap-3.5">
                <p className="text-sm font-semibold text-white">{column.title}</p>
                <ul className="flex flex-col gap-3">
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="text-sm text-slate-400 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>

          <div className="mt-10 flex flex-col gap-4 border-t border-slate-800 pt-6 lg:mt-12 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
            <p className="shrink-0 text-sm text-slate-400">{t.footer.copyright}</p>
            <div className="flex max-w-2xl items-start gap-2.5 rounded-xl border border-amber-400/25 bg-amber-400/10 px-4 py-3 text-xs leading-relaxed text-amber-100/90 sm:text-sm">
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-400" aria-hidden="true" />
              <p>
                <strong className="font-semibold text-amber-300">{t.footer.disclaimerLabel}</strong>{' '}
                {t.footer.disclaimer}
              </p>
            </div>
          </div>
        </div>
      </footer>

      <AuthModal />
    </div>
  )
}
