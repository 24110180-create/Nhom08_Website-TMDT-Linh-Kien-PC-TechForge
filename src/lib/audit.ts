import type { AuditStatus } from "@/generated/prisma/client";
import prisma from "@/lib/prisma";
import { getClientIp } from "@/lib/security";

export interface AuditLogInput {
  userId?: string | null;
  role?: string | null;
  action: string;
  targetResource: string;
  request?: Request;
  ipAddress?: string | null;
  status: AuditStatus;
  details?: string | null;
}

/**
 * Ghi nhận nhật ký kiểm toán vào bảng audit_logs (non-blocking).
 */
export async function recordAuditLog(input: AuditLogInput): Promise<void> {
  try {
    const ipAddress =
      input.ipAddress ?? (input.request ? getClientIp(input.request) : null);

    await prisma.auditLog.create({
      data: {
        userId: input.userId ?? null,
        role: input.role ?? null,
        action: input.action.slice(0, 120),
        targetResource: input.targetResource.slice(0, 200),
        ipAddress: ipAddress ? ipAddress.slice(0, 64) : null,
        status: input.status,
        details: input.details ? input.details.slice(0, 2000) : null,
      },
    });
  } catch {
    // Audit logging must not crash the main request
  }
}
