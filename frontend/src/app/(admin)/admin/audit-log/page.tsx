import type { Metadata } from 'next';
import { AdminAuditLogView } from '@/features/admin/components/AdminAuditLogView';

export const metadata: Metadata = {
  title: 'Audit Logs | HomeBridge Admin',
};

export default function AdminAuditLogPage() {
  return <AdminAuditLogView />;
}
