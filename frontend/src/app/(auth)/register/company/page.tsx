import type { Metadata } from 'next';
import { CompanyRegisterForm } from '@/features/company/components/CompanyRegisterForm';

export const metadata: Metadata = {
  title: 'Register Real Estate Company | HomeBridge',
};

export default function RegisterCompanyPage() {
  return <CompanyRegisterForm />;
}
