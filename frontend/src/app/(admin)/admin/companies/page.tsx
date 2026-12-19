import type { Metadata } from 'next';
import { AdminCompaniesView } from '@/features/admin/components/AdminCompaniesView';
import { getAdminCompanies } from '@/features/admin/api/admin';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Company verification | HomeBridge' };
// Loads every verification state once so the admin can switch tabs without
// another round trip.
export default async function AdminCompaniesPage() {
  const [pending, approved, rejected] = await Promise.all([
    getAdminCompanies('PENDING'),
    getAdminCompanies('APPROVED'),
    getAdminCompanies('REJECTED'),
  ]);
  return (
    <AdminCompaniesView companies={[...pending, ...approved, ...rejected]} />
  );
}
