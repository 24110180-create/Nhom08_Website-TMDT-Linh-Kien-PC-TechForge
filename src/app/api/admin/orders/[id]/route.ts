import {
  apiValidationError,
  apiConflict,
} from "@/lib/api-response";

import { enforceCsrfOrigin } from "@/lib/security";

import {
  updateOrderStatusSchema,
  canTransitionOrderStatus,
  ORDER_STATUS_TRANSITIONS,
} from "@/lib/admin-orders";
import {
  apiSuccess,
  apiNotFound,
  apiServerError,
} from "@/lib/api-response";

import { requireRoleWithAudit } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(
  request: Request,
  context: {
    params: Promise<{ id: string }>;
  },
) {
  try {
    const auth = await requireRoleWithAudit(request, [
      "ADMIN",
      "STAFF",
    ]);

    if (auth.errorResponse) {
      return auth.errorResponse;
    }

    const { id } = await context.params;

    const order = await prisma.order.findUnique({
      where: { id },

      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },

        build: {
          select: {
            id: true,
            buildName: true,
            shareCode: true,
            totalWattage: true,
            isCompatible: true,
          },
        },

        items: {
          include: {
            product: {
              select: {
                id: true,
                sku: true,
                name: true,
                brand: true,
                imageUrl: true,
                category: {
                  select: {
                    code: true,
                    name: true,
                  },
                },
              },
            },
          },
        },

        payments: {
          orderBy: [
            { createdAt: "desc" },
            { id: "desc" },
          ],

          select: {
            id: true,
            txnRef: true,
            vnpTransactionNo: true,
            amount: true,
            bankCode: true,
            responseCode: true,
            status: true,
            checksumValid: true,
            paidAt: true,
            createdAt: true,
          },
        },
      },
    });

    if (!order) {
      return apiNotFound(
        "Không tìm thấy đơn hàng.",
      );
    }

    const items = order.items.map((item) => ({
      ...item,

      unitPrice: Number(item.unitPrice),
      unitCost: Number(item.unitCost),

      lineRevenue:
        Number(item.unitPrice) * item.quantity,

      lineCost:
        Number(item.unitCost) * item.quantity,
    }));

    const totalRevenue = items.reduce(
      (sum, item) => sum + item.lineRevenue,
      0,
    );

    const totalCost = items.reduce(
      (sum, item) => sum + item.lineCost,
      0,
    );

    const grossProfit = totalRevenue - totalCost;

    const grossMargin =
      totalRevenue > 0
        ? (grossProfit / totalRevenue) * 100
        : 0;

    const isAdmin = auth.user?.role === "ADMIN";

    const safeItems = items.map((item) => {
      if (isAdmin) {
        return item;
      }

      const {
        unitCost,
        lineCost,
        ...publicItem
      } = item;

      return publicItem;
    });

    return apiSuccess({
      order: {
        ...order,

        totalAmount: Number(order.totalAmount),

        source: order.buildId
          ? "BUILD_PC"
          : "DIRECT",

        items: safeItems,

        payments: order.payments.map((payment) => ({
          ...payment,
          amount: Number(payment.amount),
        })),

        summary: {
          totalQuantity: items.reduce(
            (sum, item) => sum + item.quantity,
            0,
          ),

          totalRevenue,

          ...(isAdmin
            ? {
                totalCost,
                grossProfit,
                grossMargin,
              }
            : {}),
        },
      },
    });
  } catch (error) {
    console.error("[ADMIN_ORDER_DETAIL_GET]", error);

    return apiServerError(
      "Không thể tải chi tiết đơn hàng.",
    );
  }
}

export async function PATCH(
  request: Request,
  context: {
    params: Promise<{ id: string }>;
  },
) {
  try {
    const auth = await requireRoleWithAudit(request, [
      "ADMIN",
      "STAFF",
    ]);

    if (auth.errorResponse) {
      return auth.errorResponse;
    }

    const csrfError = await enforceCsrfOrigin(request);

    if (csrfError) {
      return csrfError;
    }

    const { id } = await context.params;

    const body = await request.json().catch(() => null);

    const parsed = updateOrderStatusSchema.safeParse(body);

    if (!parsed.success) {
      return apiValidationError(
        "Trạng thái đơn hàng không hợp lệ.",
        parsed.error.issues,
      );
    }

    const nextStatus = parsed.data.status;

    const order = await prisma.order.findUnique({
      where: { id },

      select: {
        id: true,
        orderCode: true,
        status: true,
        paymentMethod: true,

        payments: {
          select: {
            status: true,
          },
        },
      },
    });

    if (!order) {
      return apiNotFound(
        "Không tìm thấy đơn hàng.",
      );
    }

    if (order.status === nextStatus) {
      return apiSuccess({
        message: "Trạng thái đơn hàng không thay đổi.",
        order: {
          id: order.id,
          orderCode: order.orderCode,
          status: order.status,
        },
      });
    }

    if (
      !canTransitionOrderStatus(
        order.status,
        nextStatus,
      )
    ) {
      return apiConflict(
        `Không thể chuyển trạng thái từ ${order.status} sang ${nextStatus}.`,
      );
    }

    const requiresPayment =
      order.paymentMethod === "VNPAY" ||
      order.paymentMethod === "INSTALLMENT";

    const hasSuccessfulPayment =
      order.payments.some(
        (payment) => payment.status === "SUCCESS",
      );

    if (requiresPayment && !hasSuccessfulPayment) {
      return apiConflict(
        "Đơn hàng chưa có giao dịch thanh toán thành công.",
      );
    }

    const result = await prisma.order.updateMany({
      where: {
        id,
        status: order.status,

        ...(requiresPayment
          ? {
              payments: {
                some: {
                  status: "SUCCESS",
                },
              },
            }
          : {}),
      },

      data: {
        status: nextStatus,
      },
    });

    if (result.count === 0) {
      return apiConflict(
        "Dữ liệu đơn hàng đã thay đổi. Vui lòng tải lại.",
      );
    }

    return apiSuccess({
      message: "Cập nhật trạng thái đơn hàng thành công.",

      order: {
        id: order.id,
        orderCode: order.orderCode,
        previousStatus: order.status,
        status: nextStatus,
        allowedNextStatuses:
          ORDER_STATUS_TRANSITIONS[nextStatus],
      },
    });
  } catch (error) {
    console.error(
      "[ADMIN_ORDER_STATUS_PATCH]",
      error,
    );

    return apiServerError(
      "Không thể cập nhật trạng thái đơn hàng.",
    );
  }
}

