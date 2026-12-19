import type { Metadata } from 'next';
import { AdminAuditLogView } from '@/features/admin/components/AdminAuditLogView';
import { getAdminAuditLogs } from '@/features/admin/api/admin';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Audit log | HomeBridge' };
export default async function AdminAuditLogPage() {
  const entries = await getAdminAuditLogs();
  return <AdminAuditLogView entries={entries} />;
}
