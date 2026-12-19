'use server';
// Signs a contract for the authenticated buyer/agent via
// POST /contracts/:id/sign. The signature reference records how the
// signature was captured (typed full name) because the UI collects consent by
// typing the signer's name rather than uploading an image.
import { cookies } from 'next/headers';
import { backendFetch } from '@/features/auth/server/backend';
import { SESSION_COOKIES } from '@/features/auth/server/session';
import { getContract } from './contracts';
import { matchesSignerName } from '../utils/signature';

async function token() {
  const jar = await cookies();
  return jar.get(SESSION_COOKIES.access)?.value;
}

export async function signContract(
  contractId: string,
  typedName: string,
): Promise<{ signedAt: string }> {
  const detail = await getContract(contractId);
  if (
    !detail ||
    detail.state !== 'AWAITING_SIGNATURES' ||
    detail.buyerHasSigned
  ) {
    throw new Error('This contract cannot be signed.');
  }
  if (!matchesSignerName(typedName, detail.buyerName)) {
    throw new Error('The typed name does not match the name on the contract.');
  }
  const result = await backendFetch(`contracts/${contractId}/sign`, {
    method: 'POST',
    token: await token(),
    body: { signatureImageRef: `typed:${typedName.trim()}` },
  });
  if (!result.ok) {
    throw new Error(
      result.status === 0
        ? result.message
        : 'Signing failed. Try again in a moment.',
    );
  }
  return { signedAt: new Date().toISOString() };
}
