import { AdminDashboardLayout } from '@/components/layout/Sidebar';

export default function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <AdminDashboardLayout>{children}</AdminDashboardLayout>;
}
