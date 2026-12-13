import { notFound } from 'next/navigation';
import { getListingById, getSimilarListings } from '@/features/listings/api/listing';
import { ListingDetailClient } from '@/features/listings/components/ListingDetailClient';

interface Props {
  params: Promise<{ id: string }>;
}

export default async function ListingDetailPage({ params }: Props) {
  const { id }  = await params;
  const [listing, similar] = await Promise.all([
    getListingById(id),
    getSimilarListings(id),
  ]);

  if (!listing) notFound();

  return <ListingDetailClient listing={listing} similar={similar} />;
}
