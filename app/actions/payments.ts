'use server'

import { FieldValue } from 'firebase-admin/firestore'
import { getAdminAuth, getAdminDb, isFirebaseAdminConfigured } from '@/lib/firebase-admin'
import type {
  CreatePaymentResult,
  ListingDoc,
  PaymentAmount,
  PaymentDoc,
  PaymentMethod,
  PaymentMode,
} from '@/lib/types'

const ALLOWED_AMOUNTS: PaymentAmount[] = [200, 300, 500]
const ALLOWED_METHODS: PaymentMethod[] = ['bkash', 'nagad']
const BASIC_MIN_TOTAL = 300
const FULL_MIN_TOTAL = 500

/**
 * Payment mode comes from server env `PAYMENT_MODE`:
 * - 'sandbox' (default): simulated test payment, no real money moves. A test TrxID
 *   (`SBX-...`) is generated server-side.
 * - 'manual': buyer sends money via bKash/Nagad Send Money and submits the real TrxID.
 */
function getPaymentMode(): PaymentMode {
  return process.env.PAYMENT_MODE === 'manual' ? 'manual' : 'sandbox'
}

function generateSandboxTxId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = ''
  for (let i = 0; i < 10; i++) {
    out += chars[Math.floor(Math.random() * chars.length)]
  }
  return `SBX-${out}`
}

/**
 * Creates a payment record for the signed-in buyer.
 * Payments unlock documents immediately (no admin approval step); the admin panel
 * only lists payment details for reference.
 *
 * All validation happens server-side (the client can never write `payments` directly):
 * - listing exists and is approved
 * - amount is one of 200/300/500 and matches the buyer's current unlock state
 * - no duplicate TrxID (manual mode)
 */
export async function createPayment(input: {
  idToken: string
  listingId: string
  amount: PaymentAmount
  method: PaymentMethod
  txId?: string
}): Promise<CreatePaymentResult> {
  if (!isFirebaseAdminConfigured()) {
    return {
      ok: false,
      code: 'admin_not_configured',
      message: 'Payments are not configured on the server (Firebase Admin SDK missing).',
    }
  }
  if (!input || !input.idToken) {
    return { ok: false, code: 'unauthenticated', message: 'Sign in required to make a payment.' }
  }
  if (!input.listingId || !/^[A-Za-z0-9_-]{1,64}$/.test(input.listingId)) {
    return { ok: false, code: 'invalid_input', message: 'Invalid listing ID.' }
  }

  const amount = Number(input.amount) as PaymentAmount
  if (!ALLOWED_AMOUNTS.includes(amount)) {
    return { ok: false, code: 'invalid_input', message: 'Invalid payment amount.' }
  }
  if (!ALLOWED_METHODS.includes(input.method)) {
    return { ok: false, code: 'invalid_input', message: 'Invalid payment method.' }
  }

  const mode = getPaymentMode()
  let txId = ''
  if (mode === 'manual') {
    txId = (input.txId ?? '').trim()
    if (txId.length < 6 || txId.length > 64) {
      return {
        ok: false,
        code: 'invalid_input',
        message: 'Enter a valid transaction ID (6-64 characters).',
      }
    }
  }

  try {
    const decoded = await getAdminAuth().verifyIdToken(input.idToken)
    const uid = decoded.uid
    const db = getAdminDb()

    const listingSnap = await db.collection('listings').doc(input.listingId).get()
    if (!listingSnap.exists) {
      return { ok: false, code: 'listing_not_found', message: 'Listing not found.' }
    }
    const listing = listingSnap.data() as ListingDoc
    if (listing.status !== 'approved') {
      return {
        ok: false,
        code: 'listing_not_approved',
        message: 'This listing is not available for purchase.',
      }
    }

    const paymentsCol = db.collection('payments')
    const existingSnap = await paymentsCol
      .where('buyerUid', '==', uid)
      .where('listingId', '==', input.listingId)
      .get()
    const existing = existingSnap.docs.map((d) => ({ ...(d.data() as PaymentDoc), id: d.id }))

    const totalPaid = existing
      .filter((p) => p.status === 'verified')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0)

    if (totalPaid >= FULL_MIN_TOTAL) {
      return {
        ok: false,
        code: 'already_unlocked',
        message: 'All documents are already unlocked for this listing.',
      }
    }
    if (amount === 300 && totalPaid >= BASIC_MIN_TOTAL) {
      return {
        ok: false,
        code: 'already_unlocked',
        message: 'Basic pack is already unlocked. Use the upgrade option for the full pack.',
      }
    }
    if (amount === 200 && totalPaid < BASIC_MIN_TOTAL) {
      return {
        ok: false,
        code: 'invalid_input',
        message: 'The upgrade payment is only available after the Basic pack is purchased.',
      }
    }

    if (mode === 'sandbox') {
      txId = generateSandboxTxId()
    } else {
      const dupSnap = await paymentsCol.where('txId', '==', txId).limit(1).get()
      if (!dupSnap.empty) {
        return {
          ok: false,
          code: 'duplicate_tx',
          message: 'This transaction ID has already been submitted.',
        }
      }
    }

    const docRef = await paymentsCol.add({
      listingId: input.listingId,
      buyerUid: uid,
      buyerName: decoded.name || decoded.email || '',
      buyerEmail: decoded.email ?? null,
      amount,
      method: input.method,
      txId,
      // Instant unlock: every new payment is recorded as verified right away.
      status: 'verified',
      mode,
      verifiedBy: null,
      createdAt: FieldValue.serverTimestamp(),
      verifiedAt: FieldValue.serverTimestamp(),
    })

    return {
      ok: true,
      paymentId: docRef.id,
      txId,
      status: 'verified',
      amount,
      mode,
    }
  } catch (err) {
    console.error('createPayment error:', err)
    return { ok: false, code: 'unknown', message: 'Failed to submit payment. Please try again.' }
  }
}
