'use server';

import { matchesSignerName } from '../utils/signature';
import { findDemoContract, getContract } from './contracts';

// Signs the contract for the buyer. Replace the body with a call to
// PATCH /contracts/:id once the backend stores signatures. In the demo the
// agent has always signed first, so the contract becomes SIGNED.
export async function signContract(
  contractId: string,
  typedName: string,
): Promise<{ signedAt: string }> {
  const contract = findDemoContract(contractId);
  if (
    !contract ||
    contract.state !== 'AWAITING_SIGNATURES' ||
    contract.buyerHasSigned
  ) {
    throw new Error('This contract cannot be signed.');
  }
  const detail = await getContract(contractId);
  if (!detail || !matchesSignerName(typedName, detail.buyerName)) {
    throw new Error('The typed name does not match the name on the contract.');
  }

  await new Promise((resolve) => setTimeout(resolve, 600));

  const signedAt = new Date().toISOString();
  contract.buyerHasSigned = true;
  contract.state = 'SIGNED';
  contract.updatedAt = signedAt;
  return { signedAt };
}
