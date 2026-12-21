'use client'

import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import type { User as FirebaseUser } from 'firebase/auth'
import { db } from '@/lib/firebase'
import { createUploadTicket, type UploadTicketResult } from '@/app/actions/uploads'
import type {
  ListingDoc,
  ListingStatus,
  PaymentAmount,
  PaymentDoc,
  PaymentMethod,
  PaymentStatus,
  SizeUnit,
  UserDoc,
  UserRole,
} from '@/lib/types'

/**
 * Creates or syncs `users/{uid}` in Firestore upon sign-in.
 * Preserves existing `role` so users cannot accidentally overwrite their role.
 */
export async function upsertUserProfile(
  fbUser: FirebaseUser,
  defaultRole: UserRole = 'buyer',
): Promise<UserDoc> {
  const userRef = doc(db, 'users', fbUser.uid)
  const snap = await getDoc(userRef)

  const hasGoogle = fbUser.providerData.some((p) => p.providerId === 'google.com')
  const hasPhone =
    Boolean(fbUser.phoneNumber) || fbUser.providerData.some((p) => p.providerId === 'phone')

  if (!snap.exists()) {
    const newProfile: Omit<UserDoc, 'createdAt'> & { createdAt: ReturnType<typeof serverTimestamp> } =
      {
        uid: fbUser.uid,
        role: defaultRole,
        name: fbUser.displayName || fbUser.phoneNumber || fbUser.email || 'User',
        phone: fbUser.phoneNumber ?? null,
        email: fbUser.email ?? null,
        photoURL: fbUser.photoURL ?? null,
        phoneVerified: hasPhone,
        googleVerified: hasGoogle,
        createdAt: serverTimestamp(),
      }
    await setDoc(userRef, newProfile)
    return {
      ...newProfile,
      createdAt: new Date().toISOString(),
    }
  }

  const existing = snap.data() as UserDoc
  const updates = {
    name: fbUser.displayName || existing.name,
    phone: fbUser.phoneNumber ?? existing.phone ?? null,
    email: fbUser.email ?? existing.email ?? null,
    photoURL: fbUser.photoURL ?? existing.photoURL ?? null,
    phoneVerified: existing.phoneVerified || hasPhone,
    googleVerified: existing.googleVerified || hasGoogle,
  }
  await updateDoc(userRef, updates)

  return {
    ...existing,
    ...updates,
  }
}

export function generateListingId(): string {
  // 8 random digits: low collision probability for setDoc (which would overwrite on clash)
  const num = Math.floor(10000000 + Math.random() * 89999999)
  return `CH-${num}`
}

type CloudinaryUploadResponse = {
  secure_url: string
  public_id: string
}

