// Placeholder sent as the proof document when the company account is created,
// before the real file can be uploaded (uploads need a signed-in account).
export const PROOF_PENDING = 'pending-upload';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// True when the company has a real uploaded document, not the placeholder.
export function hasUploadedProof(ref: string | null | undefined) {
  return Boolean(ref && UUID.test(ref));
}
