import type { NextRequest } from "next/server";
import { apiServerError, apiSuccess } from "@/lib/api-response";
import { requireRole } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { response } = await requireRole(request, ["ADMIN"], "/api/admin/bi/data-summary");
  if (response) return response;

  try {
    const [
      users,
      categories,
      products,
      pcBuilds,
      pcBuildItems,
      carts,
      cartItems,
      orders,
      orderItems,
      payments,
      digitalDocuments,
      reviews,
      campaigns,
      vouchers,
      flashSales,
      flashSaleItems,
      emailLogs,
      eventLogs,
      auditLogs,
      returnRequests,
      earliestOrder,
      latestOrder,
      statusGroups,
      utmGroups,
      catGroups,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.category.count(),
      prisma.product.count(),
      prisma.pcBuild.count(),
      prisma.pcBuildItem.count(),
      prisma.cart.count(),
      prisma.cartItem.count(),
      prisma.order.count(),
      prisma.orderItem.count(),
      prisma.payment.count(),
      prisma.digitalDocument.count(),
      prisma.review.count(),
      prisma.campaign.count(),
      prisma.voucher.count(),
      prisma.flashSale.count(),
      prisma.flashSaleItem.count(),
      prisma.emailLog.count(),
      prisma.eventLog.count(),
      prisma.auditLog.count(),
      prisma.returnRequest.count(),
      prisma.order.findFirst({ orderBy: { createdAt: "asc" }, select: { createdAt: true } }),
      prisma.order.findFirst({ orderBy: { createdAt: "desc" }, select: { createdAt: true } }),
      prisma.order.groupBy({ by: ["status"], _count: { id: true } }),
      prisma.order.groupBy({ by: ["utmSource"], _count: { id: true } }),
      prisma.category.findMany({
        include: { _count: { select: { products: true } } },
        orderBy: { displayOrder: "asc" },
      }),
    ]);

    const totalOrders = Math.max(1, orders);
    const totalProducts = Math.max(1, products);

    return apiSuccess({
      tableCounts: [
        { table: "users", description: "Tài khoản 3 Role", count: users },
        { table: "categories", description: "11 Danh mục linh kiện & ngoại vi", count: categories },
        { table: "products", description: "Sản phẩm kèm JSON specs & cost_price", count: products },
        { table: "pc_builds", description: "Cấu hình Build PC & share_code", count: pcBuilds },
        { table: "pc_build_items", description: "Chi tiết linh kiện trong Build", count: pcBuildItems },
        { table: "carts", description: "Giỏ hàng DB (Abandoned Cart)", count: carts },
        { table: "cart_items", description: "Sản phẩm trong giỏ", count: cartItems },
        { table: "orders", description: "Đơn hàng, tọa độ & UTM", count: orders },
        { table: "order_items", description: "Dòng đơn kèm cost_price_snapshot", count: orderItems },
        { table: "payments", description: "Giao dịch VNPay/VietQR/Trả góp/COD", count: payments },
        { table: "digital_documents", description: "Chứng từ PDF ký số SHA-256", count: digitalDocuments },
        { table: "reviews", description: "Đánh giá Verified Purchase", count: reviews },
        { table: "campaigns", description: "Chiến dịch Landing Page UTM", count: campaigns },
        { table: "vouchers", description: "Mã giảm giá có giới hạn lượt", count: vouchers },
        { table: "flash_sales", description: "Khung giờ vàng Flash Sale", count: flashSales },
        { table: "flash_sale_items", description: "Sản phẩm Flash Sale", count: flashSaleItems },
        { table: "email_logs", description: "Nhật ký Email Marketing", count: emailLogs },
        { table: "event_logs", description: "Live Event Tracking (Funnel)", count: eventLogs },
        { table: "audit_logs", description: "Nhật ký an toàn & kiểm toán", count: auditLogs },
        { table: "return_requests", description: "Yêu cầu Đổi / Trả & Hoàn tiền (RMA)", count: returnRequests },
      ],
      dateRange: {
        from: earliestOrder?.createdAt.toISOString() ?? null,
        to: latestOrder?.createdAt.toISOString() ?? null,
      },
      orderStatusDistribution: statusGroups.map((s) => ({
        status: s.status,
        count: s._count.id,
        pct: Math.round((s._count.id / totalOrders) * 1000) / 10,
      })),
      utmDistribution: utmGroups.map((u) => ({
        utmSource: u.utmSource || "direct",
        count: u._count.id,
        pct: Math.round((u._count.id / totalOrders) * 1000) / 10,
      })),
      categoryDistribution: catGroups.map((c) => ({
        code: c.code,
        name: c.name,
        count: c._count.products,
        pct: Math.round((c._count.products / totalProducts) * 1000) / 10,
      })),
    });
  } catch {
    return apiServerError("Không thể tải thống kê mô tả dữ liệu.");
  }
}
