'use client'

import { useEffect, useState } from 'react'
import { Landmark, Loader2, ShieldCheck } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/use-auth'
import { useLanguage } from '@/lib/i18n'

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  )
}

export function AuthModal() {
  const { t } = useLanguage()
  const { authModalOpen, authModalReason, setAuthModalOpen, signInWithGoogle, isLoading } =
    useAuth()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!authModalOpen) {
      setError(null)
    }
  }, [authModalOpen])

  async function handleGoogleSignIn() {
    setError(null)
    try {
      await signInWithGoogle()
    } catch (err) {
      const message = err instanceof Error ? err.message : ''
      if (message.includes('popup-closed-by-user')) {
        setError(null)
      } else {
        setError(t.auth.errGoogleFail)
      }
    }
  }

  return (
    <Dialog open={authModalOpen} onOpenChange={setAuthModalOpen}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader className="items-center text-center">
          <span className="mb-1 flex size-11 items-center justify-center rounded-lg bg-secondary text-primary">
            <Landmark className="size-5" aria-hidden="true" />
          </span>
          <DialogTitle>{t.auth.titleMethod}</DialogTitle>
          <DialogDescription className="max-w-xs text-pretty text-center">
            {authModalReason ?? t.auth.descMethod}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3 pt-1">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="h-11 w-full justify-center gap-2.5 text-sm font-medium hover:border-primary/50 hover:bg-secondary/30"
            onClick={handleGoogleSignIn}
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
            ) : (
              <GoogleIcon />
            )}
            {t.auth.continueGoogle}
          </Button>

          {error && (
            <p role="alert" className="text-center text-xs text-destructive">
              {error}
            </p>
          )}
        </div>

        <p className="flex items-center justify-center gap-1.5 border-t pt-3 text-center text-xs text-muted-foreground">
          <ShieldCheck className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
          {t.auth.prototypeNote}
        </p>
      </DialogContent>
    </Dialog>
  )
}
