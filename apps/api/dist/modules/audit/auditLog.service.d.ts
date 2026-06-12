interface AuditParams {
    tenantId: string;
    userId: string;
    action: string;
    entity: string;
    entityId?: string;
    oldValue?: object;
    newValue?: object;
    ipAddress?: string;
    userAgent?: string;
}
export declare const recordAudit: (params: AuditParams) => Promise<void>;
export {};
//# sourceMappingURL=auditLog.service.d.ts.map