import type { Metadata } from 'next';
import { AdminListingsView } from '@/features/admin/components/AdminListingsView';
import { getAdminListings } from '@/features/admin/api/admin';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Listing moderation | HomeBridge' };
export default async function AdminListingsPage() {
  const listings = await getAdminListings();
  return <AdminListingsView listings={listings} />;
}
