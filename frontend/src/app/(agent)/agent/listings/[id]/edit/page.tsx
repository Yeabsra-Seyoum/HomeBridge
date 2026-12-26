import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AppButton } from '@/components/Blocks/Button';
import { AppEmptyState } from '@/components/Blocks/EmptyState';
import { AgentListingForm } from '@/features/agent/components/AgentListingForm';
import { getMyListing } from '@/features/agent/api/listings';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Edit listing | HomeBridge' };

export default async function AgentEditListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const listing = await getMyListing((await params).id);
  if (!listing) notFound();

  // The backend refuses other states too (SRS OQ-07).
  if (listing.state !== 'DRAFT' && listing.state !== 'REJECTED') {
    return (
      <AppEmptyState
        title="This listing can't be edited"
        description="Only drafts and rejected listings can be changed."
        action={
          <AppButton href="/agent/listings" variant="primary" size="sm">
            Back to my listings
          </AppButton>
        }
      />
    );
  }
  // A new key reloads the form after its photos changed on the server.
  const photosKey = listing.images.map((image) => image.id).join();
  return <AgentListingForm key={photosKey} listing={listing} />;
}
