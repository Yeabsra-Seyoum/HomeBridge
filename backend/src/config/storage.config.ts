import { registerAs } from '@nestjs/config';

/**
 * Listing photos go to Cloudinary (public CDN). Proof documents and
 * signatures go to a private MinIO bucket, served via signed URLs.
 */
export default registerAs('storage', () => ({
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_FOLDER || 'homebridge',
  },
  minio: {
    endPoint: process.env.MINIO_ENDPOINT || 'localhost',
    port: parseInt(process.env.MINIO_PORT || '9000', 10),
    useSSL: process.env.MINIO_USE_SSL === 'true',
    accessKey: process.env.MINIO_ACCESS_KEY || '',
    secretKey: process.env.MINIO_SECRET_KEY || '',
    bucket: process.env.MINIO_BUCKET || 'homebridge-private',
    // Host browsers use for signed links, when it differs from MINIO_ENDPOINT
    // (e.g. the API reaches http://minio:9000 inside Docker)
    publicUrl: process.env.MINIO_PUBLIC_URL || '',
    // How long a signed download link for a private file stays valid
    signedUrlTtlSeconds: parseInt(
      process.env.MINIO_SIGNED_URL_TTL_SECONDS || '600',
      10,
    ),
  },
}));
