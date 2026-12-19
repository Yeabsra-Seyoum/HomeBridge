'use server';
// Listing image uploads: POST /media/upload-multiple (agents and companies,
// JPEG/PNG/WebP up to 5 MB each, at most 10 files) returning the stored
// fileRefs the create-listing call references.
import { cookies } from 'next/headers';
import { backendFetch } from '@/features/auth/server/backend';
import { SESSION_COOKIES } from '@/features/auth/server/session';

export type UploadedImage = { fileRef: string; originalName: string };

export type UploadImagesResult =
  | { ok: true; images: UploadedImage[] }
  | { ok: false; message: string };

async function token() {
  const jar = await cookies();
  return jar.get(SESSION_COOKIES.access)?.value;
}

export async function uploadListingImages(
  files: File[],
): Promise<UploadImagesResult> {
  const usable = files.filter(
    (file) => file.size > 0 && file.type.startsWith('image/'),
  );
  if (usable.length === 0) {
    return { ok: false, message: 'Choose at least one image to upload.' };
  }
  if (usable.length > 10) {
    return { ok: false, message: 'Upload at most 10 images per listing.' };
  }
  for (const file of usable) {
    if (file.size > 5 * 1024 * 1024) {
      return {
        ok: false,
        message: `"${file.name}" is larger than 5 MB.`,
      };
    }
  }
  const form = new FormData();
  for (const file of usable) form.append('files', file, file.name);
  const result = await backendFetch<
    Array<{ fileRef: string; originalName: string }>
  >('media/upload-multiple', {
    method: 'POST',
    token: await token(),
    body: form,
  });
  if (result.ok) {
    return {
      ok: true,
      images: (result.data ?? []).map((asset) => ({
        fileRef: asset.fileRef,
        originalName: asset.originalName,
      })),
    };
  }
  if (result.status === 0) return { ok: false, message: result.message };
  if (result.status === 413 || result.status === 400) {
    return {
      ok: false,
      message: 'Upload JPEG, PNG or WebP images up to 5 MB each.',
    };
  }
  return { ok: false, message: 'The upload failed. Try again in a moment.' };
}
