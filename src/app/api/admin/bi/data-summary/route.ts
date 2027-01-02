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
        { table: "nguoi_dung", description: "Tài khoản 3 Role (CUSTOMER/STAFF/ADMIN)", count: users },
        { table: "danh_muc", description: "11 Danh mục linh kiện & ngoại vi", count: categories },
        { table: "san_pham", description: "Sản phẩm kèm JSON specs & giá vốn", count: products },
        { table: "cau_hinh_pc", description: "Cấu hình Build PC & mã chia sẻ", count: pcBuilds },
        { table: "chi_tiet_cau_hinh_pc", description: "Chi tiết linh kiện trong cấu hình Build", count: pcBuildItems },
        { table: "gio_hang", description: "Giỏ hàng DB (Abandoned Cart)", count: carts },
        { table: "chi_tiet_gio_hang", description: "Sản phẩm trong giỏ hàng", count: cartItems },
        { table: "don_hang", description: "Đơn hàng, tọa độ & UTM", count: orders },
        { table: "chi_tiet_don_hang", description: "Dòng đơn kèm snapshot giá vốn", count: orderItems },
        { table: "thanh_toan", description: "Giao dịch VNPay Sandbox / Trả góp / COD", count: payments },
        { table: "chung_tu_so", description: "Chứng từ PDF ký số SHA-256", count: digitalDocuments },
        { table: "danh_gia", description: "Đánh giá Verified Purchase", count: reviews },
        { table: "chien_dich", description: "Chiến dịch Landing Page UTM", count: campaigns },
        { table: "ma_giam_gia", description: "Mã giảm giá có giới hạn lượt", count: vouchers },
        { table: "flash_sale", description: "Khung giờ vàng Flash Sale", count: flashSales },
        { table: "chi_tiet_flash_sale", description: "Sản phẩm & suất bán Flash Sale", count: flashSaleItems },
        { table: "nhat_ky_email", description: "Nhật ký Email Marketing", count: emailLogs },
        { table: "nhat_ky_su_kien", description: "Live Event Tracking (Funnel)", count: eventLogs },
        { table: "nhat_ky_kiem_toan", description: "Nhật ký an toàn & kiểm toán", count: auditLogs },
        { table: "yeu_cau_doi_tra", description: "Yêu cầu Đổi / Trả & Hoàn tiền (RMA)", count: returnRequests },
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
