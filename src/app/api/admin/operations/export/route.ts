import { NextResponse, type NextRequest } from "next/server";
import { apiServerError, apiValidationError } from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";
import { requireRole } from "@/lib/auth";
import { csvEscape, ORDER_STATUS_META, PAYMENT_METHOD_LABEL, PAYMENT_STATUS_META } from "@/lib/order-status";
import prisma from "@/lib/prisma";

export async function GET(request: NextRequest) {
  // CHỈ ADMIN mới được xuất CSV — STAFF bị chặn 403 Forbidden
  const { user, response } = await requireRole(
    request,
    ["ADMIN"],
    "/api/admin/operations/export",
  );
  if (response) return response;

  try {
    const type = request.nextUrl.searchParams.get("type")?.toLowerCase() ?? "orders";
    if (type !== "orders" && type !== "products") {
      return apiValidationError("Loại xuất CSV không hợp lệ (chỉ hỗ trợ orders | products).", undefined, 400);
    }

    let csvContent = "";
    let filename = "";

    if (type === "products") {
      const products = await prisma.product.findMany({
        include: { category: { select: { name: true, code: true } } },
        orderBy: [{ category: { displayOrder: "asc" } }, { sku: "asc" }],
      });

      const header = [
        "SKU",
        "Tên sản phẩm",
        "Danh mục",
        "Hãng",
        "Giá vốn (VND)",
        "Giá bán (VND)",
        "Giá gốc (VND)",
        "Lãi gộp ước tính (VND)",
        "Tồn kho",
        "Trạng thái",
      ]
        .map(csvEscape)
        .join(",");

      const rows = products.map((p) => {
        const cost = Number(p.costPrice);
        const price = Number(p.price);
        return [
          p.sku,
          p.name,
          p.category.name,
          p.brand,
          cost,
          price,
          Number(p.originalPrice),
          price - cost,
          p.stock,
          p.isActive ? "Đang bán" : "Tạm ẩn",
        ]
          .map(csvEscape)
          .join(",");
      });

      csvContent = [header, ...rows].join("\r\n");
      filename = `techforge-products-${new Date().toISOString().slice(0, 10)}.csv`;
    } else {
      const orders = await prisma.order.findMany({
        include: {
          user: { select: { fullName: true, email: true, phone: true } },
          payments: { orderBy: { createdAt: "desc" }, take: 1 },
          items: { select: { quantity: true, unitPrice: true, costPriceSnapshot: true } },
        },
        orderBy: { createdAt: "desc" },
      });

      const header = [
        "Mã đơn hàng",
        "Ngày đặt",
        "Khách hàng",
        "SĐT",
        "Email",
        "Tỉnh/Thành",
        "Khoảng cách (km)",
        "Số dòng SP",
        "Tổng tiền (VND)",
        "Lãi gộp (VND)",
        "Phương thức TT",
        "Trạng thái TT",
        "Trạng thái đơn",
        "UTM Source",
      ]
        .map(csvEscape)
        .join(",");

      const rows = orders.map((o) => {
        const gross = o.items.reduce(
          (sum, it) => sum + (Number(it.unitPrice) - Number(it.costPriceSnapshot)) * it.quantity,
          0,
        );
        const p = o.payments[0];
        return [
          o.orderCode,
          o.createdAt.toISOString(),
          o.user.fullName,
          o.user.phone ?? "",
          o.user.email,
          o.province,
          Number(o.distanceKm),
          o.items.length,
          Number(o.totalAmount),
          gross,
          p ? PAYMENT_METHOD_LABEL[p.paymentMethod] : "",
          p ? PAYMENT_STATUS_META[p.paymentStatus].label : "",
          ORDER_STATUS_META[o.status].label,
          o.utmSource ?? "direct",
        ]
          .map(csvEscape)
          .join(",");
      });

      csvContent = [header, ...rows].join("\r\n");
      filename = `techforge-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    }

    await recordAuditLog({
      userId: user.id,
      role: user.role,
      action: "ADMIN_CSV_EXPORTED",
      targetResource: `/api/admin/operations/export?type=${type}`,
      request,
      status: "SUCCESS",
      details: `Admin xuất báo cáo CSV loại: ${type} (${filename})`,
    });

    // UTF-8 BOM để Microsoft Excel hiển thị đúng dấu tiếng Việt
    const bomBuffer = Buffer.from(`\uFEFF${csvContent}`, "utf-8");

    return new NextResponse(bomBuffer, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return apiServerError("Không thể xuất tệp CSV lúc này.");
  }
}
