"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  CalendarClock,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  FileDown,
  Lock,
  MapPin,
  Package,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Tag,
  Truck,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { CopyableCode } from "@/components/shared/copyable-code";
import { ProductImage } from "@/components/shared/product-image";
import type { LocationSelection } from "@/components/map/shipping-map";
import { trackClientEvent } from "@/components/providers/tracking-provider";
import {
  calculateInstallmentPlan,
  calculateShippingFee,
  estimateDeliveryEta,
  formatVnd,
} from "@/lib/security";

// Bắt buộc nạp Leaflet qua next/dynamic({ ssr: false })
const DynamicShippingMap = dynamic(() => import("@/components/map/shipping-map"), {
  ssr: false,
  loading: () => <div className="h-[300px] animate-pulse rounded-xl bg-slate-100" />,
});

type PaymentOption = "VNPAY" | "INSTALLMENT" | "COD";

interface CartItemSummary {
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
}

interface UserProfileBrief {
  fullName: string;
  email: string;
  phone: string | null;
}

interface CreatedOrderInfo {
  id: string;
  orderCode: string;
  status: string;
  totalAmount: number;
  shippingAddress: string;
  province: string;
  paymentMethod: PaymentOption;
  paymentStatus: string;
  monthlyPayment?: number | null;
  installmentMonths?: number | null;
}

const NCB_TEST_CARD = [
  { label: "Ngân hàng", value: "NCB" },
  { label: "Số thẻ", value: "9704198526191432198" },
  { label: "Tên chủ thẻ", value: "NGUYEN VAN A" },
  { label: "Ngày phát hành", value: "07/15" },
  { label: "Mã OTP", value: "123456" },
] as const;

