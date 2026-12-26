const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// True when the company has a real uploaded document. Accounts created before
// the document became part of sign-up may hold a placeholder instead.
export function hasUploadedProof(ref: string | null | undefined) {
  return Boolean(ref && UUID.test(ref));
}
