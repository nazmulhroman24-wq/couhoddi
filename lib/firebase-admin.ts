import { cert, getApp, getApps, initializeApp, type App } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

function readEnv(name: string): string {
  const raw = process.env[name]
  if (!raw) return ''
  return raw.trim().replace(/^["']|["']$/g, '').trim()
}

function getAdminCredentials() {
  const projectId = readEnv('FIREBASE_ADMIN_PROJECT_ID') || readEnv('NEXT_PUBLIC_FIREBASE_PROJECT_ID')
  const clientEmail = readEnv('FIREBASE_ADMIN_CLIENT_EMAIL')
  // Vercel/single-line env values store line breaks as literal "\n".
  const privateKey = readEnv('FIREBASE_ADMIN_PRIVATE_KEY').replace(/\\n/g, '\n')

  return { projectId, clientEmail, privateKey }
}

/** Returns which Firebase Admin env vars are missing/malformed (names only, never values). */
export function getMissingAdminEnv(): string[] {
  const { projectId, clientEmail, privateKey } = getAdminCredentials()
  const missing: string[] = []
  if (!projectId) missing.push('FIREBASE_ADMIN_PROJECT_ID')
  if (!clientEmail) missing.push('FIREBASE_ADMIN_CLIENT_EMAIL')
  if (
    !privateKey.includes('-----BEGIN PRIVATE KEY-----') ||
    !privateKey.includes('-----END PRIVATE KEY-----')
  ) {
    missing.push('FIREBASE_ADMIN_PRIVATE_KEY')
  }
  return missing
}

export function isFirebaseAdminConfigured(): boolean {
  return getMissingAdminEnv().length === 0
}

function getOrInitAdminApp(): App {
  if (getApps().length > 0) {
    return getApp()
  }

  const { projectId, clientEmail, privateKey } = getAdminCredentials()
  if (
    !projectId ||
    !clientEmail ||
    !privateKey ||
    !privateKey.includes('-----BEGIN PRIVATE KEY-----') ||
    !privateKey.includes('-----END PRIVATE KEY-----')
  ) {
    throw new Error(
      'Firebase Admin SDK credentials are missing or malformed. Set FIREBASE_ADMIN_PROJECT_ID, FIREBASE_ADMIN_CLIENT_EMAIL, and a full PEM FIREBASE_ADMIN_PRIVATE_KEY (including BEGIN/END lines) in .env.local or Vercel Environment Variables.',
    )
  }

  return initializeApp({
    credential: cert({ projectId, clientEmail, privateKey }),
  })
}

export function getAdminAuth() {
  return getAuth(getOrInitAdminApp())
}

export function getAdminDb() {
  return getFirestore(getOrInitAdminApp())
}
