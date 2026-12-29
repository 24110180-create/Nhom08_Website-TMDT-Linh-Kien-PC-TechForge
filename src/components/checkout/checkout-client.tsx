"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileDown,
  Lock,
  MapPin,
  QrCode,
  ShieldAlert,
  Tag,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { CopyableCode } from "@/components/shared/copyable-code";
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
  loading: () => <div className="h-[320px] animate-pulse rounded-xl bg-slate-100" />,
});

interface CartItemSummary {
  productId: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  product: { name: string; sku: string };
}

interface CreatedOrderInfo {
  id: string;
  orderCode: string;
  status: string;
  totalAmount: number;
  paymentMethod: "VNPAY" | "VIETQR" | "INSTALLMENT" | "COD";
  paymentStatus: string;
  monthlyPayment?: number | null;
  installmentMonths?: number | null;
}

export function CheckoutClient({
  initialVoucher = "",
  returnOrderCode = "",
  returnPaymentStatus = "",
}: {
  initialVoucher?: string;
  returnOrderCode?: string;
  returnPaymentStatus?: string;
}) {
  const [items, setItems] = useState<CartItemSummary[]>([]);
  const [subtotal, setSubtotal] = useState(0);
  const [loading, setLoading] = useState(true);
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

  const [paymentMethod, setPaymentMethod] = useState<"VNPAY" | "VIETQR" | "INSTALLMENT" | "COD">("VNPAY");
  const [installmentMonths, setInstallmentMonths] = useState<3 | 6 | 9 | 12>(6);
  const [submitting, setSubmitting] = useState(false);

  const [createdOrder, setCreatedOrder] = useState<CreatedOrderInfo | null>(null);
  const [vnpayUrls, setVnpayUrls] = useState<{
    paymentUrl: string;
    simulatorSuccessUrl: string;
    simulatorFailUrl: string;
  } | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    fetch("/api/cart", { credentials: "include" })
      .then(async (res) => {
        if (res.status === 401) {
          setUnauth(true);
          return;
        }
        const json = (await res.json()) as {
          success: boolean;
          data?: { cart: { items: CartItemSummary[]; subtotal: number } };
        };
        if (json.success && json.data?.cart) {
          setItems(json.data.cart.items);
          setSubtotal(json.data.cart.subtotal);
          if (initialVoucher && json.data.cart.subtotal > 0) {
            void fetch("/api/vouchers/validate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ code: initialVoucher, subtotal: json.data.cart.subtotal }),
            }).then(async (vr) => {
              const vj = (await vr.json()) as {
                success: boolean;
                data?: { voucher: { code: string }; discountAmount: number };
              };
              if (vr.ok && vj.success && vj.data) {
                setAppliedVoucher(vj.data.voucher.code);
                setDiscountAmount(vj.data.discountAmount);
              }
            });
          }
        }
      })
      .finally(() => setLoading(false));
  }, [initialVoucher]);

  const shippingFee = calculateShippingFee(location.distanceKm, Math.max(0, subtotal - discountAmount));
  const totalAmount = Math.max(0, subtotal - discountAmount + shippingFee);
  const installmentPlan = calculateInstallmentPlan(totalAmount, installmentMonths);

  async function handleValidateVoucher() {
    if (!voucherCode.trim()) return;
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
    toast.success(`Đã áp dụng ${json.data.voucher.code} (-${formatVnd(json.data.discountAmount)})`);
  }

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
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
              paymentMethod: "VNPAY" | "VIETQR" | "INSTALLMENT" | "COD";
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
      setCreatedOrder({
        id: o.id,
        orderCode: o.orderCode,
        status: o.status,
        totalAmount: o.totalAmount,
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
            simulatorSuccessUrl: string;
            simulatorFailUrl: string;
          };
        };
        if (payRes.ok && payJson.success && payJson.data) {
          setVnpayUrls(payJson.data);
        }
      }
      toast.success(`Đã tạo đơn hàng #${o.orderCode}!`);
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmVietQr() {
    if (!createdOrder) return;
    const res = await fetch("/api/payments/vietqr/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ orderId: createdOrder.id }),
    });
    if (res.ok) {
      setCreatedOrder({ ...createdOrder, paymentStatus: "PAID", status: "CONFIRMED" });
      toast.success("Đã xác nhận thanh toán VietQR mô phỏng!");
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

  // Callback banner khi redirect về từ VNPay Sandbox
  if (returnPaymentStatus) {
    const ok = returnPaymentStatus === "success";
    const invalidSig = returnPaymentStatus === "invalid_signature";
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center shadow-sm">
        {ok ? (
          <CheckCircle2 className="mx-auto h-12 w-12 text-[#10B981]" />
        ) : (
          <ShieldAlert className="mx-auto h-12 w-12 text-[#E11D48]" />
        )}
        <h2 className="mt-3 text-xl font-extrabold text-[#0F172A]">
          {ok
            ? "Thanh toán VNPay thành công!"
            : invalidSig
              ? "Cảnh báo: Chữ ký VNPay không hợp lệ!"
              : "Thanh toán chưa hoàn tất / Đã hủy"}
        </h2>
        {returnOrderCode && (
          <div className="mt-2 flex justify-center">
            <CopyableCode code={returnOrderCode} variant="order" size="sm" prefix="Mã đơn:" />
          </div>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {returnOrderCode && (
            <>
              <button
                type="button"
                disabled={downloadingPdf}
                onClick={() => void downloadInvoicePdf(returnOrderCode)}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-[#E11D48]"
              >
                <FileDown className="h-4 w-4" />
                {downloadingPdf ? "Đang xuất..." : "Tải Hóa đơn PDF QR"}
              </button>
              <Link
                href={`/track-order?code=${encodeURIComponent(returnOrderCode)}`}
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-xs font-bold text-[#0F172A] hover:border-rose-400"
              >
                Theo dõi đơn hàng
              </Link>
            </>
          )}
          <Link
            href="/account"
            className="rounded-lg bg-[#E11D48] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#BE123C]"
          >
            Xem Đơn hàng của tôi
          </Link>
        </div>
      </div>
    );
  }

  if (createdOrder) {
    const vietQrImg = `https://img.vietqr.io/image/VCB-0123456789-compact2.png?amount=${Math.round(createdOrder.totalAmount)}&addInfo=${encodeURIComponent(createdOrder.orderCode)}&accountName=TECHFORGE%20PC`;
    return (
      <div className="mx-auto max-w-2xl space-y-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="h-10 w-10 shrink-0 text-[#10B981]" />
          <div className="space-y-1">
            <h2 className="text-xl font-extrabold text-[#0F172A]">
              Đặt hàng thành công!
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
              <CopyableCode code={createdOrder.orderCode} variant="order" size="sm" prefix="Mã đơn:" />
              <span>
                Trạng thái: <strong>{createdOrder.status}</strong> · Thanh toán:{" "}
                <strong>{createdOrder.paymentStatus}</strong> ({createdOrder.paymentMethod})
              </span>
            </div>
          </div>
        </div>

        {/* VNPay Sandbox Actions */}
        {createdOrder.paymentMethod === "VNPAY" && vnpayUrls && (
          <div className="space-y-3 rounded-xl border border-blue-200 bg-blue-50/70 p-4">
            <p className="text-xs font-extrabold text-blue-900">
              Cổng thanh toán VNPay Sandbox (đã ký HMAC-SHA512)
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href={vnpayUrls.simulatorSuccessUrl}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#10B981] px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Mô phỏng Thanh toán THÀNH CÔNG
              </a>
              <a
                href={vnpayUrls.simulatorFailUrl}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#E11D48] px-4 py-2 text-xs font-bold text-white hover:bg-[#BE123C]"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                Mô phỏng THẤT BẠI
              </a>
              <a
                href={vnpayUrls.paymentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-white px-4 py-2 text-xs font-bold text-blue-700 hover:bg-blue-50"
              >
                Mở URL Sandbox thật
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        )}

        {/* VietQR động */}
        {createdOrder.paymentMethod === "VIETQR" && createdOrder.paymentStatus !== "PAID" && (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 text-center">
            <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-900">
              <QrCode className="h-4 w-4" />
              Quét mã VietQR động ({formatVnd(createdOrder.totalAmount)} · ND: {createdOrder.orderCode})
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={vietQrImg}
              alt={`Mã VietQR thanh toán đơn ${createdOrder.orderCode}`}
              className="h-56 w-auto rounded-lg border border-emerald-200 bg-white p-2"
            />
            <button
              type="button"
              onClick={confirmVietQr}
              className="rounded-lg bg-[#10B981] px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              Xác nhận đã chuyển khoản (Demo)
            </button>
          </div>
        )}

        {/* Trả góp */}
        {createdOrder.paymentMethod === "INSTALLMENT" && createdOrder.monthlyPayment && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            Đã duyệt kế hoạch trả góp mô phỏng <strong>{createdOrder.installmentMonths} tháng</strong>:{" "}
            <strong className="font-mono">{formatVnd(createdOrder.monthlyPayment)}/tháng</strong>.
          </div>
        )}

        <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            disabled={downloadingPdf}
            onClick={() => void downloadInvoicePdf(createdOrder.id)}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-[#E11D48]"
          >
            <FileDown className="h-4 w-4" />
            {downloadingPdf ? "Đang xuất..." : "Tải Hóa đơn PDF có QR"}
          </button>
          <Link
            href={`/track-order?code=${encodeURIComponent(createdOrder.orderCode)}`}
            className="rounded-lg bg-[#E11D48] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#BE123C]"
          >
            Theo dõi đơn hàng
          </Link>
          <Link
            href="/account"
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-xs font-bold text-[#0F172A] hover:border-rose-400"
          >
            Xem trong Tài khoản
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return <div className="h-96 animate-pulse rounded-2xl bg-white" />;
  }

  if (unauth) {
    return (
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center">
        <Lock className="mx-auto h-10 w-10 text-slate-400" />
        <h2 className="mt-3 text-lg font-extrabold text-[#0F172A]">
          Vui lòng đăng nhập để thanh toán
        </h2>
        <Link
          href="/login?next=/checkout"
          className="mt-4 inline-block rounded-lg bg-[#E11D48] px-5 py-2.5 text-sm font-bold text-white"
        >
          Đăng nhập
        </Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center">
        <p className="text-base font-bold text-[#0F172A]">Chưa có sản phẩm nào trong giỏ hàng.</p>
        <Link
          href="/products"
          className="mt-4 inline-block rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-[#E11D48]"
        >
          Quay lại mua sắm
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handlePlaceOrder} className="grid gap-6 lg:grid-cols-12">
      {/* Left: Shipping Map + Payment Method */}
      <div className="space-y-6 lg:col-span-7">
        <section className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-[#E11D48]" />
            <h2 className="text-base font-extrabold text-[#0F172A]">
              1. Địa chỉ giao hàng &amp; Bản đồ định vị (Leaflet + OpenStreetMap)
            </h2>
          </div>

          <DynamicShippingMap value={location} onChange={setLocation} />

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-bold text-[#475569]">Tỉnh / Thành phố</label>
              <input
                type="text"
                value={location.province}
                onChange={(e) => setLocation({ ...location, province: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 text-xs font-semibold text-[#0F172A]"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-[#475569]">Khoảng cách &amp; ETA</label>
              <div className="mt-1 flex h-10 items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs">
                <span className="font-mono font-bold text-[#0F172A]">{location.distanceKm} km</span>
                <span className="inline-flex items-center gap-1 text-[10px] text-[#475569]">
                  <Truck className="h-3 w-3 text-[#10B981]" />
                  {estimateDeliveryEta(location.distanceKm)}
                </span>
              </div>
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-[#475569]">Địa chỉ nhận hàng chi tiết</label>
            <input
              type="text"
              required
              value={location.address}
              onChange={(e) => setLocation({ ...location, address: e.target.value })}
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 text-xs text-[#0F172A] focus:border-[#E11D48] focus:bg-white focus:outline-none"
            />
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5">
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-[#E11D48]" />
            <h2 className="text-base font-extrabold text-[#0F172A]">
              2. Phương thức thanh toán điện tử
            </h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { id: "VNPAY" as const, title: "VNPay Sandbox", desc: "Ký HMAC-SHA512 + Simulator demo" },
              { id: "VIETQR" as const, title: "VietQR động", desc: "QR tự điền số tiền & mã đơn" },
              { id: "INSTALLMENT" as const, title: "Trả góp mô phỏng", desc: "Kỳ hạn 3 / 6 / 9 / 12 tháng" },
              { id: "COD" as const, title: "Thanh toán khi nhận hàng", desc: "Kiểm tra hàng trước khi trả tiền" },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setPaymentMethod(m.id)}
                className={`rounded-xl border p-3.5 text-left transition-all ${
                  paymentMethod === m.id
                    ? "border-[#E11D48] bg-rose-50/50 ring-1 ring-[#E11D48]"
                    : "border-[#E2E8F0] bg-[#F8FAFC] hover:border-slate-300"
                }`}
              >
                <p className="text-xs font-extrabold text-[#0F172A]">{m.title}</p>
                <p className="mt-0.5 text-[11px] text-[#475569]">{m.desc}</p>
              </button>
            ))}
          </div>

          {paymentMethod === "INSTALLMENT" && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-2">
              <p className="text-xs font-bold text-amber-900">Chọn kỳ hạn trả góp:</p>
              <div className="grid grid-cols-4 gap-2">
                {([3, 6, 9, 12] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setInstallmentMonths(m)}
                    className={`rounded-lg border py-2 text-xs font-bold ${
                      installmentMonths === m
                        ? "border-amber-600 bg-amber-600 text-white"
                        : "border-amber-200 bg-white text-amber-900"
                    }`}
                  >
                    {m} tháng
                  </button>
                ))}
              </div>
              <p className="text-xs text-amber-900">
                Lãi suất mô phỏng: <strong>{installmentPlan.annualRatePct}%/năm</strong> · Góp mỗi tháng:{" "}
                <strong className="font-mono text-sm text-[#E11D48]">
                  {formatVnd(installmentPlan.monthlyPayment)}
                </strong>
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Right Summary */}
      <aside className="lg:col-span-5">
        <div className="sticky top-20 space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0F172A]">
            Đơn hàng của bạn ({items.length} sản phẩm)
          </h2>

          <ul className="max-h-60 divide-y divide-slate-100 overflow-y-auto">
            {items.map((it) => (
              <li key={it.productId} className="flex items-start justify-between gap-2 py-2.5 text-xs">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="font-semibold text-[#0F172A]">
                    {it.product.name} <span className="text-[#475569] tabular-nums">×{it.quantity}</span>
                  </p>
                  <CopyableCode code={it.product.sku} variant="sku" />
                </div>
                <span className="shrink-0 font-bold text-[#0F172A] tabular-nums">
                  {formatVnd(it.lineTotal)}
                </span>
              </li>
            ))}
          </ul>

          <div className="flex gap-2 border-t border-slate-100 pt-3">
            <div className="relative flex-1">
              <Tag className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={voucherCode}
                onChange={(e) => setVoucherCode(e.target.value)}
                placeholder="Mã Voucher..."
                className="h-9 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] pr-2 pl-8 font-mono text-xs uppercase"
              />
            </div>
            <button
              type="button"
              onClick={handleValidateVoucher}
              className="rounded-lg bg-slate-900 px-3 text-xs font-bold text-white hover:bg-[#E11D48]"
            >
              Áp mã
            </button>
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-3 text-xs">
            <div className="flex justify-between">
              <span className="text-[#475569]">Tạm tính:</span>
              <span className="font-mono font-bold">{formatVnd(subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#10B981]">
                <span>Voucher ({appliedVoucher}):</span>
                <span className="font-mono font-bold">-{formatVnd(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#475569]">Phí vận chuyển ({location.distanceKm} km):</span>
              <span className="font-mono font-bold">
                {shippingFee === 0 ? "MIỄN PHÍ" : formatVnd(shippingFee)}
              </span>
            </div>
          </div>

          <div className="flex items-baseline justify-between border-t border-slate-200 pt-3">
            <span className="text-sm font-extrabold text-[#0F172A]">Tổng thanh toán:</span>
            <span className="font-mono text-2xl font-extrabold text-[#E11D48]">
              {formatVnd(totalAmount)}
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#E11D48] py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#BE123C] disabled:opacity-50 active:scale-95"
          >
            {submitting ? "Đang xử lý đơn hàng..." : "Xác nhận Đặt hàng"}
          </button>
        </div>
      </aside>
    </form>
  );
}
