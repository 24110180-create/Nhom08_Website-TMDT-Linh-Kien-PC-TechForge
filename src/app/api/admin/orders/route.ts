
import type { Prisma } from "@/generated/prisma/client";

import {
  apiSuccess,
  apiValidationError,
  apiServerError,
} from "@/lib/api-response";

import { requireRoleWithAudit } from "@/lib/auth";
import { orderListQuerySchema } from "@/lib/admin-orders";
import prisma from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const auth = await requireRoleWithAudit(request, [
      "ADMIN",
      "STAFF",
    ]);

    if (auth.errorResponse) {
  return auth.errorResponse;
}

    const url = new URL(request.url);

    const parsed = orderListQuerySchema.safeParse(
      Object.fromEntries(url.searchParams.entries()),
    );

    if (!parsed.success) {
      return apiValidationError(
        "Tham số truy vấn không hợp lệ.",
        parsed.error.issues,
      );
    }

    const {
      page,
      limit,
      q,
      status,
      paymentMethod,
      paymentStatus,
      source,
      sort,
    } = parsed.data;

    const where: Prisma.OrderWhereInput = {};

    if (q) {
      where.OR = [
        { orderCode: { contains: q } },
        { customerName: { contains: q } },
        { customerPhone: { contains: q } },
        { customerEmail: { contains: q } },
      ];
    }

    if (status !== "ALL") {
      where.status = status;
    }

    if (paymentMethod !== "ALL") {
      where.paymentMethod = paymentMethod;
    }

    if (paymentStatus !== "ALL") {
      where.payments = {
        some: {
          status: paymentStatus,
        },
      };
    }

    if (source === "BUILD_PC") {
      where.buildId = { not: null };
    }

    if (source === "DIRECT") {
      where.buildId = null;
    }

    const orderBy: Prisma.OrderOrderByWithRelationInput[] =
      sort === "oldest"
        ? [{ createdAt: "asc" }, { id: "asc" }]
        : sort === "amount_desc"
          ? [{ totalAmount: "desc" }, { id: "asc" }]
          : sort === "amount_asc"
            ? [{ totalAmount: "asc" }, { id: "asc" }]
            : [{ createdAt: "desc" }, { id: "asc" }];

    const [total, orders] = await prisma.$transaction([
      prisma.order.count({ where }),

      prisma.order.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,

        select: {
          id: true,
          orderCode: true,
          customerName: true,
          customerPhone: true,
          customerEmail: true,
          status: true,
          paymentMethod: true,
          installmentMonths: true,
          totalAmount: true,
          buildId: true,
          utmSource: true,
          utmCampaign: true,
          createdAt: true,
          updatedAt: true,

          build: {
            select: {
              id: true,
              buildName: true,
              shareCode: true,
            },
          },

          payments: {
            orderBy: [
              { createdAt: "desc" },
              { id: "desc" },
            ],
            select: {
              id: true,
              status: true,
              amount: true,
              createdAt: true,
              paidAt: true,
            },
          },

          _count: {
            select: {
              items: true,
            },
          },
        },
      }),
    ]);

    const items = orders.map((order) => ({
      ...order,

      totalAmount: Number(order.totalAmount),

      source: order.buildId
        ? "BUILD_PC"
        : "DIRECT",

      itemCount: order._count.items,

      payments: order.payments.map((payment) => ({
        ...payment,
        amount: Number(payment.amount),
      })),
    }));

    return apiSuccess({
      items,

      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error(
      "[ADMIN_ORDERS_GET]",
      error,
    );

    return apiServerError(
      "Không thể tải danh sách đơn hàng.",
    );
  }
}
