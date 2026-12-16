import type { Metadata } from 'next';
import { AdminUsersView } from '@/features/admin/components/AdminUsersView';

export const metadata: Metadata = {
  title: 'User Management | HomeBridge Admin',
};

export default function AdminUsersPage() {
  return <AdminUsersView />;
}
