import type { Metadata } from 'next';
import { CompanyProfileView } from '@/features/company/components/CompanyProfileView';

export const metadata: Metadata = {
  title: 'Company Profile | HomeBridge',
};

export default function CompanyProfilePage() {
  return <CompanyProfileView />;
}
