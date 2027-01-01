import type { Prisma, SecuritySeverity } from "@/generated/prisma/client";
import type { SecurityEventType } from "@/lib/contracts";
import prisma from "@/lib/prisma";
import { getClientIp } from "@/lib/security";

export interface RecordSecurityEventInput {
  userId?: string | null;
  eventType: SecurityEventType;
  severity: SecuritySeverity;
  request?: Request;
  ipAddress?: string | null;
  userAgent?: string | null;
  details?: Record<string, unknown>;
}

/**
 * Ghi nhận sự kiện an toàn vào bảng SecurityLog.
 * Bọc try/catch để lỗi ghi log không bao giờ làm sập luồng API chính.
 */
export async function recordSecurityEvent(input: RecordSecurityEventInput): Promise<void> {
  try {
    const ipAddress =
      input.ipAddress ?? (input.request ? getClientIp(input.request) : null);
    const userAgent =
      input.userAgent ??
      (input.request ? input.request.headers.get("user-agent") : null);

    await prisma.securityLog.create({
      data: {
        userId: input.userId ?? null,
        eventType: input.eventType,
        severity: input.severity,
        ipAddress: ipAddress ? ipAddress.slice(0, 100) : null,
        userAgent: userAgent ? userAgent.slice(0, 500) : null,
        details: (input.details ?? undefined) as Prisma.InputJsonValue | undefined,
      },
    });
  } catch {
    // Non-blocking audit log
  }
}
