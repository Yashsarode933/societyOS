'use client';

import AuditList from '@/components/audit/AuditList';

export default function ManagerAuditPage() {
  // tenant-scoped page; managers should not supply tenantId
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Audit Logs</h1>
      <p className="text-sm text-muted-foreground">View tenant audit logs. Export CSV for offline analysis.</p>
      <AuditList allowTenant={false} />
    </div>
  );
}
