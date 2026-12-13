import { CompanyDashboardLayout } from '@/features/company/components/CompanyDashboardLayout';

export default function CompanyLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <CompanyDashboardLayout>{children}</CompanyDashboardLayout>;
}
