import { AdminDashboardLayout } from '@/features/admin/components/AdminDashboardLayout';

export default function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <AdminDashboardLayout>{children}</AdminDashboardLayout>;
}
