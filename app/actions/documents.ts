'use server'

import {
  getAdminAuth,
  getAdminDb,
  isFirebaseAdminConfigured,
} from '@/lib/firebase-admin'
import { createPrivateDownloadUrl, isCloudinaryConfigured } from '@/lib/cloudinary'
import type {
  AdminDocumentsResult,
  ListingDoc,
  PaymentAmount,
  PaymentDoc,
  SignedDocumentItem,
  SignedDocumentsResult,
} from '@/lib/types'

const SIGNED_URL_TTL_SECONDS = 10 * 60 // 10 minutes
const BASIC_DOC_LIMIT = 2 // 300 BDT unlocks first 2 docs (Khatian + Dag map)

function getFileDisplayName(storagePath: string) {
  const parts = storagePath.split('/')
  return parts[parts.length - 1] || storagePath
}

/**
 * Generates 10-minute v4 Signed URLs for protected PDF documents inside
 * `listings/{listingId}/docs/*` ONLY after verifying:
 * 1. The buyer's Firebase ID token via Admin Auth
 * 2. A `verified` payment record in Firestore for (buyerUid, listingId)
 *
 * Amount 300 unlocks the first 2 basic documents (Khatian & Dag map).
 * Amount 500 unlocks all documents in `docPaths`.
 */
export async function getSignedDocumentUrls(input: {
  listingId: string
  idToken: string
}): Promise<SignedDocumentsResult> {
  if (!isFirebaseAdminConfigured()) {
    return {
      ok: false,
      code: 'admin_not_configured',
      message:
        'Firebase Admin SDK credentials are not configured yet on the server (.env.local).',
    }
  }

  if (!isCloudinaryConfigured()) {
    return {
      ok: false,
      code: 'storage_not_configured',
      message: 'File storage (Cloudinary) is not configured yet on the server.',
    }
  }

  if (!input.idToken || !input.listingId) {
    return {
      ok: false,
      code: 'unauthenticated',
      message: 'Authentication token and listing ID are required.',
    }
  }

  try {
    const adminAuth = getAdminAuth()
    const adminDb = getAdminDb()

    // 1. Verify caller identity server-side (never trust client-supplied uid)
    const decoded = await adminAuth.verifyIdToken(input.idToken)
    const buyerUid = decoded.uid

    // 2. Check payments for this buyer & listing
    const paymentsSnap = await adminDb
      .collection('payments')
      .where('buyerUid', '==', buyerUid)
      .where('listingId', '==', input.listingId)
      .get()

    if (paymentsSnap.empty) {
      return {
        ok: false,
        code: 'payment_required',
        message: 'No payment found for this property.',
      }
    }

    const payments = paymentsSnap.docs.map((doc) => doc.data() as PaymentDoc)
    const verifiedPayments = payments.filter((p) => p.status === 'verified')

    if (verifiedPayments.length === 0) {
      const hasPending = payments.some((p) => p.status === 'pending')
      return {
        ok: false,
        code: hasPending ? 'payment_pending' : 'payment_required',
        message: hasPending
          ? 'Your payment is pending admin verification.'
          : 'A verified payment is required to download documents.',
      }
    }

    // Pick the highest verified amount (500 unlocks full pack over 300)
    const maxAmount: PaymentAmount = verifiedPayments.some((p) => p.amount >= 500) ? 500 : 300
    const tier = maxAmount === 500 ? 'full' : 'basic'

    // 3. Load listing metadata & raw protected Storage paths
    const listingSnap = await adminDb.collection('listings').doc(input.listingId).get()
    if (!listingSnap.exists) {
      return {
        ok: false,
        code: 'listing_not_found',
        message: 'Listing not found.',
      }
    }

    const listing = listingSnap.data() as ListingDoc
    const allPaths = Array.isArray(listing.docPaths) ? listing.docPaths : []
    const allowedPaths = tier === 'full' ? allPaths : allPaths.slice(0, BASIC_DOC_LIMIT)

    // 4. Generate time-limited signed download URLs (private raw assets on Cloudinary)
    const expiresMs = Date.now() + SIGNED_URL_TTL_SECONDS * 1000
    const expiresAtSeconds = Math.floor(expiresMs / 1000)
    const expiresAtIso = new Date(expiresMs).toISOString()

    const documents: SignedDocumentItem[] = allowedPaths.map((storagePath) => ({
      name: getFileDisplayName(storagePath),
      path: storagePath,
      url: createPrivateDownloadUrl(storagePath, expiresAtSeconds),
      expiresAt: expiresAtIso,
    }))

    return {
      ok: true,
      tier,
      amount: maxAmount,
      ownerPhone: listing.ownerPhone,
      ownerName: listing.ownerName,
      expiresInSeconds: SIGNED_URL_TTL_SECONDS,
      documents,
    }
  } catch (err) {
    console.error('getSignedDocumentUrls error:', err)
    return {
      ok: false,
      code: 'unknown',
      message: 'Failed to generate signed document URLs.',
    }
  }
}

/**
 * Generates 10-minute signed download URLs for ALL documents in a listing
 * specifically for verified Admins (`users/{uid}.role === 'admin'`).
 */
export async function getAdminDocumentUrls(input: {
  listingId: string
  idToken: string
}): Promise<AdminDocumentsResult> {
  if (!isFirebaseAdminConfigured()) {
    return {
      ok: false,
      code: 'admin_not_configured',
      message:
        'Firebase Admin SDK credentials are not configured yet on the server (.env.local).',
    }
  }

  if (!isCloudinaryConfigured()) {
    return {
      ok: false,
      code: 'storage_not_configured',
      message: 'File storage (Cloudinary) is not configured yet on the server.',
    }
  }

  if (!input.idToken || !input.listingId) {
    return {
      ok: false,
      code: 'unauthenticated',
      message: 'Authentication token and listing ID are required.',
    }
  }

  try {
    const adminAuth = getAdminAuth()
    const adminDb = getAdminDb()

    const decoded = await adminAuth.verifyIdToken(input.idToken)
    const userSnap = await adminDb.collection('users').doc(decoded.uid).get()
    if (!userSnap.exists || userSnap.data()?.role !== 'admin') {
      return {
        ok: false,
        code: 'forbidden',
        message: 'Only admins can inspect submitted documents.',
      }
    }

    const listingSnap = await adminDb.collection('listings').doc(input.listingId).get()
    if (!listingSnap.exists) {
      return {
        ok: false,
        code: 'listing_not_found',
        message: 'Listing not found.',
      }
    }

    const listing = listingSnap.data() as ListingDoc
    const allPaths = Array.isArray(listing.docPaths) ? listing.docPaths : []

    const expiresMs = Date.now() + SIGNED_URL_TTL_SECONDS * 1000
    const expiresAtSeconds = Math.floor(expiresMs / 1000)
    const expiresAtIso = new Date(expiresMs).toISOString()

    const documents: SignedDocumentItem[] = allPaths.map((storagePath) => ({
      name: getFileDisplayName(storagePath),
      path: storagePath,
      url: createPrivateDownloadUrl(storagePath, expiresAtSeconds),
      expiresAt: expiresAtIso,
    }))

    return {
      ok: true,
      expiresInSeconds: SIGNED_URL_TTL_SECONDS,
      documents,
    }
  } catch (err) {
    console.error('getAdminDocumentUrls error:', err)
    return {
      ok: false,
      code: 'unknown',
      message: 'Failed to load documents for review.',
    }
  }
}
