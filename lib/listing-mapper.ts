import type { ListingDoc } from '@/lib/types'
import type { Property } from '@/lib/data'

/** Converts a Firestore Timestamp or ISO string into an ISO string. */
export function timestampToIso(value: ListingDoc['createdAt'] | null | undefined): string | undefined {
  if (!value) return undefined
  if (typeof value === 'string') return value
  const maybeTimestamp = value as { toDate?: () => Date }
  if (typeof maybeTimestamp.toDate === 'function') {
    return maybeTimestamp.toDate().toISOString()
  }
  return undefined
}

/** 1 acre = 100 shatak (app-wide convention, see formatSizeLoc). */
export function sizeToShatak(size: number, unit: ListingDoc['sizeUnit']): number {
  if (unit === 'acre') return Math.round(size * 100 * 100) / 100
  return size
}

/** Maps a Firestore listing document to the view-model used by the UI. */
export function listingToProperty(listing: ListingDoc): Property {
  return {
    id: listing.id,
    title: listing.title?.trim() || `${listing.mouza} — ${listing.upazila}`,
    price: listing.price,
    district: listing.district,
    upazila: listing.upazila,
    mouza: listing.mouza,
    sizeShatak: sizeToShatak(listing.size, listing.sizeUnit),
    owner: listing.ownerName,
    possession: listing.possession ?? '',
    landType: listing.landType ?? '',
    images: Array.isArray(listing.images) ? listing.images : [],
    verified: listing.status === 'approved',
    dag: listing.dagNo,
    khatian: listing.khatianNo,
    ownerPhone: listing.ownerPhone,
    docPaths: Array.isArray(listing.docPaths) ? listing.docPaths : [],
    mapsLink: listing.mapsLink,
    description: listing.description,
    createdAt: timestampToIso(listing.createdAt),
  }
}
