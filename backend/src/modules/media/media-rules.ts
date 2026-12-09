import { Role } from '../../common/enums/role.enum';
import { MediaCategory, StorageProvider } from '../../generated/prisma/enums';

const MB = 1024 * 1024;

export const MAX_BULK_FILES = 10;

interface CategoryRule {
  /** Roles allowed to upload this kind of file */
  roles: Role[];
  mimeTypes: string[];
  maxBytes: number;
  provider: StorageProvider;
}

/**
 * Upload rules per category (RBAC matrix, "Media Storage Uploads"):
 * agents and companies upload listing photos, companies upload proof
 * documents, and contract signers (buyers and agents) upload signatures.
 */
export const MEDIA_RULES: Record<MediaCategory, CategoryRule> = {
  [MediaCategory.LISTING_IMAGE]: {
    roles: [Role.AGENT, Role.COMPANY],
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    maxBytes: 5 * MB,
    provider: StorageProvider.CLOUDINARY,
  },
  [MediaCategory.PROOF_DOC]: {
    roles: [Role.COMPANY],
    mimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
    maxBytes: 10 * MB,
    provider: StorageProvider.MINIO,
  },
  [MediaCategory.SIGNATURE]: {
    roles: [Role.BUYER, Role.AGENT],
    mimeTypes: ['image/png', 'image/jpeg'],
    maxBytes: 2 * MB,
    provider: StorageProvider.MINIO,
  },
};

/** Hard cap enforced by multer before a file reaches the service. */
export const MAX_UPLOAD_BYTES = Math.max(
  ...Object.values(MEDIA_RULES).map((rule) => rule.maxBytes),
);

export const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
};

const startsWith = (buffer: Buffer, bytes: number[], offset = 0) =>
  buffer.length >= offset + bytes.length &&
  bytes.every((byte, i) => buffer[offset + i] === byte);

const ascii = (text: string) => [...text].map((c) => c.charCodeAt(0));

/**
 * Detects the real file type from its first bytes. The Content-Type the
 * client sends is not trusted, so a renamed .exe can't pass as a .png.
 */
export function detectMimeType(buffer: Buffer): string | null {
  if (startsWith(buffer, [0xff, 0xd8, 0xff])) return 'image/jpeg';
  if (startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    return 'image/png';
  if (startsWith(buffer, ascii('RIFF')) && startsWith(buffer, ascii('WEBP'), 8))
    return 'image/webp';
  if (startsWith(buffer, ascii('%PDF-'))) return 'application/pdf';
  return null;
}
