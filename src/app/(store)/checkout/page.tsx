import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { CheckoutClient } from "@/components/checkout/checkout-client";
import { CheckoutStepper } from "@/components/checkout/checkout-stepper";
import prisma from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Thanh toán — Leaflet Map, VNPay Sandbox & Trả góp",
  description: "Tính phí vận chuyển theo khoảng cách thực tế qua Leaflet Map và thanh toán điện tử an toàn.",
};

function parseBuyParam(raw: string): Array<{ productId: string; quantity: number }> {
  if (!raw.trim()) return [];
  const map = new Map<string, number>();
  for (const part of raw.split(",")) {
    const [idRaw, qtyRaw] = part.split(":");
    const productId = decodeURIComponent(idRaw?.trim() ?? "");
    const qty = Math.max(1, Math.min(20, Number(qtyRaw) || 1));
    if (!productId) continue;
    map.set(productId, Math.min(20, (map.get(productId) ?? 0) + qty));
  }
  return Array.from(map.entries()).map(([productId, quantity]) => ({ productId, quantity }));
}

async function CheckoutContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const sp = await searchParams;
  const hasReturn = typeof sp.paymentStatus === "string" && sp.paymentStatus.length > 0;
  const buyRaw = typeof sp.buy === "string" ? sp.buy : "";
  const selectedRaw = typeof sp.selected === "string" ? sp.selected : "";
  const buildId = typeof sp.buildId === "string" ? sp.buildId : "";

  const selectedCartIds = selectedRaw
    ? Array.from(new Set(selectedRaw.split(",").map((s) => s.trim()).filter(Boolean)))
    : [];

  let directBuyItems: Array<{
    productId: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    product: {
      name: string;
      sku: string;
      slug: string;
      imageUrl: string;
      categoryCode: string;
    };
  }> | null = null;

  if (!hasReturn && buyRaw) {
    const parsedBuy = parseBuyParam(buyRaw);
    if (parsedBuy.length > 0) {
      const now = new Date();
      const ids = parsedBuy.map((x) => x.productId);
      const dbProducts = await prisma.product.findMany({
        where: { id: { in: ids }, isActive: true, stock: { gt: 0 } },
        include: {
          category: { select: { code: true } },
          flashSaleItems: { include: { flashSale: true } },
        },
      });
      const byId = new Map(dbProducts.map((p) => [p.id, p]));
      directBuyItems = parsedBuy
        .map((req) => {
          const p = byId.get(req.productId);
          if (!p) return null;
          const safeQty = Math.min(req.quantity, p.stock);
          const activeFs = p.flashSaleItems.find(
            (f) =>
              f.flashSale.isActive &&
              f.flashSale.startAt <= now &&
              f.flashSale.endAt >= now &&
              f.soldCount + safeQty <= f.stockLimit,
          );
          const unitPrice = activeFs ? Number(activeFs.salePrice) : Number(p.price);
          return {
            productId: p.id,
            quantity: safeQty,
            unitPrice,
            lineTotal: unitPrice * safeQty,
            product: {
              name: p.name,
              sku: p.sku,
              slug: p.slug,
              imageUrl: p.imageUrl,
              categoryCode: p.category.code,
            },
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);
    }
  }

  return (
    <>
      <CheckoutStepper active={hasReturn ? 3 : 2} />
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A]">
            {hasReturn ? "Kết quả thanh toán" : "Thanh toán & Vận chuyển"}
          </h1>
          <p className="mt-0.5 text-xs text-[#475569]">
            {hasReturn
              ? "Hệ thống đã đối chiếu chữ ký số HMAC-SHA512 và cập nhật trạng thái đơn hàng."
              : directBuyItems
                ? "Chế độ Mua ngay trực tiếp — các sản phẩm khác đang lưu trong Giỏ hàng của bạn vẫn được giữ nguyên."
                : selectedCartIds.length > 0
                  ? `Thanh toán riêng ${selectedCartIds.length} sản phẩm đã chọn — các món chưa chọn vẫn ở nguyên trong Giỏ hàng.`
                  : "Chọn địa chỉ giao hàng chính xác để tự động tính phí ship, sau đó thanh toán an toàn qua VNPay Sandbox."}
          </p>
        </div>
      </div>
      <CheckoutClient
        initialVoucher={typeof sp.voucher === "string" ? sp.voucher : ""}
        returnOrderCode={typeof sp.order === "string" ? sp.order : ""}
        returnPaymentStatus={typeof sp.paymentStatus === "string" ? sp.paymentStatus : ""}
        directBuyItems={directBuyItems}
        selectedCartProductIds={selectedCartIds}
        pcBuildId={buildId || null}
      />
    </>
  );
}

export default function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-5 px-3 py-6 sm:px-5 lg:px-6">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" />}>
        <CheckoutContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
