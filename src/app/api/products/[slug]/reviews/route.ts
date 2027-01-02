import type { NextRequest } from "next/server";
import { z } from "zod";
import {
  apiConflict,
  apiForbidden,
  apiNotFound,
  apiServerError,
  apiSuccess,
  apiUnauthorized,
  apiValidationError,
} from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";
import { getSessionUser } from "@/lib/auth";
import { getEligibleOrdersForReview } from "@/lib/catalog";
import prisma from "@/lib/prisma";
import { sanitizeText, verifySameOrigin } from "@/lib/security";

const createReviewSchema = z.object({
  orderId: z.string().min(1, "Thiếu mã đơn hàng xác thực."),
  rating: z.number().int().min(1, "Tối thiểu 1 sao.").max(5, "Tối đa 5 sao."),
  comment: z
    .string()
    .trim()
    .min(10, "Nội dung đánh giá tối thiểu 10 ký tự.")
    .max(1000, "Nội dung đánh giá tối đa 1000 ký tự."),
});

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const product = await prisma.product.findUnique({
      where: { slug },
      select: { id: true, ratingAvg: true, reviewCount: true, isActive: true },
    });
    if (!product || !product.isActive) {
      return apiNotFound("Không tìm thấy sản phẩm.");
    }

    const reviews = await prisma.review.findMany({
      where: { productId: product.id },
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { fullName: true } },
        order: { select: { orderCode: true } },
      },
    });

    const user = await getSessionUser();
    const eligibleOrders =
      user && (user.role === "CUSTOMER" || user.role === "ADMIN")
        ? await getEligibleOrdersForReview(user.id, product.id)
        : [];

    return apiSuccess({
      ratingAvg: Number(product.ratingAvg),
      reviewCount: product.reviewCount,
      reviews: reviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        createdAt: r.createdAt.toISOString(),
        authorName: r.user.fullName,
        orderCode: r.order.orderCode,
      })),
      canReview: eligibleOrders.length > 0,
      eligibleOrders,
      isAuthenticated: Boolean(user),
    });
  } catch {
    return apiServerError("Không thể tải đánh giá sản phẩm.");
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    if (!verifySameOrigin(request)) {
      return apiForbidden("Origin không hợp lệ.");
    }

    const user = await getSessionUser(request);
    if (!user) {
      return apiUnauthorized("Bạn cần đăng nhập để gửi đánh giá sản phẩm.");
    }

    if (user.role !== "CUSTOMER" && user.role !== "ADMIN") {
      return apiForbidden("Chỉ tài khoản Khách hàng mới có thể gửi đánh giá mua hàng.");
    }

    const { slug } = await context.params;
    const product = await prisma.product.findUnique({
      where: { slug },
      select: { id: true, name: true, isActive: true },
    });
    if (!product || !product.isActive) {
      return apiNotFound("Không tìm thấy sản phẩm.");
    }

    const body = await request.json().catch(() => null);
    const parsed = createReviewSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Dữ liệu đánh giá không hợp lệ.", parsed.error.issues, 400);
    }

    // Verified Purchase Check: đơn hàng phải thuộc user, ở trạng thái COMPLETED và chứa đúng productId
    const verifiedOrder = await prisma.order.findFirst({
      where: {
        id: parsed.data.orderId,
        userId: user.id,
        status: "COMPLETED",
        items: { some: { productId: product.id } },
      },
      select: { id: true, orderCode: true },
    });

    if (!verifiedOrder) {
      await recordAuditLog({
        userId: user.id,
        role: user.role,
        action: "REVIEW_UNVERIFIED_REJECTED",
        targetResource: `/api/products/${slug}/reviews`,
        request,
        status: "WARNING",
        details: `Từ chối review không đủ điều kiện Verified Purchase (orderId=${parsed.data.orderId})`,
      });
      return apiForbidden(
        "Chỉ những đơn hàng đã hoàn thành (COMPLETED) chứa sản phẩm này mới được đánh giá.",
      );
    }

    const existing = await prisma.review.findUnique({
      where: {
        userId_productId_orderId: {
          userId: user.id,
          productId: product.id,
          orderId: verifiedOrder.id,
        },
      },
      select: { id: true },
    });

    if (existing) {
      return apiConflict("Bạn đã đánh giá sản phẩm này cho đơn hàng này rồi.");
    }

    const cleanedComment = sanitizeText(parsed.data.comment);

    const result = await prisma.$transaction(async (tx) => {
      const created = await tx.review.create({
        data: {
          userId: user.id,
          productId: product.id,
          orderId: verifiedOrder.id,
          rating: parsed.data.rating,
          comment: cleanedComment,
        },
        include: {
          user: { select: { fullName: true } },
          order: { select: { orderCode: true } },
        },
      });

      const agg = await tx.review.aggregate({
        where: { productId: product.id },
        _avg: { rating: true },
        _count: { rating: true },
      });

      const nextAvg = Math.round((agg._avg.rating ?? 0) * 100) / 100;
      const nextCount = agg._count.rating;

      await tx.product.update({
        where: { id: product.id },
        data: {
          ratingAvg: nextAvg,
          reviewCount: nextCount,
        },
      });

      return { created, ratingAvg: nextAvg, reviewCount: nextCount };
    });

    await recordAuditLog({
      userId: user.id,
      role: user.role,
      action: "REVIEW_CREATED",
      targetResource: `/api/products/${slug}/reviews`,
      request,
      status: "SUCCESS",
      details: `Đánh giá ${parsed.data.rating}★ cho ${product.name} (Đơn ${verifiedOrder.orderCode})`,
    });

    return apiSuccess(
      {
        review: {
          id: result.created.id,
          rating: result.created.rating,
          comment: result.created.comment,
          createdAt: result.created.createdAt.toISOString(),
          authorName: result.created.user.fullName,
          orderCode: result.created.order.orderCode,
        },
        ratingAvg: result.ratingAvg,
        reviewCount: result.reviewCount,
      },
      201,
    );
  } catch {
    return apiServerError("Không thể lưu đánh giá lúc này.");
  }
}
