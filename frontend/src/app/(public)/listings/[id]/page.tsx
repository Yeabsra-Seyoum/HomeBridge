import { notFound } from 'next/navigation';
import { getListingPageData } from '@/features/listings/api/listing';
import { ListingDetailClient } from '@/features/listings/components/ListingDetailClient';

interface Props {
  params: Promise<{ id: string }>;
}

export default async function ListingDetailPage({ params }: Props) {
  const { id } = await params;
  const data = await getListingPageData(id);
  if (!data) notFound();

  // The key gives every listing its own state and its own recorded view.
  return <ListingDetailClient key={id} {...data} />;
}