export function CheckoutClient({
  initialVoucher = "",
  returnOrderCode = "",
  returnPaymentStatus = "",
  directBuyItems = null,
  selectedCartProductIds = [],
  pcBuildId = null,
}: {
  initialVoucher?: string;
  returnOrderCode?: string;
  returnPaymentStatus?: string;
  directBuyItems?: CartItemSummary[] | null;
  selectedCartProductIds?: string[];
  pcBuildId?: string | null;
}) {
  const isDirectBuy = Array.isArray(directBuyItems);
  const selectedKey = selectedCartProductIds.join(",");

  const [items, setItems] = useState<CartItemSummary[]>(directBuyItems ?? []);
  const [subtotal, setSubtotal] = useState(
    directBuyItems ? directBuyItems.reduce((s, i) => s + i.lineTotal, 0) : 0,
  );
  const [itemCount, setItemCount] = useState(
    directBuyItems ? directBuyItems.reduce((s, i) => s + i.quantity, 0) : 0,
  );
  const [userBrief, setUserBrief] = useState<UserProfileBrief | null>(null);
  const [loading, setLoading] = useState(!returnPaymentStatus);
  const [unauth, setUnauth] = useState(false);

  const [location, setLocation] = useState<LocationSelection>({
    lat: 10.7769,
    lng: 106.7009,
    province: "TP. Hồ Chí Minh",
    address: "Số 1 Võ Văn Ngân, TP. Thủ Đức, TP.HCM",
    distanceKm: 8.5,
  });

  const [voucherCode, setVoucherCode] = useState(initialVoucher);
  const [appliedVoucher, setAppliedVoucher] = useState<string | null>(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [checkingVoucher, setCheckingVoucher] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState<PaymentOption>("VNPAY");
  const [installmentMonths, setInstallmentMonths] = useState<3 | 6 | 9 | 12>(6);
  const [submitting, setSubmitting] = useState(false);

  const [createdOrder, setCreatedOrder] = useState<CreatedOrderInfo | null>(null);
  const [vnpayUrls, setVnpayUrls] = useState<{
    paymentUrl: string;
    isDevSandbox: boolean;
    simulatorEnabled: boolean;
    simulatorSuccessUrl: string | null;
    simulatorFailUrl: string | null;
  } | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    if (returnPaymentStatus) {
      // Đồng bộ badge giỏ hàng trên Header ngay sau khi thanh toán quay về
      window.dispatchEvent(new Event("tf-cart-updated"));
      return;
    }

    let active = true;
    // Direct Buy Now / Saved Build mode: chỉ cần kiểm tra session user & voucher (giữ nguyên giỏ hàng!)
    if (isDirectBuy && directBuyItems) {
      fetch("/api/auth/me", { credentials: "include" })
        .then(async (meRes) => {
          if (!active) return;
          if (!meRes.ok) {
            setUnauth(true);
            return;
          }
          const meJson = (await meRes.json()) as {
            success: boolean;
            data?: { user?: UserProfileBrief | null };
          };
          if (!meJson.data?.user) {
            setUnauth(true);
            return;
          }
          setUserBrief(meJson.data.user);
          const directSub = directBuyItems.reduce((s, i) => s + i.lineTotal, 0);
          if (initialVoucher && directSub > 0) {
            const vr = await fetch("/api/vouchers/validate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ code: initialVoucher, subtotal: directSub }),
            });
            const vj = (await vr.json()) as {
              success: boolean;
              data?: { voucher: { code: string }; discountAmount: number };
            };
            if (active && vr.ok && vj.success && vj.data) {
              setAppliedVoucher(vj.data.voucher.code);
              setDiscountAmount(vj.data.discountAmount);
            }
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }

    Promise.all([
      fetch("/api/cart", { credentials: "include" }),
      fetch("/api/auth/me", { credentials: "include" }).catch(() => null),
    ])
      .then(async ([cartRes, meRes]) => {
        if (!active) return;
        if (cartRes.status === 401) {
          setUnauth(true);
          return;
        }
        if (meRes && meRes.ok) {
          const meJson = (await meRes.json()) as {
            success: boolean;
            data?: { user?: UserProfileBrief | null };
          };
          if (meJson.success && meJson.data?.user) {
            setUserBrief(meJson.data.user);
          }
        }

        const json = (await cartRes.json()) as {
          success: boolean;
          data?: { cart: { items: CartItemSummary[]; subtotal: number; itemCount: number } };
        };
        if (json.success && json.data?.cart) {
          const allCartItems = json.data.cart.items;
          const selectedSet = selectedKey ? new Set(selectedKey.split(",")) : null;
          const activeItems = selectedSet
            ? allCartItems.filter((it) => selectedSet.has(it.productId))
            : allCartItems;
          const activeSub = activeItems.reduce((s, i) => s + i.lineTotal, 0);
          const activeCnt = activeItems.reduce((s, i) => s + i.quantity, 0);

          setItems(activeItems);
          setSubtotal(activeSub);
          setItemCount(activeCnt);
          if (initialVoucher && activeSub > 0) {
            const vr = await fetch("/api/vouchers/validate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ code: initialVoucher, subtotal: activeSub }),
            });
            const vj = (await vr.json()) as {
              success: boolean;
              data?: { voucher: { code: string }; discountAmount: number };
            };
            if (active && vr.ok && vj.success && vj.data) {
              setAppliedVoucher(vj.data.voucher.code);
              setDiscountAmount(vj.data.discountAmount);
            }
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialVoucher, returnPaymentStatus, isDirectBuy, directBuyItems, selectedKey]);

  const netSubtotal = Math.max(0, subtotal - discountAmount);
  const shippingFee = calculateShippingFee(location.distanceKm, netSubtotal);
  const totalAmount = Math.max(0, netSubtotal + shippingFee);
  const installmentPlan = calculateInstallmentPlan(totalAmount, installmentMonths);

  async function handleValidateVoucher() {
    if (!voucherCode.trim()) return;
    setCheckingVoucher(true);
    try {
      const res = await fetch("/api/vouchers/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: voucherCode.trim(), subtotal }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: { voucher: { code: string }; discountAmount: number };
      };
      if (!res.ok || !json.success || !json.data) {
        setAppliedVoucher(null);
        setDiscountAmount(0);
        toast.error(json.error ?? "Mã Voucher không hợp lệ.");
        return;
      }
      setAppliedVoucher(json.data.voucher.code);
      setDiscountAmount(json.data.discountAmount);
      toast.success(
        `Đã áp dụng ${json.data.voucher.code} (-${formatVnd(json.data.discountAmount)})`,
      );
    } finally {
      setCheckingVoucher(false);
    }
  }

  function removeVoucher() {
    setAppliedVoucher(null);
    setDiscountAmount(0);
    setVoucherCode("");
  }

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    if (!location.address.trim()) {
      toast.error("Vui lòng nhập địa chỉ giao hàng.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          shippingAddress: location.address,
          province: location.province,
          lat: location.lat,
          lng: location.lng,
          paymentMethod,
          installmentMonths: paymentMethod === "INSTALLMENT" ? installmentMonths : undefined,
          voucherCode: appliedVoucher,
          pcBuildId,
          // Mua ngay trực tiếp -> không xóa giỏ hàng; Chọn từ giỏ -> chỉ xóa đúng các món đã chọn
          removeFromCart: !isDirectBuy,
          items: items.map((it) => ({
            productId: it.productId,
            quantity: it.quantity,
          })),
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: {
          order: {
            id: string;
            orderCode: string;
            status: string;
            totalAmount: number;
            payment: {
              paymentMethod: PaymentOption;
              paymentStatus: string;
              monthlyPayment: number | null;
              installmentMonths: number | null;
            } | null;
          };
        };
      };
      if (!res.ok || !json.success || !json.data?.order) {
        toast.error(json.error ?? "Đặt hàng không thành công.");
        return;
      }

      const o = json.data.order;
      trackClientEvent("purchase");
      window.dispatchEvent(new Event("tf-cart-updated"));

      setCreatedOrder({
        id: o.id,
        orderCode: o.orderCode,
        status: o.status,
        totalAmount: o.totalAmount,
        shippingAddress: location.address,
        province: location.province,
        paymentMethod,
        paymentStatus: o.payment?.paymentStatus ?? "PENDING",
        monthlyPayment: o.payment?.monthlyPayment,
        installmentMonths: o.payment?.installmentMonths,
      });

      if (paymentMethod === "VNPAY") {
        const payRes = await fetch("/api/payments/vnpay/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ orderId: o.id }),
        });
        const payJson = (await payRes.json()) as {
          success: boolean;
          data?: {
            paymentUrl: string;
            isDevSandbox: boolean;
            simulatorEnabled: boolean;
            simulatorSuccessUrl: string | null;
            simulatorFailUrl: string | null;
          };
        };
        if (payRes.ok && payJson.success && payJson.data) {
          setVnpayUrls(payJson.data);
        }
      }
      toast.success(`Đã tạo đơn hàng ${o.orderCode}!`);
    } finally {
      setSubmitting(false);
    }
  }

  async function downloadInvoicePdf(orderRef: string) {
    setDownloadingPdf(true);
    try {
      const res = await fetch("/api/documents/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ docType: "ORDER_INVOICE", orderId: orderRef }),
      });
      if (!res.ok) {
        toast.error("Không thể tải hóa đơn PDF.");
        return;
      }
      const code = res.headers.get("X-Document-Code") || "hoa-don-techforge";
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${code}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Đã tải hóa đơn ${code}.pdf`);
    } finally {
      setDownloadingPdf(false);
    }
  }

  function copyCardValue(label: string, value: string) {
    void navigator.clipboard?.writeText(value);
    toast.success(`Đã sao chép ${label}: ${value}`);
  }

  // ==================== 1. MÀN HÌNH KẾT QUẢ TRẢ VỀ TỪ VNPAY ====================
  if (returnPaymentStatus) {
    const ok = returnPaymentStatus === "success";
    const invalidSig = returnPaymentStatus === "invalid_signature";
    return (
      <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm">
        <div
          className={`px-6 py-8 text-center sm:px-8 ${
            ok
              ? "bg-emerald-50/70 border-b border-emerald-100"
              : invalidSig
                ? "bg-rose-50/70 border-b border-rose-100"
                : "bg-amber-50/70 border-b border-amber-100"
          }`}
        >
          <span
            className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${
              ok
                ? "bg-emerald-100 text-emerald-600"
                : invalidSig
                  ? "bg-rose-100 text-[#E11D48]"
                  : "bg-amber-100 text-amber-600"
            }`}
          >
            {ok ? (
              <CheckCircle2 className="h-8 w-8" />
            ) : invalidSig ? (
              <ShieldAlert className="h-8 w-8" />
            ) : (
              <AlertTriangle className="h-8 w-8" />
            )}
          </span>
          <h2 className="mt-4 text-xl font-extrabold text-[#0F172A]">
            {ok
              ? "Thanh toán VNPay thành công!"
              : invalidSig
                ? "Chặn giao dịch: Sai chữ ký / lệch số tiền"
                : "Thanh toán chưa hoàn tất hoặc đã hủy"}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#475569]">
            {ok
              ? "Chữ ký số HMAC-SHA512 và số tiền đã khớp chính xác. Đơn hàng của bạn đã được chuyển sang trạng thái Đã xác nhận."
              : invalidSig
                ? "Hệ thống phát hiện tham số trả về không khớp chữ ký HMAC-SHA512 hoặc lệch số tiền so với CSDL. Giao dịch đã bị từ chối và ghi vào nhật ký kiểm toán."
                : "Giao dịch đã bị hủy tại cổng VNPay. Đơn hàng vẫn được lưu ở trạng thái Chờ duyệt trong tài khoản của bạn."}
          </p>
          {returnOrderCode && (
            <div className="mt-3 flex justify-center">
              <CopyableCode code={returnOrderCode} variant="order" size="sm" prefix="Mã đơn:" />
            </div>
          )}
        </div>

        <div className="flex flex-wrap justify-center gap-2.5 p-6">
          {returnOrderCode && ok && (
            <>
              <button
                type="button"
                disabled={downloadingPdf}
                onClick={() => void downloadInvoicePdf(returnOrderCode)}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-slate-900 px-4 text-xs font-bold text-white transition-colors hover:bg-[#E11D48] disabled:opacity-50"
              >
                <FileDown className="h-4 w-4" />
                {downloadingPdf ? "Đang xuất PDF..." : "Tải Hóa đơn PDF (QR)"}
              </button>
              <Link
                href={`/verify-document?code=${encodeURIComponent(returnOrderCode)}`}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
              >
                <ShieldCheck className="h-4 w-4" />
                Xác thực QR
              </Link>
            </>
          )}
          {returnOrderCode && (
            <Link
              href={`/track-order?code=${encodeURIComponent(returnOrderCode)}`}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-[#0F172A] hover:border-rose-300 hover:text-[#E11D48]"
            >
              Theo dõi đơn hàng
            </Link>
          )}
          <Link
            href="/account"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#E11D48] px-4 text-xs font-bold text-white hover:bg-[#BE123C]"
          >
            Xem Đơn hàng của tôi
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  // ==================== 2. MÀN HÌNH ĐẶT HÀNG THÀNH CÔNG / CHỜ THANH TOÁN ====================
  if (createdOrder) {
    const isVnPay = createdOrder.paymentMethod === "VNPAY";
    const isInstallment = createdOrder.paymentMethod === "INSTALLMENT";

    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm">
          {/* Header summary */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-slate-50/70 p-5 sm:p-6">
            <div className="flex items-center gap-3.5">
              <span
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                  isVnPay
                    ? "bg-blue-100 text-blue-600"
                    : "bg-emerald-100 text-emerald-600"
                }`}
              >
                {isVnPay ? <CreditCard className="h-6 w-6" /> : <CheckCircle2 className="h-6 w-6" />}
              </span>
              <div>
                <h2 className="text-lg font-extrabold text-[#0F172A]">
                  {isVnPay ? "Đơn hàng đã tạo — Sẵn sàng thanh toán" : "Đặt hàng thành công!"}
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#475569]">
                  <CopyableCode code={createdOrder.orderCode} variant="order" size="sm" />
                  <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-[10.5px] font-bold text-slate-700">
                    {createdOrder.paymentMethod === "VNPAY"
                      ? "VNPay Sandbox"
                      : isInstallment
                        ? "Trả góp"
                        : "COD"}
                  </span>
                </div>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[11px] font-medium text-[#475569]">Số tiền thanh toán</p>
              <p className="font-mono text-2xl font-extrabold text-[#E11D48] tabular-nums">
                {formatVnd(createdOrder.totalAmount)}
              </p>
            </div>
          </div>

          <div className="space-y-4 p-5 sm:p-6">
            {/* Compact delivery info */}
            <div className="flex items-start gap-2.5 rounded-xl bg-[#F8FAFC] p-3 text-xs text-[#475569]">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#E11D48]" />
              <div>
                <span className="font-bold text-[#0F172A]">{createdOrder.province}</span> —{" "}
                {createdOrder.shippingAddress}
              </div>
            </div>

            {/* VNPay Sandbox Action Card */}
            {isVnPay && vnpayUrls && (
              <div className="space-y-4 rounded-2xl border border-blue-200 bg-blue-50/60 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold text-blue-950">
                      Thanh toán an toàn qua VNPay Sandbox
                    </p>
                    <p className="text-[11px] text-blue-800">
                      URL được ký số <strong>HMAC-SHA512</strong>. Chọn{" "}
                      <strong>Thẻ nội địa &amp; Tài khoản ngân hàng → NCB</strong> ở bước tiếp theo.
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                      vnpayUrls.isDevSandbox
                        ? "bg-amber-100 text-amber-800 ring-1 ring-amber-200"
                        : "bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200"
                    }`}
                  >
                    {vnpayUrls.isDevSandbox ? "Chưa gắn key thật" : "Đã kết nối Sandbox"}
                  </span>
                </div>

                {/* Main CTA */}
                <div className="flex flex-wrap gap-2">
                  <a
                    href={vnpayUrls.paymentUrl}
                    className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white shadow-sm transition-all hover:bg-blue-700 active:scale-[0.99] sm:flex-none"
                  >
                    <Lock className="h-4 w-4" />
                    Thanh toán ngay qua VNPay Sandbox
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  {vnpayUrls.simulatorEnabled &&
                    vnpayUrls.simulatorSuccessUrl &&
                    vnpayUrls.simulatorFailUrl && (
                      <>
                        <a
                          href={vnpayUrls.simulatorSuccessUrl}
                          className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          Dự phòng: Thành công
                        </a>
                        <a
                          href={vnpayUrls.simulatorFailUrl}
                          className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-[#E11D48] px-4 text-xs font-bold text-white hover:bg-[#BE123C]"
                        >
                          Dự phòng: Thất bại
                        </a>
                      </>
                    )}
                </div>

                {/* Copyable NCB Test Card */}
                {!vnpayUrls.isDevSandbox && (
                  <div className="rounded-xl border border-blue-200/80 bg-white p-3.5">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-blue-700">
                      Thông tin thẻ test NCB (không trừ tiền thật — bấm để sao chép)
                    </p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {NCB_TEST_CARD.map((f) => (
                        <button
                          key={f.label}
                          type="button"
                          onClick={() => copyCardValue(f.label, f.value)}
                          className="group flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/50"
                        >
                          <span className="min-w-0">
                            <span className="block text-[10px] text-slate-500">{f.label}</span>
                            <span className="block truncate font-mono text-[11.5px] font-bold text-[#0F172A]">
                              {f.value}
                            </span>
                          </span>
                          <Copy className="h-3 w-3 shrink-0 text-slate-400 group-hover:text-blue-600" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Installment summary */}
            {isInstallment && createdOrder.monthlyPayment && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                <p className="font-bold">Kế hoạch trả góp mô phỏng đã được ghi nhận</p>
                <p className="mt-1">
                  Kỳ hạn <strong>{createdOrder.installmentMonths} tháng</strong> · Góp dự kiến{" "}
                  <strong className="font-mono text-sm text-[#E11D48]">
                    {formatVnd(createdOrder.monthlyPayment)}/tháng
                  </strong>
                  .
                </p>
              </div>
            )}

            {/* COD note */}
            {createdOrder.paymentMethod === "COD" && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-900">
                Nhân viên TechForge PC sẽ xác nhận đơn hàng và giao tới bạn. Bạn được kiểm tra linh kiện nguyên seal trước khi thanh toán.
              </div>
            )}

            {/* Secondary action row */}
            <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                disabled={downloadingPdf}
                onClick={() => void downloadInvoicePdf(createdOrder.id)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-bold text-white hover:bg-[#E11D48] disabled:opacity-50"
              >
                <FileDown className="h-3.5 w-3.5" />
                {downloadingPdf ? "Đang xuất..." : "Tải Hóa đơn PDF (QR)"}
              </button>
              <Link
                href={`/track-order?code=${encodeURIComponent(createdOrder.orderCode)}`}
                className="inline-flex h-9 items-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-[#0F172A] hover:border-rose-300 hover:text-[#E11D48]"
              >
                Theo dõi đơn hàng
              </Link>
              <Link
                href="/account"
                className="inline-flex h-9 items-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-[#475569] hover:text-[#0F172A]"
              >
                Về Tài khoản
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== 3. TRẠNG THÁI LOADING / UNAUTH / GIỎ TRỐNG ====================
  if (loading) {
    return (
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="h-[520px] animate-pulse rounded-2xl bg-white lg:col-span-7" />
        <div className="h-[420px] animate-pulse rounded-2xl bg-white lg:col-span-5" />
      </div>
    );
  }

  if (unauth) {
    return (
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center">
        <Lock className="mx-auto h-10 w-10 text-slate-400" />
        <h2 className="mt-3 text-lg font-extrabold text-[#0F172A]">
          Vui lòng đăng nhập để thanh toán
        </h2>
        <p className="mt-1 text-xs text-[#475569]">
          Đăng nhập giúp lưu đơn hàng, áp mã giảm giá và nhận hóa đơn PDF ký số QR.
        </p>
        <Link
          href="/login?next=/checkout"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#E11D48] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#BE123C]"
        >
          Đăng nhập ngay
        </Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-12 text-center">
        <Package className="mx-auto h-10 w-10 text-slate-300" />
        <h2 className="mt-3 text-base font-extrabold text-[#0F172A]">
          Chưa có sản phẩm nào trong giỏ hàng
        </h2>
        <p className="mt-1 text-xs text-[#475569]">
          Chọn linh kiện lẻ hoặc lắp nhanh bộ PC tương thích để tiến hành đặt hàng.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2.5">
          <Link
            href="/products"
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-[#E11D48]"
          >
            Xem linh kiện PC
          </Link>
          <Link
            href="/build-pc"
            className="rounded-xl bg-[#E11D48] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#BE123C]"
          >
            Build PC Tự động
          </Link>
        </div>
      </div>
    );
  }

  const paymentOptions: Array<{
    id: PaymentOption;
    title: string;
    desc: string;
    badge?: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: "VNPAY",
      title: "VNPay Sandbox (Online)",
      desc: "Chuyển sang cổng VNPay ký số HMAC-SHA512 · Dùng thẻ test NCB miễn phí",
      badge: "Khuyên dùng",
      icon: CreditCard,
    },
    {
      id: "INSTALLMENT",
      title: "Trả góp theo kỳ hạn",
      desc: "Mô phỏng trả góp 3 / 6 / 9 / 12 tháng, hiển thị rõ số tiền mỗi tháng",
      icon: CalendarClock,
    },
    {
      id: "COD",
      title: "Thanh toán khi nhận hàng (COD)",
      desc: "Kiểm tra linh kiện nguyên seal rồi mới thanh toán trực tiếp cho shipper",
      icon: Banknote,
    },
  ];

  const ctaLabel = submitting
    ? "Đang tạo đơn hàng..."
    : paymentMethod === "VNPAY"
      ? `Đặt hàng & Thanh toán ${formatVnd(totalAmount)}`
      : paymentMethod === "INSTALLMENT"
        ? `Xác nhận Trả góp (${installmentMonths} tháng)`
        : `Đặt hàng COD (${formatVnd(totalAmount)})`;

  // ==================== 4. FORM THANH TOÁN CHÍNH ====================
  return (
    <form onSubmit={handlePlaceOrder} className="grid gap-6 lg:grid-cols-12">
      {/* Left: Delivery + Payment */}
      <div className="space-y-5 lg:col-span-7">
        {/* Card 1: Recipient & Shipping Map */}
        <section className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-50 text-xs font-extrabold text-[#E11D48] ring-1 ring-rose-200">
                1
              </span>
              <h2 className="text-base font-extrabold text-[#0F172A]">
                Thông tin &amp; Địa chỉ giao hàng
              </h2>
            </div>
            <Link
              href="/account"
              className="text-[11.5px] font-semibold text-[#E11D48] hover:underline"
            >
              Sửa hồ sơ
            </Link>
          </div>

          {userBrief && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-[#F8FAFC] px-3.5 py-2.5 text-xs ring-1 ring-slate-200/70">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#0F172A]">
                <User className="h-3.5 w-3.5 text-[#E11D48]" />
                {userBrief.fullName}
              </span>
              <span className="text-[#475569]">{userBrief.phone || "Chưa cập nhật SĐT"}</span>
              <span className="text-slate-400">·</span>
              <span className="font-mono text-[11px] text-[#475569]">{userBrief.email}</span>
            </div>
          )}

          <DynamicShippingMap value={location} onChange={setLocation} />

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-bold text-[#475569]">Tỉnh / Thành phố</label>
              <input
                type="text"
                value={location.province}
                onChange={(e) => setLocation({ ...location, province: e.target.value })}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-xs font-semibold text-[#0F172A] outline-none focus:border-[#E11D48] focus:bg-white"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-[#475569]">
                Khoảng cách &amp; Phí ship ước tính
              </label>
              <div className="mt-1 flex h-10 items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs">
                <span className="font-mono font-bold text-[#0F172A] tabular-nums">
                  {location.distanceKm} km
                </span>
                <span
                  className={`inline-flex items-center gap-1 font-bold ${
                    shippingFee === 0 ? "text-emerald-700" : "text-[#0F172A]"
                  }`}
                >
                  <Truck className="h-3.5 w-3.5 text-emerald-600" />
                  {shippingFee === 0 ? "Miễn phí" : formatVnd(shippingFee)}
                </span>
              </div>
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-[#475569]">
              Địa chỉ nhận hàng chi tiết
            </label>
            <input
              type="text"
              required
              value={location.address}
              onChange={(e) => setLocation({ ...location, address: e.target.value })}
              placeholder="Số nhà, tên đường, phường/xã, quận/huyện..."
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-xs text-[#0F172A] outline-none focus:border-[#E11D48] focus:bg-white"
            />
            <p className="mt-1 text-[11px] text-[#475569]">
              Dự kiến giao hàng: <strong className="text-[#0F172A]">{estimateDeliveryEta(location.distanceKm)}</strong>
            </p>
          </div>
        </section>

        {/* Card 2: Payment Methods */}
        <section className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xs">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-50 text-xs font-extrabold text-[#E11D48] ring-1 ring-rose-200">
              2
            </span>
            <h2 className="text-base font-extrabold text-[#0F172A]">
              Phương thức thanh toán
            </h2>
          </div>

          <div className="space-y-2.5">
            {paymentOptions.map((m) => {
              const Icon = m.icon;
              const active = paymentMethod === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
                  className={`flex w-full items-start gap-3.5 rounded-xl border p-4 text-left transition-all ${
                    active
                      ? "border-[#E11D48] bg-rose-50/40 ring-1 ring-[#E11D48]"
                      : "border-[#E2E8F0] bg-white hover:border-slate-300 hover:bg-slate-50/60"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      active
                        ? "bg-[#E11D48] text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold text-[#0F172A]">{m.title}</span>
                      {m.badge && (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                          {m.badge}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-[#475569]">{m.desc}</p>
                  </div>
                  <span
                    className={`mt-2 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                      active ? "border-[#E11D48]" : "border-slate-300"
                    }`}
                  >
                    {active && <span className="h-2.5 w-2.5 rounded-full bg-[#E11D48]" />}
                  </span>
                </button>
              );
            })}
          </div>

          {paymentMethod === "VNPAY" && (
            <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-3 text-xs text-blue-900">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
              <p className="leading-relaxed">
                Sau khi nhấn <strong>Đặt hàng &amp; Thanh toán</strong>, bạn sẽ chuyển sang cổng{" "}
                <strong>VNPay Sandbox</strong> (có sẵn thông tin thẻ test NCB để copy nhanh) và hệ thống tự động xác thực <strong>HMAC-SHA512</strong> khi quay về.
              </p>
            </div>
          )}

          {paymentMethod === "INSTALLMENT" && (
            <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
              <p className="text-xs font-bold text-amber-900">Chọn kỳ hạn trả góp:</p>
              <div className="grid grid-cols-4 gap-2">
                {([3, 6, 9, 12] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setInstallmentMonths(m)}
                    className={`rounded-lg border py-2 text-xs font-bold transition-colors ${
                      installmentMonths === m
                        ? "border-amber-600 bg-amber-600 text-white"
                        : "border-amber-200 bg-white text-amber-900 hover:bg-amber-100"
                    }`}
                  >
                    {m} tháng
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-200/70 pt-2.5 text-xs text-amber-900">
                <span>
                  Lãi suất mô phỏng: <strong>{installmentPlan.annualRatePct}%/năm</strong>
                </span>
                <span>
                  Góp mỗi tháng:{" "}
                  <strong className="font-mono text-sm font-extrabold text-[#E11D48] tabular-nums">
                    {formatVnd(installmentPlan.monthlyPayment)}
                  </strong>
                </span>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Right: Sticky Order Summary */}
      <aside className="lg:col-span-5">
        <div className="sticky top-20 space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-extrabold text-[#0F172A]">
              {isDirectBuy
                ? `Mua ngay (${itemCount} SP)`
                : `Đơn hàng đã chọn (${itemCount} SP)`}
            </h2>
            <Link
              href={isDirectBuy ? "/products" : "/cart"}
              className="text-xs font-semibold text-[#E11D48] hover:underline"
            >
              {isDirectBuy ? "Tiếp tục xem SP" : "Quay lại Giỏ hàng"}
            </Link>
          </div>

          <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto pr-1">
            {items.map((it) => (
              <li key={it.productId} className="flex items-center gap-3 py-2.5 first:pt-0">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-[#F8FAFC]">
                  <ProductImage
                    src={it.product.imageUrl}
                    alt={it.product.name}
                    categoryCode={it.product.categoryCode}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="line-clamp-1 text-xs font-bold text-[#0F172A]">
                    {it.product.name}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <CopyableCode code={it.product.sku} variant="sku" />
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700 tabular-nums">
                      ×{it.quantity}
                    </span>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-xs font-extrabold text-[#0F172A] tabular-nums">
                  {formatVnd(it.lineTotal)}
                </span>
              </li>
            ))}
          </ul>

          {/* Voucher */}
          <div className="border-t border-slate-100 pt-3">
            {appliedVoucher ? (
              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-emerald-800">
                  <Tag className="h-3.5 w-3.5" />
                  Đã áp dụng <span className="font-mono">{appliedVoucher}</span> (-
                  {formatVnd(discountAmount)})
                </span>
                <button
                  type="button"
                  onClick={removeVoucher}
                  aria-label="Gỡ mã giảm giá"
                  className="rounded p-0.5 text-emerald-700 hover:bg-emerald-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={voucherCode}
                    onChange={(e) => setVoucherCode(e.target.value)}
                    placeholder="Nhập mã Voucher..."
                    className="h-9 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pr-2 pl-8 font-mono text-xs uppercase outline-none focus:border-[#E11D48] focus:bg-white"
                  />
                </div>
                <button
                  type="button"
                  disabled={checkingVoucher}
                  onClick={() => void handleValidateVoucher()}
                  className="h-9 rounded-xl bg-slate-900 px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#E11D48] disabled:opacity-50"
                >
                  {checkingVoucher ? "..." : "Áp mã"}
                </button>
              </div>
            )}
          </div>

          {/* Totals breakdown */}
          <div className="space-y-2 border-t border-slate-100 pt-3 text-xs">
            <div className="flex justify-between">
              <span className="text-[#475569]">Tạm tính ({itemCount} SP):</span>
              <span className="font-mono font-bold text-[#0F172A] tabular-nums">
                {formatVnd(subtotal)}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Giảm giá Voucher:</span>
                <span className="font-mono font-bold tabular-nums">
                  -{formatVnd(discountAmount)}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#475569]">Phí vận chuyển ({location.distanceKm} km):</span>
              <span
                className={`font-mono font-bold tabular-nums ${
                  shippingFee === 0 ? "text-emerald-700" : "text-[#0F172A]"
                }`}
              >
                {shippingFee === 0 ? "MIỄN PHÍ" : formatVnd(shippingFee)}
              </span>
            </div>
          </div>

          <div className="flex items-baseline justify-between border-t border-slate-200 pt-3">
            <span className="text-sm font-extrabold text-[#0F172A]">Tổng thanh toán:</span>
            <span className="font-mono text-2xl font-extrabold text-[#E11D48] tabular-nums">
              {formatVnd(totalAmount)}
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#E11D48] text-sm font-bold text-white shadow-sm transition-all hover:bg-[#BE123C] active:scale-[0.99] disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
            {ctaLabel}
          </button>

          {/* Compact trust strip */}
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 pt-1 text-[10.5px] font-medium text-[#475569]">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              Ký số HMAC-SHA512
            </span>
            <span className="inline-flex items-center gap-1">
              <FileDown className="h-3.5 w-3.5 text-blue-600" />
              Hóa đơn PDF QR
            </span>
            <span className="inline-flex items-center gap-1">
              <RotateCcw className="h-3.5 w-3.5 text-violet-600" />
              Hỗ trợ đổi/trả RMA
            </span>
          </div>
        </div>
      </aside>
    </form>
  );
}
