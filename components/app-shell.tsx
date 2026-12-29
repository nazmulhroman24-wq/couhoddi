'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  Home,
  FileSearch,
  PlusSquare,
  ShieldCheck,
  Landmark,
  LogOut,
  AlertTriangle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { Property } from '@/lib/data'
import { getApprovedListings } from '@/lib/firestore'
import { listingToProperty } from '@/lib/listing-mapper'
import { useAuth } from '@/lib/use-auth'
import { useLanguage } from '@/lib/i18n'
import { AuthModal } from '@/components/auth/auth-modal'
import { ListingsView } from '@/components/listings/listings-view'
import { PropertyDetailsView } from '@/components/details/property-details-view'
import { AddListingView } from '@/components/seller/add-listing-view'
import { AdminView } from '@/components/admin/admin-view'

type View = 'listings' | 'details' | 'seller' | 'admin'

export function AppShell() {
  const { user, isAuthenticated, openAuthModal, signOut } = useAuth()
  const { lang, setLang, t } = useLanguage()
  const [view, setView] = useState<View>('listings')
  const [listings, setListings] = useState<Property[]>([])
  const [listingsLoading, setListingsLoading] = useState(true)
  const [listingsError, setListingsError] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const loadListings = useCallback(async () => {
    setListingsLoading(true)
    setListingsError(false)
    try {
      const docs = await getApprovedListings()
      setListings(docs.map(listingToProperty))
    } catch (err) {
      console.error('Failed to load approved listings:', err)
      setListingsError(true)
    } finally {
      setListingsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadListings()
  }, [loadListings])

  const selected = listings.find((p) => p.id === selectedId) ?? null
  const isAdmin = user?.role === 'admin'
  const displayName = user?.name ?? ''
  const displayInitials = user?.initials ?? ''

  const allNavItems: { id: View; label: string; icon: typeof Home; adminOnly?: boolean }[] = [
    { id: 'listings', label: t.nav.listings, icon: Home },
    { id: 'details', label: t.nav.details, icon: FileSearch },
    { id: 'seller', label: t.nav.seller, icon: PlusSquare },
    { id: 'admin', label: t.nav.admin, icon: ShieldCheck, adminOnly: true },
  ]
  const navItems = allNavItems.filter((item) => !item.adminOnly || isAdmin)

  function openProperty(id: string) {
    const navigate = () => {
      setSelectedId(id)
      setView('details')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    if (!isAuthenticated) {
      openAuthModal({
        reason: t.auth.reasonViewListing,
        onSuccess: navigate,
      })
      return
    }

    navigate()
  }

  function handleNavChange(id: View) {
    if (id === 'admin' && !isAdmin) return
    if (id === 'details' && !isAuthenticated) {
      openAuthModal({
        reason: t.auth.reasonViewListing,
        onSuccess: () => {
          setSelectedId((current) => current ?? listings[0]?.id ?? null)
          setView('details')
          window.scrollTo({ top: 0, behavior: 'smooth' })
        },
      })
      return
    }
    if (id === 'details') {
      setSelectedId((current) => current ?? listings[0]?.id ?? null)
    }
    if (id === 'seller' && !isAuthenticated) {
      openAuthModal({
        reason: t.auth.reasonPostListing,
        onSuccess: () => {
          setView('seller')
          window.scrollTo({ top: 0, behavior: 'smooth' })
        },
      })
      return
    }
    setView(id)
  }

  function handlePostListing() {
    if (!isAuthenticated) {
      openAuthModal({
        reason: t.auth.reasonPostListing,
        onSuccess: () => {
          setView('seller')
          window.scrollTo({ top: 0, behavior: 'smooth' })
        },
      })
      return
    }
    setView('seller')
  }

  async function handleSignOut() {
    await signOut()
    setView('listings')
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 md:px-6">
          <button
            type="button"
            onClick={() => setView('listings')}
            className="flex shrink-0 items-center gap-2.5 rounded-md focus-visible:outline-2"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/25">
              <Landmark className="size-5" aria-hidden="true" />
            </span>
            <span className="flex flex-col items-start leading-tight">
              <span className="text-base font-bold tracking-tight text-foreground">{t.brand}</span>
              <span className="hidden text-[11px] text-muted-foreground sm:inline">{t.tagline}</span>
            </span>
          </button>

          <nav aria-label={t.header.navAria} className="hidden lg:block">
            <ul className="flex items-center gap-1.5">
              {navItems.map(({ id, label, icon: Icon }) => {
                const active = view === id
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => handleNavChange(id)}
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
                    </button>
                  </li>
                )
              })}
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
                  <span className="hidden items-center gap-1 rounded-full border border-amber-300/80 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 md:inline-flex">
                    <ShieldCheck className="size-3" aria-hidden="true" />
                    {t.nav.admin}
                  </span>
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
              onClick={handlePostListing}
            >
              {t.header.postListing}
            </Button>
          </div>
        </div>

        <nav aria-label={t.header.navAria} className="mx-auto max-w-7xl border-t border-border/50 px-2 lg:hidden">
          <ul className="flex gap-1 overflow-x-auto py-1.5">
            {navItems.map(({ id, label, icon: Icon }) => {
              const active = view === id
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => handleNavChange(id)}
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
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>
      </header>

      <main className="flex-1">
        {view === 'listings' && (
          <ListingsView
            listings={listings}
            loading={listingsLoading}
            error={listingsError}
            onRetry={() => void loadListings()}
            onView={openProperty}
            onPostListing={handlePostListing}
          />
        )}
        {view === 'details' &&
          (selected ? (
            <PropertyDetailsView property={selected} onBack={() => setView('listings')} />
          ) : (
            <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-24 text-center">
              <FileSearch className="size-10 text-muted-foreground" aria-hidden="true" />
              <p className="text-muted-foreground">{t.details.notFound}</p>
              <Button variant="outline" onClick={() => setView('listings')}>
                {t.auth.backToListings}
              </Button>
            </div>
          ))}
        {view === 'seller' &&
          (isAuthenticated ? (
            <AddListingView
              onSubmitted={() => {
                void loadListings()
              }}
            />
          ) : (
            <ListingsView
              listings={listings}
              loading={listingsLoading}
              error={listingsError}
              onRetry={() => void loadListings()}
              onView={openProperty}
              onPostListing={handlePostListing}
            />
          ))}
        {view === 'admin' &&
          (isAdmin ? (
            <AdminView
              onChanged={() => {
                void loadListings()
              }}
              onPostListing={handlePostListing}
            />
          ) : (
            <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-24 text-center">
              <ShieldCheck className="size-10 text-muted-foreground" aria-hidden="true" />
              <h1 className="text-xl font-semibold">{t.auth.adminOnlyTitle}</h1>
              <p className="text-sm text-muted-foreground">{t.auth.adminOnlyDesc}</p>
              <Button variant="outline" onClick={() => setView('listings')}>
                {t.auth.backToListings}
              </Button>
            </div>
          ))}
      </main>

      <footer className="mt-auto bg-slate-900 text-slate-300">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-xs leading-relaxed md:flex-row md:items-center md:justify-between md:px-6">
          <p className="text-slate-300">{t.footer.copyright}</p>
          <p className="flex max-w-xl items-start gap-2 text-slate-400">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-400" aria-hidden="true" />
            <span>
              <strong className="font-semibold text-amber-300">{t.footer.disclaimerLabel}</strong>{' '}
              {t.footer.disclaimer}
            </span>
          </p>
        </div>
      </footer>

      <AuthModal />
    </div>
  )
}
