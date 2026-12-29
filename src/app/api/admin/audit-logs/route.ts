import type { NextRequest } from "next/server";
import { apiServerError, apiSuccess } from "@/lib/api-response";
import { requireRole } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { response } = await requireRole(request, ["ADMIN"], "/api/admin/audit-logs");
  if (response) return response;

  try {
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 80,
      include: { user: { select: { email: true, fullName: true } } },
    });
    return apiSuccess({
      logs: logs.map((l) => ({
        id: l.id,
        action: l.action,
        role: l.role,
        email: l.user?.email ?? null,
        targetResource: l.targetResource,
        ipAddress: l.ipAddress,
        status: l.status,
        details: l.details,
        createdAt: l.createdAt.toISOString(),
      })),
    });
  } catch {
    return apiServerError("Không thể tải nhật ký Audit Logs.");
  }
}
