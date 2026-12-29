import type { Timestamp } from 'firebase/firestore'

export type UserRole = 'seller' | 'buyer' | 'admin'

export type SizeUnit = 'shatak' | 'acre'

export type ListingStatus = 'pending' | 'approved' | 'rejected'

export type PaymentMethod = 'bkash' | 'nagad'

export type PaymentAmount = 300 | 500

export type PaymentStatus = 'pending' | 'verified' | 'rejected'

/**
 * Firestore path: users/{uid}
 */
export type UserDoc = {
  uid: string
  role: UserRole
  name: string
  phone: string | null
  email: string | null
  photoURL: string | null
  phoneVerified: boolean
  googleVerified: boolean
  createdAt: Timestamp | string
}

/**
 * Firestore path: listings/{listingId} (e.g. CH-10247)
 * NOTE: docPaths stores raw Cloudinary public IDs of private raw assets like
 * "couhoddi/listings/CH-10247/docs/abc123-khatian.pdf" — NEVER public download URLs.
 */
export type ListingDoc = {
  id: string
  title?: string
  ownerName: string
  ownerPhone: string
  ownerNid?: string
  possession: string
  landType?: string
  price: number
  size: number
  sizeUnit: SizeUnit
  district: string
  upazila: string
  mouza: string
  mapsLink?: string
  dagNo: string
  khatianNo: string
  description?: string
  images: string[]
  status: ListingStatus
  docPaths: string[]
  submittedBy: string
  createdAt: Timestamp | string
  reviewedAt?: Timestamp | string | null
  reviewedBy?: string | null
}

/**
 * Firestore path: payments/{paymentId}
 */
export type PaymentDoc = {
  id: string
  listingId: string
  buyerUid: string
  amount: PaymentAmount
  method: PaymentMethod
  txId: string
  status: PaymentStatus
  verifiedBy?: string | null
  createdAt: Timestamp | string
  verifiedAt?: Timestamp | string | null
}

export type SignedDocumentItem = {
  name: string
  path: string
  url: string
  expiresAt: string
}

export type SignedDocumentsResult =
  | {
      ok: true
      tier: 'basic' | 'full'
      amount: PaymentAmount
      ownerPhone: string
      ownerName: string
      expiresInSeconds: number
      documents: SignedDocumentItem[]
    }
  | {
      ok: false
      code:
        | 'unauthenticated'
        | 'admin_not_configured'
        | 'storage_not_configured'
        | 'payment_required'
        | 'payment_pending'
        | 'listing_not_found'
        | 'unknown'
      message: string
    }

export type AdminDocumentsResult =
  | {
      ok: true
      expiresInSeconds: number
      documents: SignedDocumentItem[]
    }
  | {
      ok: false
      code:
        | 'unauthenticated'
        | 'forbidden'
        | 'admin_not_configured'
        | 'storage_not_configured'
        | 'listing_not_found'
        | 'unknown'
      message: string
    }
