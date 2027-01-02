import type { NextRequest } from "next/server";
import type { DigitalDocType, Prisma } from "@/generated/prisma/client";
import { apiServerError, apiSuccess } from "@/lib/api-response";
import { requireRole } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { verifyDigitalDocument } from "@/lib/signature";

export async function GET(request: NextRequest) {
  const { response } = await requireRole(
    request,
    ["STAFF", "ADMIN"],
    "/api/documents/list",
  );
  if (response) return response;

  try {
    const sp = request.nextUrl.searchParams;
    const docType = sp.get("docType")?.trim().toUpperCase() ?? "ALL";
    const q = sp.get("q")?.trim() ?? "";
    const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(sp.get("pageSize") ?? 10) || 10));

    const where: Prisma.DigitalDocumentWhereInput = {};
    if (docType === "BUILD_QUOTE" || docType === "ORDER_INVOICE") {
      where.docType = docType as DigitalDocType;
    }

    // Hỗ trợ lọc theo mã đơn hàng TFO-...
    if (q) {
      const upper = q.toUpperCase();
      if (upper.startsWith("TFO-")) {
        const matchedOrders = await prisma.order.findMany({
          where: { orderCode: { contains: upper } },
          select: { id: true },
          take: 20,
        });
        const orderIds = matchedOrders.map((o) => o.id);
        where.OR = [
          { docCode: { contains: upper } },
          ...(orderIds.length ? [{ referenceId: { in: orderIds } }] : []),
        ];
      } else {
        where.OR = [{ docCode: { contains: upper } }, { referenceId: { contains: q } }];
      }
    }

    const [total, docs] = await Promise.all([
      prisma.digitalDocument.count({ where }),
      prisma.digitalDocument.findMany({
        where,
        include: { user: { select: { fullName: true } } },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    const orderRefIds = docs
      .filter((d) => d.docType === "ORDER_INVOICE")
      .map((d) => d.referenceId);
    const buildRefIds = docs
      .filter((d) => d.docType === "BUILD_QUOTE")
      .map((d) => d.referenceId);

    const [orders, builds] = await Promise.all([
      orderRefIds.length
        ? prisma.order.findMany({
            where: { id: { in: orderRefIds } },
            select: { id: true, orderCode: true },
          })
        : Promise.resolve([]),
      buildRefIds.length
        ? prisma.pcBuild.findMany({
            where: { id: { in: buildRefIds } },
            select: { id: true, shareCode: true },
          })
        : Promise.resolve([]),
    ]);

    const orderMap = new Map(orders.map((o) => [o.id, o.orderCode]));
    const buildMap = new Map(builds.map((b) => [b.id, b.shareCode]));

    return apiSuccess({
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      documents: docs.map((d) => {
        const verification = verifyDigitalDocument({
          payload: d.payloadJson,
          storedHash: d.payloadHash,
          storedSignature: d.digitalSignature,
        });
        return {
          id: d.id,
          docCode: d.docCode,
          docType: d.docType,
          referenceId: d.referenceId,
          linkedCode:
            d.docType === "ORDER_INVOICE"
              ? orderMap.get(d.referenceId) ?? null
              : buildMap.get(d.referenceId) ?? null,
          ownerName: d.user?.fullName ?? "Khách vãng lai",
          isAuthentic: verification.isAuthentic,
          createdAt: d.createdAt.toISOString(),
        };
      }),
    });
  } catch {
    return apiServerError("Không thể tải danh sách chứng từ gần đây.");
  }
}
