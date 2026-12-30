'use server'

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
      /** Signed restriction: comma-separated extensions Cloudinary will accept. */
      allowedFormats: string
      /**
       * Client-side size limit in bytes. NOT signed and NOT sent to Cloudinary:
       * `max_file_size` is not part of Cloudinary's signed upload payload, and
       * including it in the signature causes "Invalid Signature (401)".
       */
      maxFileSize: number
    }
  | { ok: false; message: string }

/**
 * Issues a short-lived signed upload ticket for Cloudinary after verifying:
 * 1. The caller's Firebase ID token (Admin Auth)
 * 2. That the target listing exists, is still `pending`, and belongs to the caller
 *
 * The client uploads the file directly to Cloudinary with this signature, so file
 * bytes never pass through the Next.js server (no 4.5MB serverless body limit).
 *
 * NOTE: dependencies are imported dynamically inside try/catch so a server setup
 * problem returns a readable error instead of an opaque 500 in production.
 */
export async function createUploadTicket(input: {
  idToken: string
  listingId: string
  kind: 'image' | 'doc'
}): Promise<UploadTicketResult> {
  try {
    const [{ getCloudinaryConfig, getMissingCloudinaryEnv, createUploadSignature }, admin] =
      await Promise.all([import('@/lib/cloudinary'), import('@/lib/firebase-admin')])

    const missingCloudinary = getMissingCloudinaryEnv()
    if (missingCloudinary.length > 0) {
      return {
        ok: false,
        message: `Cloudinary is not configured on the server. Missing env: ${missingCloudinary.join(', ')}.`,
      }
    }
    const config = getCloudinaryConfig()
    if (!config) {
      return {
        ok: false,
        message: 'Cloudinary is not configured on the server.',
      }
    }

    const missingAdmin = admin.getMissingAdminEnv()
    if (missingAdmin.length > 0) {
      return {
        ok: false,
        message: `Firebase Admin SDK credentials are not configured on the server. Missing/invalid env: ${missingAdmin.join(', ')}.`,
      }
    }

    if (!input || !input.idToken || !input.listingId) {
      return { ok: false, message: 'Authentication token and listing ID are required.' }
    }
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(input.listingId)) {
      return { ok: false, message: 'Invalid listing ID.' }
    }

    const decoded = await admin.getAdminAuth().verifyIdToken(input.idToken)
    const listingSnap = await admin.getAdminDb().collection('listings').doc(input.listingId).get()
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
    const allowedFormats = isDoc ? 'pdf' : 'jpg,jpeg,png,webp'
    const maxFileSize = isDoc ? 25 * 1024 * 1024 : 5 * 1024 * 1024
    const params: Record<string, string | number> = {
      timestamp,
      folder,
      allowed_formats: allowedFormats,
    }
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
      allowedFormats,
      maxFileSize,
    }
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err)
    console.error('createUploadTicket error:', err)
    return { ok: false, message: `Upload authorization failed: ${detail}` }
  }
}
