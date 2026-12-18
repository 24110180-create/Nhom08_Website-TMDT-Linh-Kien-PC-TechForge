import type { SecuritySeverity } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import prisma from "@/lib/prisma";

export interface ClientMeta {
  ipAddress: string | null;
  userAgent: string | null;
}

export function getClientMeta(request: Request): ClientMeta {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  const ipAddress = forwardedFor
    ? forwardedFor.split(",")[0]?.trim() || null
    : realIp?.trim() || null;
  const userAgent = request.headers.get("user-agent");

  return { ipAddress, userAgent };
}

export interface RecordSecurityLogInput {
  userId?: string | null;
  eventType: string;
  severity?: SecuritySeverity;
  request?: Request;
  ipAddress?: string | null;
  userAgent?: string | null;
  details?: Prisma.InputJsonValue;
}

export async function recordSecurityLog(
  input: RecordSecurityLogInput,
): Promise<void> {
  try {
    const clientMeta = input.request ? getClientMeta(input.request) : null;

    await prisma.securityLog.create({
      data: {
        userId: input.userId ?? null,
        eventType: input.eventType,
        severity: input.severity ?? "INFO",
        ipAddress: input.ipAddress ?? clientMeta?.ipAddress ?? null,
        userAgent: input.userAgent ?? clientMeta?.userAgent ?? null,
        details: input.details,
      },
    });
  } catch (error) {
    console.error("[SecurityLog] Failed to persist security log:", error);
  }
}
