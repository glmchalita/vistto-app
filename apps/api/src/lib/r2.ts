import { S3Client } from '@aws-sdk/client-s3'

// Cloudflare R2 speaks the S3 API, so the AWS SDK works unchanged.
// R2 has no concept of regions; 'auto' is what Cloudflare documents for the SDK.
const endpoint = process.env.R2_ENDPOINT
const accessKeyId = process.env.R2_ACCESS_KEY_ID
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY

export const R2_BUCKET = process.env.R2_BUCKET ?? 'vistto'

// The document vault is optional at boot: the API must still start (and every
// other route keep working) when R2 credentials are not configured.
export const isR2Configured = Boolean(endpoint && accessKeyId && secretAccessKey)

export const r2 = isR2Configured
  ? new S3Client({
      region: 'auto',
      endpoint,
      credentials: {
        accessKeyId: accessKeyId as string,
        secretAccessKey: secretAccessKey as string,
      },
    })
  : null

export function buildStorageKey(userId: string, propertyId: string, fileName: string) {
  const safeName = fileName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9.\-_]/g, '_')
    .slice(-80)
  return `users/${userId}/properties/${propertyId}/${Date.now()}-${safeName}`
}
