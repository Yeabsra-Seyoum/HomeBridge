'use server';

import { cookies } from 'next/headers';
import { backendFetch } from '@/features/auth/server/backend';
import { SESSION_COOKIES } from '@/features/auth/server/session';
import { hasUploadedProof } from '../lib/proof';
import { validateProofFile } from '../schemas/company';
import type { VerificationState } from '../types/company';

// What GET /verification/status returns. Companies are reviewed by an admin,
// agents by their company; buyers and admins are never verified.
type BackendStatus = {
  role: 'ADMIN' | 'COMPANY' | 'AGENT' | 'BUYER';
  verificationRequired: boolean;
  verificationState: VerificationState | null;
  decisionReason: string | null;
  decidedAt: string | null;
  company?: {
    id: string;
    legalName: string;
    registrationNumber?: string;
    proofDocumentRef?: string;
    verificationState: VerificationState;
  };
};

export type VerificationStatus = BackendStatus & {
  // The uploaded proof document, for companies that have one.
  proofDocument: { name: string; url: string | null } | null;
};

export type StatusResult =
  | { ok: true; status: VerificationStatus }
  | { ok: false; status: number; message: string };

export type SubmitResult =
  | { ok: true }
  | {
      ok: false;
      field?: 'proof' | 'registrationNumber';
      message: string;
    };

async function accessToken() {
  const jar = await cookies();
  return jar.get(SESSION_COOKIES.access)?.value;
}

export async function getVerificationStatus(): Promise<StatusResult> {
  const token = await accessToken();
  if (!token) return { ok: false, status: 401, message: 'Sign in again.' };

  const result = await backendFetch<BackendStatus>('verification/status', {
    token,
  });
  if (!result.ok) {
    return { ok: false, status: result.status, message: result.message };
  }

  let proofDocument: VerificationStatus['proofDocument'] = null;
  const ref = result.data.company?.proofDocumentRef;
  if (result.data.role === 'COMPANY' && hasUploadedProof(ref)) {
    const file = await backendFetch<{ originalName: string; url: string | null }>(
      `media/${ref}`,
      { token },
    );
    proofDocument = file.ok
      ? { name: file.data.originalName, url: file.data.url }
      : { name: 'Uploaded document', url: null };
  }

  return { ok: true, status: { ...result.data, proofDocument } };
}

// Uploads the proof document, then sends it with the registration number for
// admin review. Used right after sign-up and to resubmit after a rejection.
export async function submitVerification(
  formData: FormData,
): Promise<SubmitResult> {
  const file = formData.get('file');
  const registrationNumber = String(
    formData.get('registrationNumber') ?? '',
  ).trim();

  const proof = file instanceof File && file.size > 0 ? file : null;
  const fileError = validateProofFile(proof);
  if (fileError) return { ok: false, field: 'proof', message: fileError };
  if (registrationNumber.length < 3) {
    return {
      ok: false,
      field: 'registrationNumber',
      message: 'Enter the company registration number',
    };
  }

  const token = await accessToken();
  if (!token) {
    return { ok: false, message: 'Your session ended. Sign in and try again.' };
  }

  const upload = new FormData();
  upload.append('category', 'PROOF_DOC');
  upload.append('file', proof!, proof!.name);
  const uploaded = await backendFetch<{ fileRef: string }>('media/upload', {
    method: 'POST',
    body: upload,
    token,
  });
  if (!uploaded.ok) {
    if (uploaded.status === 400 || uploaded.status === 413) {
      return {
        ok: false,
        field: 'proof',
        message: 'Upload a PDF, JPG, or PNG file up to 10 MB.',
      };
    }
    return {
      ok: false,
      message:
        uploaded.status === 0
          ? uploaded.message
          : "We couldn't store your document right now. Try again in a few minutes.",
    };
  }

  const submitted = await backendFetch('verification/submit', {
    method: 'POST',
    token,
    body: { proofDocumentRef: uploaded.data.fileRef, registrationNumber },
  });
  if (!submitted.ok) {
    if (
      submitted.status === 409 &&
      /registration number/i.test(submitted.message)
    ) {
      return {
        ok: false,
        field: 'registrationNumber',
        message: 'This registration number is already registered on HomeBridge.',
      };
    }
    if (submitted.status === 409) {
      return { ok: false, message: 'Your company is already verified.' };
    }
    return {
      ok: false,
      message: "We couldn't send your document for review. Try again.",
    };
  }

  return { ok: true };
}
