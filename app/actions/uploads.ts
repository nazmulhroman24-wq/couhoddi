'use server'

import { getAdminAuth, getAdminDb, isFirebaseAdminConfigured } from '@/lib/firebase-admin'
import { createUploadSignature, getCloudinaryConfig } from '@/lib/cloudinary'

export type UploadTicketResult =
  | {
      ok: true
      cloudName: string
      apiKey: string
      timestamp: number
      signature: string
      folder: string
      resourceType: 'image' | 'raw'
      /** Only set for private PDF documents; omitted for public images. */
      uploadType?: 'private'
    }
  | { ok: false; message: string }

/**
 * Issues a short-lived signed upload ticket for Cloudinary after verifying:
 * 1. The caller's Firebase ID token (Admin Auth)
 * 2. That the target listing exists, is still `pending`, and belongs to the caller
 *
 * The client uploads the file directly to Cloudinary with this signature, so file
 * bytes never pass through the Next.js server (no 4.5MB serverless body limit).
 */
export async function createUploadTicket(input: {
  idToken: string
  listingId: string
  kind: 'image' | 'doc'
}): Promise<UploadTicketResult> {
  const config = getCloudinaryConfig()
  if (!config) {
    return {
      ok: false,
      message: 'Cloudinary is not configured on the server. Set CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.',
    }
  }
  if (!isFirebaseAdminConfigured()) {
    return {
      ok: false,
      message: 'Firebase Admin SDK credentials are not configured on the server.',
    }
  }
  if (!input.idToken || !input.listingId) {
    return { ok: false, message: 'Authentication token and listing ID are required.' }
  }
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(input.listingId)) {
    return { ok: false, message: 'Invalid listing ID.' }
  }

  try {
    const decoded = await getAdminAuth().verifyIdToken(input.idToken)
    const listingSnap = await getAdminDb().collection('listings').doc(input.listingId).get()
    if (!listingSnap.exists) {
      return { ok: false, message: 'Listing not found.' }
    }
    const listing = listingSnap.data()
    if (listing?.submittedBy !== decoded.uid) {
      return { ok: false, message: 'You can only upload files for your own listing.' }
    }
    if (listing?.status !== 'pending') {
      return { ok: false, message: 'Only pending listings can be edited.' }
    }

    const isDoc = input.kind === 'doc'
    const timestamp = Math.floor(Date.now() / 1000)
    const folder = `couhoddi/listings/${input.listingId}/${isDoc ? 'docs' : 'images'}`
    const params: Record<string, string | number> = { timestamp, folder }
    if (isDoc) params.type = 'private'

    const signature = createUploadSignature(params, config.apiSecret)
    return {
      ok: true,
      cloudName: config.cloudName,
      apiKey: config.apiKey,
      timestamp,
      signature,
      folder,
      resourceType: isDoc ? 'raw' : 'image',
      uploadType: isDoc ? 'private' : undefined,
    }
  } catch (err) {
    console.error('createUploadTicket error:', err)
    return { ok: false, message: 'Failed to authorize upload.' }
  }
}
