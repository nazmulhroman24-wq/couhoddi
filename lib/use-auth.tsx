'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  GoogleAuthProvider,
  RecaptchaVerifier,
  onAuthStateChanged,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut as firebaseSignOut,
  type ConfirmationResult,
  type User as FirebaseUser,
} from 'firebase/auth'
import { auth, initFirebaseAnalytics } from '@/lib/firebase'
import { upsertUserProfile } from '@/lib/firestore'
import type { UserRole } from '@/lib/types'

export type AuthProviderType = 'google' | 'phone'

export type AuthUser = {
  id: string
  name: string
  role: UserRole
  email?: string
  phone?: string
  photoURL?: string
  provider: AuthProviderType
  initials: string
}

type OpenAuthModalOptions = {
  reason?: string
  onSuccess?: (user: AuthUser) => void
}

type AuthContextValue = {
  user: AuthUser | null
  isAuthenticated: boolean
  authReady: boolean
  isLoading: boolean
  authModalOpen: boolean
  authModalReason: string | null
  openAuthModal: (options?: OpenAuthModalOptions) => void
  closeAuthModal: () => void
  setAuthModalOpen: (open: boolean) => void
  signInWithGoogle: () => Promise<AuthUser>
  sendPhoneOtp: (phone: string, containerId?: string) => Promise<void>
  verifyPhoneOtp: (phone: string, otp: string) => Promise<AuthUser>
  getIdToken: () => Promise<string | null>
  clearRecaptcha: () => void
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function formatBdPhoneDisplay(raw: string) {
  const digits = raw.replace(/\D/g, '').slice(-10)
  if (digits.length <= 4) return `+880 ${digits}`
  return `+880 ${digits.slice(0, 4)} ${digits.slice(4)}`
}

function toE164BdPhone(raw: string) {
  const digits = raw.replace(/\D/g, '').slice(-10)
  return `+880${digits}`
}

function getInitials(name: string, provider: AuthProviderType) {
  if (provider === 'phone') return 'BD'
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

function mapFirebaseUser(fbUser: FirebaseUser, role: UserRole = 'buyer'): AuthUser {
  const isPhoneOnly =
    Boolean(fbUser.phoneNumber) &&
    !fbUser.providerData.some((p) => p.providerId === 'google.com')
  const provider: AuthProviderType = isPhoneOnly ? 'phone' : 'google'
  const formattedPhone = fbUser.phoneNumber ? formatBdPhoneDisplay(fbUser.phoneNumber) : undefined
  const name = fbUser.displayName || formattedPhone || fbUser.email || 'User'

  return {
    id: fbUser.uid,
    name,
    role,
    email: fbUser.email ?? undefined,
    phone: formattedPhone,
    photoURL: fbUser.photoURL ?? undefined,
    provider,
    initials: getInitials(name, provider),
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [authModalOpen, setAuthModalOpenState] = useState(false)
  const [authModalReason, setAuthModalReason] = useState<string | null>(null)

  const pendingCallbackRef = useRef<((signedInUser: AuthUser) => void) | null>(null)
  const confirmationRef = useRef<ConfirmationResult | null>(null)
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null)

  const clearRecaptcha = useCallback(() => {
    if (recaptchaRef.current) {
      try {
        recaptchaRef.current.clear()
      } catch {
        // ignore already cleared verifier
      }
      recaptchaRef.current = null
    }
  }, [])

  useEffect(() => {
    void initFirebaseAnalytics()
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null)
        setAuthReady(true)
        return
      }
      setUser(mapFirebaseUser(fbUser))
      try {
        const profile = await upsertUserProfile(fbUser)
        setUser(mapFirebaseUser(fbUser, profile.role))
      } catch {
        // Firestore might not be initialized in console yet; keep auth user active
      } finally {
        setAuthReady(true)
      }
    })
    return () => {
      unsubscribe()
      clearRecaptcha()
    }
  }, [clearRecaptcha])

  const openAuthModal = useCallback((options?: OpenAuthModalOptions) => {
    setAuthModalReason(options?.reason ?? null)
    pendingCallbackRef.current = options?.onSuccess ?? null
    setAuthModalOpenState(true)
  }, [])

  const closeAuthModal = useCallback(() => {
    setAuthModalOpenState(false)
    setAuthModalReason(null)
    pendingCallbackRef.current = null
    confirmationRef.current = null
    clearRecaptcha()
  }, [clearRecaptcha])

  const setAuthModalOpen = useCallback(
    (open: boolean) => {
      setAuthModalOpenState(open)
      if (!open) {
        setAuthModalReason(null)
        pendingCallbackRef.current = null
        confirmationRef.current = null
        clearRecaptcha()
      }
    },
    [clearRecaptcha],
  )

  const completeSignIn = useCallback(
    (signedInUser: AuthUser) => {
      setUser(signedInUser)
      const cb = pendingCallbackRef.current
      pendingCallbackRef.current = null
      confirmationRef.current = null
      clearRecaptcha()
      setAuthModalOpenState(false)
      setAuthModalReason(null)
      if (cb) {
        cb(signedInUser)
      }
    },
    [clearRecaptcha],
  )

  const signInWithGoogle = useCallback(async () => {
    setIsLoading(true)
    try {
      const provider = new GoogleAuthProvider()
      provider.setCustomParameters({ prompt: 'select_account' })
      const credential = await signInWithPopup(auth, provider)
      const mapped = mapFirebaseUser(credential.user)
      completeSignIn(mapped)
      return mapped
    } finally {
      setIsLoading(false)
    }
  }, [completeSignIn])

  const sendPhoneOtp = useCallback(
    async (phone: string, containerId = 'firebase-recaptcha-container') => {
      const e164 = toE164BdPhone(phone)
      if (e164.length !== 14) {
        throw new Error('Enter a valid 10-digit Bangladesh mobile number.')
      }

      setIsLoading(true)
      try {
        clearRecaptcha()
        const verifier = new RecaptchaVerifier(auth, containerId, {
          size: 'invisible',
        })
        recaptchaRef.current = verifier
        const confirmation = await signInWithPhoneNumber(auth, e164, verifier)
        confirmationRef.current = confirmation
      } catch (err) {
        clearRecaptcha()
        throw err
      } finally {
        setIsLoading(false)
      }
    },
    [clearRecaptcha],
  )

  const verifyPhoneOtp = useCallback(
    async (_phone: string, otp: string) => {
      const cleanOtp = otp.replace(/\D/g, '')
      if (cleanOtp.length !== 6) {
        throw new Error('Please enter the 6-digit verification code.')
      }
      if (!confirmationRef.current) {
        throw new Error('OTP session expired. Please request a new code.')
      }

      setIsLoading(true)
      try {
        const credential = await confirmationRef.current.confirm(cleanOtp)
        const mapped = mapFirebaseUser(credential.user)
        completeSignIn(mapped)
        return mapped
      } finally {
        setIsLoading(false)
      }
    },
    [completeSignIn],
  )

  const getIdToken = useCallback(async () => {
    const current = auth.currentUser
    if (!current) return null
    return current.getIdToken()
  }, [])

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth)
    setUser(null)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      authReady,
      isLoading,
      authModalOpen,
      authModalReason,
      openAuthModal,
      closeAuthModal,
      setAuthModalOpen,
      signInWithGoogle,
      sendPhoneOtp,
      verifyPhoneOtp,
      getIdToken,
      clearRecaptcha,
      signOut,
    }),
    [
      user,
      authReady,
      isLoading,
      authModalOpen,
      authModalReason,
      openAuthModal,
      closeAuthModal,
      setAuthModalOpen,
      signInWithGoogle,
      sendPhoneOtp,
      verifyPhoneOtp,
      getIdToken,
      clearRecaptcha,
      signOut,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside an <AuthProvider>.')
  }
  return ctx
}
