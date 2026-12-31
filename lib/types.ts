import type { Timestamp } from 'firebase/firestore'

export type UserRole = 'seller' | 'buyer' | 'admin'

export type SizeUnit = 'shatak' | 'acre'

export type ListingStatus = 'pending' | 'approved' | 'rejected'

export type PaymentMethod = 'bkash' | 'nagad'

/**
 * 300 = Basic pack, 500 = Full pack, 200 = upgrade from Basic to Full.
 * Tier is derived server-side from the SUM of verified payments.
 */
export type PaymentAmount = 200 | 300 | 500

/** Statuses are kept for legacy records; new payments are created as `verified` (instant unlock). */
export type PaymentStatus = 'pending' | 'verified' | 'rejected'

/** sandbox = simulated test payment (no real money), manual = buyer sends money & submits TrxID */
export type PaymentMode = 'sandbox' | 'manual'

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
 * PUBLIC document — readable by anyone once `status == 'approved'`.
 * NEVER store ownerPhone, ownerNid, docPaths, dagNo or khatianNo here; those live in
 * `listings/{listingId}/private/info`.
 */
export type ListingDoc = {
  id: string
  title?: string
  ownerName: string
  possession: string
  landType?: string
  price: number
  size: number
  sizeUnit: SizeUnit
  district: string
  upazila: string
  mouza: string
  mapsLink?: string
  /** @deprecated legacy field kept only for reading old documents; never written anymore. */
  dagNo?: string
  /** @deprecated legacy field kept only for reading old documents; never written anymore. */
  khatianNo?: string
  description?: string
  images: string[]
  /** Public count of attached PDFs (the files themselves stay private). */
  docCount?: number
  status: ListingStatus
  submittedBy: string
  createdAt: Timestamp | string
  reviewedAt?: Timestamp | string | null
  reviewedBy?: string | null
  /** @deprecated legacy field kept only for reading old documents; never written anymore. */
  ownerPhone?: string
  /** @deprecated legacy field kept only for reading old documents; never written anymore. */
  ownerNid?: string
  /** @deprecated legacy field kept only for reading old documents; never written anymore. */
  docPaths?: string[]
}

/**
 * Firestore path: listings/{listingId}/private/info
 * Only readable by the listing owner (while pending) and admins.
 * `docPaths` stores raw Cloudinary public IDs of private raw assets like
 * "couhoddi/listings/CH-10247/docs/abc123-khatian.pdf" — NEVER public download URLs.
 */
export type ListingPrivateDoc = {
  ownerPhone: string
  ownerNid: string
  docPaths: string[]
  dagNo: string
  khatianNo: string
}

/**
 * Firestore path: payments/{paymentId}
 * Written ONLY by the server action `createPayment` (Admin SDK).
 */
export type PaymentDoc = {
  id: string
  listingId: string
  buyerUid: string
  buyerName?: string
  buyerEmail?: string | null
  amount: PaymentAmount
  method: PaymentMethod
  txId: string
  status: PaymentStatus
  mode?: PaymentMode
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
      /** Total verified amount (BDT) for this buyer + listing. */
      amount: number
      ownerPhone: string
      ownerName: string
      /** Revealed only after payment, same as the owner's phone number. */
      dagNo: string
      khatianNo: string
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
        | 'listing_not_found'
        | 'listing_not_approved'
        | 'unknown'
      message: string
    }

export type AdminDocumentsResult =
  | {
      ok: true
      expiresInSeconds: number
      ownerPhone: string
      ownerNid: string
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

/** Listing row returned to admins: public listing merged with its private info. */
export type AdminListingRow = ListingDoc & {
  ownerPhone: string
  ownerNid: string
  docPaths: string[]
  docCount: number
  dagNo: string
  khatianNo: string
}

export type AdminListingsResult =
  | { ok: true; listings: AdminListingRow[] }
  | {
      ok: false
      code: 'unauthenticated' | 'forbidden' | 'admin_not_configured' | 'unknown'
      message: string
    }

export type CreatePaymentResult =
  | {
      ok: true
      paymentId: string
      txId: string
      status: PaymentStatus
      amount: PaymentAmount
      mode: PaymentMode
    }
  | {
      ok: false
      code:
        | 'unauthenticated'
        | 'admin_not_configured'
        | 'invalid_input'
        | 'listing_not_found'
        | 'listing_not_approved'
        | 'duplicate_tx'
        | 'already_unlocked'
        | 'unknown'
      message: string
    }
