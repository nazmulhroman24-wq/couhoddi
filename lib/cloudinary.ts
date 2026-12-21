import { v2 as cloudinary } from 'cloudinary'

export type CloudinaryConfig = {
  cloudName: string
  apiKey: string
  apiSecret: string
}

/** Returns Cloudinary credentials from env, or null if any are missing. Server-only. */
export function getCloudinaryConfig(): CloudinaryConfig | null {
  const cloudName =
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME
  const apiKey = process.env.CLOUDINARY_API_KEY
  const apiSecret = process.env.CLOUDINARY_API_SECRET
  if (!cloudName || !apiKey || !apiSecret) return null
  return { cloudName, apiKey, apiSecret }
}

export function isCloudinaryConfigured(): boolean {
  return getCloudinaryConfig() !== null
}

function configure(config: CloudinaryConfig) {
  cloudinary.config({
    cloud_name: config.cloudName,
    api_key: config.apiKey,
    api_secret: config.apiSecret,
    secure: true,
  })
}

/** Signs upload parameters for a direct (client → Cloudinary) signed upload. */
export function createUploadSignature(
  params: Record<string, string | number>,
  apiSecret: string,
): string {
  return cloudinary.utils.api_sign_request(params, apiSecret)
}

/**
 * Builds a time-limited download URL for a private raw asset (PDF documents).
 * `expiresAtSeconds` is a Unix timestamp in seconds.
 */
export function createPrivateDownloadUrl(publicId: string, expiresAtSeconds: number): string {
  const config = getCloudinaryConfig()
  if (!config) throw new Error('Cloudinary is not configured.')
  configure(config)
  return cloudinary.utils.private_download_url(publicId, '', {
    resource_type: 'raw',
    type: 'private',
    expires_at: expiresAtSeconds,
  })
}
