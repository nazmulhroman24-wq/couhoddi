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
  ListingPrivateDoc,
  PaymentDoc,
  SignedDocumentItem,
  SignedDocumentsResult,
} from '@/lib/types'

const SIGNED_URL_TTL_SECONDS = 10 * 60 // 10 minutes
const BASIC_DOC_LIMIT = 2 // 300 BDT unlocks first 2 docs (Khatian + Dag map)
const BASIC_MIN_TOTAL = 300
const FULL_MIN_TOTAL = 500

function getFileDisplayName(storagePath: string) {
  const parts = storagePath.split('/')
  return parts[parts.length - 1] || storagePath
}

type PrivateInfo = {
  ownerPhone: string
  ownerNid: string
  docPaths: string[]
  dagNo: string
  khatianNo: string
}

/**
 * Reads `listings/{id}/private/info`, falling back to the deprecated fields on the
 * listing document so listings created before the split keep working.
 */
async function readPrivateInfo(
  adminDb: ReturnType<typeof getAdminDb>,
  listingId: string,
  listing: ListingDoc,
): Promise<PrivateInfo> {
  const privSnap = await adminDb
    .collection('listings')
    .doc(listingId)
    .collection('private')
    .doc('info')
    .get()
  const priv = privSnap.exists ? (privSnap.data() as Partial<ListingPrivateDoc>) : {}

  const legacyPaths = Array.isArray(listing.docPaths) ? listing.docPaths : []
  return {
    ownerPhone: priv.ownerPhone ?? listing.ownerPhone ?? '',
    ownerNid: priv.ownerNid ?? listing.ownerNid ?? '',
    docPaths: Array.isArray(priv.docPaths) ? priv.docPaths : legacyPaths,
    dagNo: priv.dagNo ?? listing.dagNo ?? '',
    khatianNo: priv.khatianNo ?? listing.khatianNo ?? '',
  }
}

/**
 * Generates 10-minute signed download URLs for protected PDF documents ONLY after
 * verifying server-side:
 * 1. The buyer's Firebase ID token via Admin Auth
 * 2. Payments for (buyerUid, listingId) whose SUM reaches a tier:
 *    - >= 300 BDT (Basic): first 2 documents (Khatian + Dag map)
 *    - >= 500 BDT (Full): all documents (300 Basic + 200 upgrade, or 500 directly)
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

    const payments = paymentsSnap.docs.map((doc) => doc.data() as PaymentDoc)
    const verifiedPayments = payments.filter((p) => p.status === 'verified')
    const totalPaid = verifiedPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)

    if (totalPaid < BASIC_MIN_TOTAL) {
      return {
        ok: false,
        code: 'payment_required',
        message: 'A completed payment is required to download documents.',
      }
    }

    const tier = totalPaid >= FULL_MIN_TOTAL ? 'full' : 'basic'

    // 3. Load listing (must be approved) + private info (contact + protected paths)
    const listingSnap = await adminDb.collection('listings').doc(input.listingId).get()
    if (!listingSnap.exists) {
      return {
        ok: false,
        code: 'listing_not_found',
        message: 'Listing not found.',
      }
    }

    const listing = listingSnap.data() as ListingDoc
    if (listing.status !== 'approved') {
      return {
        ok: false,
        code: 'listing_not_approved',
        message: 'This listing is not available.',
      }
    }

    const privateInfo = await readPrivateInfo(adminDb, input.listingId, listing)
    const allowedPaths =
      tier === 'full' ? privateInfo.docPaths : privateInfo.docPaths.slice(0, BASIC_DOC_LIMIT)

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
      amount: totalPaid,
      ownerPhone: privateInfo.ownerPhone,
      ownerName: listing.ownerName,
      dagNo: privateInfo.dagNo,
      khatianNo: privateInfo.khatianNo,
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
 * Also returns the private owner info (phone, NID) for the review screen.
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
    const privateInfo = await readPrivateInfo(adminDb, input.listingId, listing)

    const expiresMs = Date.now() + SIGNED_URL_TTL_SECONDS * 1000
    const expiresAtSeconds = Math.floor(expiresMs / 1000)
    const expiresAtIso = new Date(expiresMs).toISOString()

    const documents: SignedDocumentItem[] = privateInfo.docPaths.map((storagePath) => ({
      name: getFileDisplayName(storagePath),
      path: storagePath,
      url: createPrivateDownloadUrl(storagePath, expiresAtSeconds),
      expiresAt: expiresAtIso,
    }))

    return {
      ok: true,
      expiresInSeconds: SIGNED_URL_TTL_SECONDS,
      ownerPhone: privateInfo.ownerPhone,
      ownerNid: privateInfo.ownerNid,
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
