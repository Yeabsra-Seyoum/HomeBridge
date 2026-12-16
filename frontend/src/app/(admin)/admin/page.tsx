import type { Metadata } from 'next';
import { AdminOverviewView } from '@/features/admin/components/AdminOverviewView';

export const metadata: Metadata = {
  title: 'Admin Overview | HomeBridge',
};

export default function AdminOverviewPage() {
  return <AdminOverviewView />;
}
