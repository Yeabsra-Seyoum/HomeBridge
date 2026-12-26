import type { Metadata } from 'next';
import { AdminListingsView } from '@/features/admin/components/AdminListingsView';
import { getAdminListings } from '@/features/admin/api/admin';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Listing moderation | HomeBridge' };
export default async function AdminListingsPage() {
  // The API returns one state at a time, and pending ones by default
  const [pending, approved, rejected] = await Promise.all([
    getAdminListings('PENDING_REVIEW'),
    getAdminListings('APPROVED'),
    getAdminListings('REJECTED'),
  ]);
  return (
    <AdminListingsView listings={[...pending, ...approved, ...rejected]} />
  );
}
