'use server'

import { getAdminAuth, getAdminDb, isFirebaseAdminConfigured } from '@/lib/firebase-admin'
import { timestampToIso } from '@/lib/listing-mapper'
import type {
  AdminListingRow,
  AdminListingsResult,
  ListingDoc,
  ListingPrivateDoc,
} from '@/lib/types'

/**
 * Admin-only: returns every listing merged with its private info
 * (ownerPhone, ownerNid, docPaths) so the review dashboard can show contact
 * details and document counts without exposing them on the public listing doc.
 */
export async function getAdminListings(input: { idToken: string }): Promise<AdminListingsResult> {
  if (!isFirebaseAdminConfigured()) {
    return {
      ok: false,
      code: 'admin_not_configured',
      message: 'Firebase Admin SDK credentials are not configured on the server.',
    }
  }
  if (!input || !input.idToken) {
    return { ok: false, code: 'unauthenticated', message: 'Authentication token is required.' }
  }

  try {
    const decoded = await getAdminAuth().verifyIdToken(input.idToken)
    const db = getAdminDb()

    const userSnap = await db.collection('users').doc(decoded.uid).get()
    if (!userSnap.exists || userSnap.data()?.role !== 'admin') {
      return { ok: false, code: 'forbidden', message: 'Only admins can load all listings.' }
    }

    const snap = await db.collection('listings').orderBy('createdAt', 'desc').get()
    const docs = snap.docs
    const privateRefs = docs.map((d) =>
      db.collection('listings').doc(d.id).collection('private').doc('info'),
    )
    const privateSnaps = docs.length > 0 ? await db.getAll(...privateRefs) : []

    const listings: AdminListingRow[] = docs.map((d, i) => {
      const data = d.data() as ListingDoc
      const privSnap = privateSnaps[i]
      const priv =
        privSnap && privSnap.exists ? (privSnap.data() as Partial<ListingPrivateDoc>) : null

      const legacyPaths = Array.isArray(data.docPaths) ? data.docPaths : []
      const hasPrivatePaths = Boolean(priv && Array.isArray(priv.docPaths))
      const docPaths = hasPrivatePaths ? priv!.docPaths! : legacyPaths
      // private/info is the source of truth; fall back to the public counter only
      // when the private document has no docPaths array.
      const docCount = hasPrivatePaths
        ? docPaths.length
        : typeof data.docCount === 'number'
          ? data.docCount
          : docPaths.length

      return {
        ...data,
        id: d.id,
        // Firestore Timestamps are class instances and cannot be serialized to Client
        // Components — convert them to plain ISO strings before returning.
        createdAt: timestampToIso(data.createdAt) ?? '',
        reviewedAt: timestampToIso(data.reviewedAt) ?? null,
        ownerPhone: priv?.ownerPhone ?? data.ownerPhone ?? '',
        ownerNid: priv?.ownerNid ?? data.ownerNid ?? '',
        dagNo: priv?.dagNo ?? data.dagNo ?? '',
        khatianNo: priv?.khatianNo ?? data.khatianNo ?? '',
        docPaths,
        docCount,
      }
    })

    return { ok: true, listings }
  } catch (err) {
    console.error('getAdminListings error:', err)
    return { ok: false, code: 'unknown', message: 'Failed to load listings.' }
  }
}
