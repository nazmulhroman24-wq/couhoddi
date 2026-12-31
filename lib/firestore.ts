'use client'

import {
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
  PaymentDoc,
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
  // Size is checked here because Cloudinary's signed upload does not accept a
  // `max_file_size` field (including it breaks the signature).
  if (file.size > ticket.maxFileSize) {
    const limitMb = Math.round(ticket.maxFileSize / (1024 * 1024))
    throw new Error(`"${file.name}" is larger than the ${limitMb} MB limit.`)
  }

  const form = new FormData()
  form.append('file', file)
  form.append('api_key', ticket.apiKey)
  form.append('timestamp', String(ticket.timestamp))
  form.append('signature', ticket.signature)
  form.append('folder', ticket.folder)
  if (ticket.uploadType) form.append('type', ticket.uploadType)
  form.append('allowed_formats', ticket.allowedFormats)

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

  // 1. Public document: only data that is safe to show to every visitor once approved.
  await setDoc(listingRef, {
    id,
    title: input.title ?? '',
    ownerName: input.ownerName,
    possession: input.possession,
    landType: input.landType ?? '',
    price: input.price,
    size: input.size,
    sizeUnit: input.sizeUnit,
    district: input.district,
    upazila: input.upazila,
    mouza: input.mouza,
    mapsLink: input.mapsLink ?? '',
    description: input.description ?? '',
    images: input.images,
    docCount: input.docPaths.length,
    status: 'pending' satisfies ListingStatus,
    submittedBy: input.submittedBy,
    createdAt: serverTimestamp(),
    reviewedAt: null,
    reviewedBy: null,
  })

  // 2. Private document (owner-only while pending): contact details, dag/khatian
  // numbers (revealed only after payment) and protected PDF IDs.
  // Written in a separate call so security rules can verify the parent listing exists.
  await setDoc(doc(db, 'listings', id, 'private', 'info'), {
    ownerPhone: input.ownerPhone,
    ownerNid: input.ownerNid ?? '',
    docPaths: input.docPaths,
    dagNo: input.dagNo,
    khatianNo: input.khatianNo,
  })

  return id
}

/**
 * Attaches uploaded media to a listing the caller owns (status must still be pending,
 * enforced by firestore.rules).
 * - `images` are public and stored on the listing document.
 * - `docPaths` are protected Cloudinary IDs and stored in `listings/{id}/private/info`.
 */
export async function updateListingMedia(
  listingId: string,
  media: { images?: string[]; docPaths?: string[] },
): Promise<void> {
  if (media.images) {
    await updateDoc(doc(db, 'listings', listingId), { images: media.images })
  }
  if (media.docPaths) {
    await setDoc(
      doc(db, 'listings', listingId, 'private', 'info'),
      { docPaths: media.docPaths },
      { merge: true },
    )
    await updateDoc(doc(db, 'listings', listingId), { docCount: media.docPaths.length })
  }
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

export async function getApprovedListingById(listingId: string): Promise<ListingDoc | null> {
  const snap = await getDoc(doc(db, 'listings', listingId))
  if (!snap.exists()) return null
  const data = snap.data() as ListingDoc
  if (data.status !== 'approved') return null
  return { ...data, id: snap.id }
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
