import { cert, getApp, getApps, initializeApp, type App } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { getStorage } from 'firebase-admin/storage'

function getAdminCredentials() {
  const projectId =
    process.env.FIREBASE_ADMIN_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n')
  const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET

  return { projectId, clientEmail, privateKey, storageBucket }
}

export function isFirebaseAdminConfigured(): boolean {
  const { projectId, clientEmail, privateKey, storageBucket } = getAdminCredentials()
  return Boolean(
    projectId &&
      clientEmail &&
      privateKey?.includes('-----BEGIN PRIVATE KEY-----') &&
      privateKey.includes('-----END PRIVATE KEY-----') &&
      storageBucket,
  )
}

function getOrInitAdminApp(): App {
  if (getApps().length > 0) {
    return getApp()
  }

  const { projectId, clientEmail, privateKey, storageBucket } = getAdminCredentials()
  if (
    !projectId ||
    !clientEmail ||
    !privateKey ||
    !privateKey.includes('-----BEGIN PRIVATE KEY-----') ||
    !privateKey.includes('-----END PRIVATE KEY-----')
  ) {
    throw new Error(
      'Firebase Admin SDK credentials are missing or malformed. Set FIREBASE_ADMIN_PROJECT_ID, FIREBASE_ADMIN_CLIENT_EMAIL, and a full PEM FIREBASE_ADMIN_PRIVATE_KEY (including BEGIN/END lines) in .env.local.',
    )
  }

  return initializeApp({
    credential: cert({ projectId, clientEmail, privateKey }),
    storageBucket,
  })
}

export function getAdminAuth() {
  return getAuth(getOrInitAdminApp())
}

export function getAdminDb() {
  return getFirestore(getOrInitAdminApp())
}

export function getAdminStorage() {
  return getStorage(getOrInitAdminApp())
}
