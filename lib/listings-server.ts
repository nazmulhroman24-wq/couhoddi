import type { Property } from '@/lib/data'
import { getAdminDb, isFirebaseAdminConfigured } from '@/lib/firebase-admin'
import { listingToProperty } from '@/lib/listing-mapper'
import type { ListingDoc } from '@/lib/types'

export type ServerListingResult =
  | { status: 'found'; property: Property }
  | { status: 'not_found' }
  | { status: 'unavailable' }

/**
 * Strips any legacy private fields before constructing the public view-model,
 * ensuring ownerPhone, ownerNid, dagNo, khatianNo, and docPaths are never leaked
 * in Server Component HTML or metadata.
 */
function toPublicListingDoc(id: string, raw: Record<string, unknown>): ListingDoc {
  return {
    id,
    title: typeof raw.title === 'string' ? raw.title : '',
    ownerName: typeof raw.ownerName === 'string' ? raw.ownerName : '',
    possession: typeof raw.possession === 'string' ? raw.possession : '',
    landType: typeof raw.landType === 'string' ? raw.landType : '',
    price: typeof raw.price === 'number' ? raw.price : 0,
    size: typeof raw.size === 'number' ? raw.size : 0,
    sizeUnit: raw.sizeUnit === 'acre' ? 'acre' : 'shatak',
    district: typeof raw.district === 'string' ? raw.district : '',
    upazila: typeof raw.upazila === 'string' ? raw.upazila : '',
    mouza: typeof raw.mouza === 'string' ? raw.mouza : '',
    mapsLink: typeof raw.mapsLink === 'string' ? raw.mapsLink : '',
    description: typeof raw.description === 'string' ? raw.description : '',
    images: Array.isArray(raw.images)
      ? raw.images.filter((item): item is string => typeof item === 'string')
      : [],
    docCount: typeof raw.docCount === 'number' ? raw.docCount : 0,
    status:
      raw.status === 'approved' || raw.status === 'rejected' || raw.status === 'pending'
        ? raw.status
        : 'pending',
    submittedBy: typeof raw.submittedBy === 'string' ? raw.submittedBy : '',
    createdAt:
      raw.createdAt && typeof (raw.createdAt as { toDate?: () => Date }).toDate === 'function'
        ? (raw.createdAt as { toDate: () => Date }).toDate().toISOString()
        : typeof raw.createdAt === 'string'
          ? raw.createdAt
          : '',
  }
}

export async function getApprovedListingByIdServer(id: string): Promise<ServerListingResult> {
  if (!id || !isFirebaseAdminConfigured()) {
    return { status: 'unavailable' }
  }

  try {
    const db = getAdminDb()
    const snap = await db.collection('listings').doc(id).get()
    if (!snap.exists) {
      return { status: 'not_found' }
    }
    const raw = snap.data()
    if (!raw || raw.status !== 'approved') {
      return { status: 'not_found' }
    }
    return {
      status: 'found',
      property: listingToProperty(toPublicListingDoc(snap.id, raw)),
    }
  } catch (err) {
    console.error('getApprovedListingByIdServer error:', err)
    return { status: 'unavailable' }
  }
}

export async function getApprovedListingsServer(): Promise<Property[]> {
  if (!isFirebaseAdminConfigured()) {
    return []
  }

  try {
    const db = getAdminDb()
    const snap = await db
      .collection('listings')
      .where('status', '==', 'approved')
      .orderBy('createdAt', 'desc')
      .get()
    return snap.docs.map((doc) => listingToProperty(toPublicListingDoc(doc.id, doc.data())))
  } catch (err) {
    console.error('getApprovedListingsServer error:', err)
    return []
  }
}