async function uploadWithTicket(file: File, ticket: Extract<UploadTicketResult, { ok: true }>): Promise<CloudinaryUploadResponse> {
  const form = new FormData()
  form.append('file', file)
  form.append('api_key', ticket.apiKey)
  form.append('timestamp', String(ticket.timestamp))
  form.append('signature', ticket.signature)
  form.append('folder', ticket.folder)
  if (ticket.uploadType) form.append('type', ticket.uploadType)

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${ticket.cloudName}/${ticket.resourceType}/upload`,
    { method: 'POST', body: form },
  )
  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    throw new Error(`Cloudinary upload failed (${res.status}): ${detail}`)
  }
  return (await res.json()) as CloudinaryUploadResponse
}

/**
 * Uploads public listing photos directly to Cloudinary (`couhoddi/listings/{listingId}/images`).
 * Returns public delivery URLs for `images[]`.
 */
export async function uploadListingPhotos(
  listingId: string,
  files: File[],
  idToken: string,
): Promise<string[]> {
  if (files.length === 0) return []
  const ticket = await createUploadTicket({ idToken, listingId, kind: 'image' })
  if (!ticket.ok) throw new Error(ticket.message)
  const urls: string[] = []
  for (const file of files) {
    const uploaded = await uploadWithTicket(file, ticket)
    urls.push(uploaded.secure_url)
  }
  return urls
}

/**
 * Uploads protected PDF documents to Cloudinary as private raw assets.
 * IMPORTANT: Returns ONLY Cloudinary public IDs (`docPaths[]`), NEVER public URLs.
 * Buyers get time-limited signed download URLs from the server action.
 */
export async function uploadListingDocs(
  listingId: string,
  files: File[],
  idToken: string,
): Promise<string[]> {
  if (files.length === 0) return []
  const ticket = await createUploadTicket({ idToken, listingId, kind: 'doc' })
  if (!ticket.ok) throw new Error(ticket.message)
  const publicIds: string[] = []
  for (const file of files) {
    const uploaded = await uploadWithTicket(file, ticket)
    publicIds.push(uploaded.public_id)
  }
  return publicIds
}

export type CreateListingInput = {
  id?: string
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
  docPaths: string[]
  submittedBy: string
}

export async function createListing(input: CreateListingInput): Promise<string> {
  const id = input.id || generateListingId()
  const listingRef = doc(db, 'listings', id)

  await setDoc(listingRef, {
    id,
    title: input.title ?? '',
    ownerName: input.ownerName,
    ownerPhone: input.ownerPhone,
    ownerNid: input.ownerNid ?? '',
    possession: input.possession,
    landType: input.landType ?? '',
    price: input.price,
    size: input.size,
    sizeUnit: input.sizeUnit,
    district: input.district,
    upazila: input.upazila,
    mouza: input.mouza,
    mapsLink: input.mapsLink ?? '',
    dagNo: input.dagNo,
    khatianNo: input.khatianNo,
    description: input.description ?? '',
    images: input.images,
    status: 'pending' satisfies ListingStatus,
    docPaths: input.docPaths,
    submittedBy: input.submittedBy,
    createdAt: serverTimestamp(),
    reviewedAt: null,
    reviewedBy: null,
  })

  return id
}

/**
 * Attaches uploaded media to a listing the caller owns (status must still be pending,
 * enforced by firestore.rules). Called after the listing doc exists so Storage rules
 * can verify ownership via the listing document.
 */
export async function updateListingMedia(
  listingId: string,
  media: { images?: string[]; docPaths?: string[] },
): Promise<void> {
  await updateDoc(doc(db, 'listings', listingId), media)
}

export async function getApprovedListings(): Promise<ListingDoc[]> {
  const q = query(
    collection(db, 'listings'),
    where('status', '==', 'approved'),
    orderBy('createdAt', 'desc'),
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ ...(d.data() as ListingDoc), id: d.id }))
}

export async function getAllListings(): Promise<ListingDoc[]> {
  const q = query(collection(db, 'listings'), orderBy('createdAt', 'desc'))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ ...(d.data() as ListingDoc), id: d.id }))
}

export async function updateListingStatus(
  listingId: string,
  status: ListingStatus,
  adminUid: string,
): Promise<void> {
  await updateDoc(doc(db, 'listings', listingId), {
    status,
    reviewedAt: serverTimestamp(),
    reviewedBy: adminUid,
  })
}

export async function submitPayment(input: {
  listingId: string
  buyerUid: string
  amount: PaymentAmount
  method: PaymentMethod
  txId: string
}): Promise<string> {
  const docRef = await addDoc(collection(db, 'payments'), {
    listingId: input.listingId,
    buyerUid: input.buyerUid,
    amount: input.amount,
    method: input.method,
    txId: input.txId.trim(),
    status: 'pending' satisfies PaymentStatus,
    verifiedBy: null,
    createdAt: serverTimestamp(),
    verifiedAt: null,
  })
  return docRef.id
}

export async function getBuyerPaymentsForListing(
  buyerUid: string,
  listingId: string,
): Promise<PaymentDoc[]> {
  const q = query(
    collection(db, 'payments'),
    where('buyerUid', '==', buyerUid),
    where('listingId', '==', listingId),
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ ...(d.data() as PaymentDoc), id: d.id }))
}

export async function getAllPayments(): Promise<PaymentDoc[]> {
  const q = query(collection(db, 'payments'), orderBy('createdAt', 'desc'))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ ...(d.data() as PaymentDoc), id: d.id }))
}

export async function updatePaymentStatus(
  paymentId: string,
  status: PaymentStatus,
  adminUid: string,
): Promise<void> {
  await updateDoc(doc(db, 'payments', paymentId), {
    status,
    verifiedBy: adminUid,
    verifiedAt: serverTimestamp(),
  })
}
