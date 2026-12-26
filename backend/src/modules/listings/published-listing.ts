import {
  ListingState,
  Prisma,
  VerificationState,
} from '../../generated/prisma/client';

/**
 * The publication rule (FR-014, IR-002): only APPROVED listings of APPROVED
 * companies are public. Every public or buyer query must use this filter.
 */
export const PUBLISHED_LISTING_WHERE = {
  state: ListingState.APPROVED,
  deletedAt: null,
  company: { verificationState: VerificationState.APPROVED },
} satisfies Prisma.ListingWhereInput;

/** The same rule for a listing that is already loaded. */
export function isPublished(listing: {
  state: ListingState;
  deletedAt: Date | null;
  company: { verificationState: VerificationState };
}): boolean {
  return (
    listing.state === ListingState.APPROVED &&
    listing.deletedAt === null &&
    listing.company.verificationState === VerificationState.APPROVED
  );
}
