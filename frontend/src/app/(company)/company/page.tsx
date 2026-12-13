import type { Metadata } from 'next';
import { CompanyOverview } from '@/features/company/components/CompanyOverview';

export const metadata: Metadata = {
  title: 'Company Overview | HomeBridge',
};

export default function CompanyOverviewPage() {
  return <CompanyOverview />;
}
