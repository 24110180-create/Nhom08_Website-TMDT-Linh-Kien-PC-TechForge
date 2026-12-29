"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Package,
  Search,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { CopyableCode } from "@/components/shared/copyable-code";
import { ProductImage } from "@/components/shared/product-image";
import {
  ORDER_STATUS_META,
  ORDER_STEPS,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_META,
  type OrderStatusKey,
  type PaymentMethodKey,
  type PaymentStatusKey,
} from "@/lib/order-status";
import { formatVnd } from "@/lib/security";

interface TrackResultDTO {
  orderCode: string;
  status: OrderStatusKey;
  recipientMasked: string;
  province: string;
  distanceKm: number;
  shippingFee: number;
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  paymentMethod: PaymentMethodKey | null;
  paymentStatus: PaymentStatusKey | null;
  paidAt: string | null;
  invoiceDocCode: string | null;
  itemCount: number;
  items: Array<{ sku: string; name: string; imageUrl: string; quantity: number }>;
  createdAt: string;
}

export function TrackOrderClient({ initialCode = "" }: { initialCode?: string }) {
  const [code, setCode] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackResultDTO | null>(null);

  const runSearch = useCallback(async (target: string) => {
    const cleaned = target.trim().toUpperCase();
    if (!cleaned) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(`/api/orders/track?code=${encodeURIComponent(cleaned)}`);
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: TrackResultDTO;
      };
      if (!res.ok || !json.success || !json.data) {
        setError(json.error ?? "Không tìm thấy đơn hàng.");
        return;
      }
      setResult(json.data);
    } catch {
      setError("Lỗi kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialCode) return;
    const t = setTimeout(() => {
      setCode(initialCode);
      void runSearch(initialCode);
    }, 0);
    return () => clearTimeout(t);
  }, [initialCode, runSearch]);

  const stepIndex = result ? ORDER_STATUS_META[result.status].stepIndex : -1;
  const qrValue =
    result && typeof window !== "undefined"
      ? `${window.location.origin}/track-order?code=${encodeURIComponent(result.orderCode)}`
      : `https://techforge-pc.local/track-order?code=${encodeURIComponent(result?.orderCode ?? "")}`;

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runSearch(code);
        }}
        className="rounded-2xl bg-white p-5 ring-1 ring-slate-200/80 sm:p-6"
      >
        <label
          htmlFor="track-order-input"
          className="block text-xs font-extrabold uppercase tracking-wider text-[#0F172A]"
        >
          Nhập mã đơn hàng (TFO-...) để tra cứu tiến trình
        </label>
        <div className="mt-2.5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="track-order-input"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Ví dụ: TFO-20261201-0001"
              className="h-11 w-full rounded-xl border border-slate-300 bg-[#F8FAFC] pr-4 pl-10 text-sm font-semibold uppercase text-[#0F172A] tabular-nums focus:border-[#E11D48] focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !code.trim()}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#E11D48] px-6 text-sm font-bold text-white transition-all hover:bg-[#BE123C] disabled:opacity-50"
          >
            <Truck className="h-4 w-4" />
            {loading ? "Đang tra cứu..." : "Tra cứu đơn hàng"}
          </button>
        </div>
        <p className="mt-2.5 text-[11px] text-slate-500">
          Để bảo vệ quyền riêng tư, thông tin cá nhân nhạy cảm (email, SĐT, số nhà chi tiết) được hệ
          thống tự động che ẩn trên trang tra cứu công khai.
        </p>
      </form>

      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#E11D48]" />
          <div>
            <p className="font-bold">Không tìm thấy đơn hàng</p>
            <p className="mt-0.5 text-xs">{error}</p>
          </div>
        </div>
      )}

      {result && (
        <div className="space-y-5 rounded-2xl bg-white p-5 ring-1 ring-slate-200/80 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <CopyableCode code={result.orderCode} variant="order" size="sm" prefix="Mã đơn:" />
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${ORDER_STATUS_META[result.status].badge}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${ORDER_STATUS_META[result.status].dot}`} />
                  {ORDER_STATUS_META[result.status].label}
                </span>
              </div>
              <p className="text-xs text-slate-500 tabular-nums">
                Đặt lúc {new Date(result.createdAt).toLocaleString("vi-VN")} · Người nhận:{" "}
                <b className="text-[#0F172A]">{result.recipientMasked}</b>
              </p>
            </div>
            <div className="flex flex-col items-center">
              <QRCodeSVG value={qrValue} size={74} level="M" />
              <span className="mt-1 text-[10px] text-slate-400">QR Tra cứu</span>
            </div>
          </div>

          {/* Stepper */}
          {result.status === "CANCELLED" ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-800">
              Đơn hàng đã bị hủy.
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-2 rounded-xl bg-[#F8FAFC] p-4">
              {ORDER_STEPS.map((st, idx) => {
                const done = stepIndex >= idx;
                return (
                  <div key={st.key} className="flex flex-col items-center text-center">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold ${
                        done
                          ? "border-emerald-500 bg-emerald-500 text-white"
                          : "border-slate-300 bg-white text-slate-400"
                      }`}
                    >
                      {done ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                    </div>
                    <span
                      className={`mt-1.5 text-[11px] font-semibold ${
                        done ? "text-[#0F172A]" : "text-slate-400"
                      }`}
                    >
                      {st.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Location + Payment */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200/80 p-4 text-xs">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-[#E11D48]" />
                Khu vực giao hàng
              </p>
              <p className="mt-1 text-sm font-bold text-[#0F172A]">{result.province}</p>
              <p className="mt-0.5 text-slate-500 tabular-nums">
                Khoảng cách từ kho TP.HCM: {result.distanceKm.toFixed(1)} km · Phí ship{" "}
                {formatVnd(result.shippingFee)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 p-4 text-xs">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-slate-500">
                <Package className="h-3.5 w-3.5 text-blue-600" />
                Thanh toán &amp; Chứng từ
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="font-bold text-[#0F172A]">
                  {result.paymentMethod
                    ? PAYMENT_METHOD_LABEL[result.paymentMethod]
                    : "Chưa chọn"}
                </span>
                {result.paymentStatus && (
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${PAYMENT_STATUS_META[result.paymentStatus].badge}`}
                  >
                    {PAYMENT_STATUS_META[result.paymentStatus].label}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm font-extrabold text-[#E11D48] tabular-nums">
                {formatVnd(result.totalAmount)}
              </p>
              {result.invoiceDocCode && (
                <Link
                  href={`/verify-document?code=${encodeURIComponent(result.invoiceDocCode)}`}
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:underline"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Xác thực Hóa đơn PDF ({result.invoiceDocCode})
                </Link>
              )}
            </div>
          </div>

          {/* Item list */}
          <div>
            <p className="mb-2 text-xs font-bold text-[#0F172A]">
              Kiện hàng gồm {result.itemCount} sản phẩm
            </p>
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200/80">
              {result.items.map((it) => (
                <li key={it.sku} className="flex items-center gap-3 px-4 py-2.5 text-xs">
                  <ProductImage
                    src={it.imageUrl}
                    alt={it.name}
                    className="h-10 w-10 rounded-lg border border-slate-200 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-[#0F172A]">{it.name}</p>
                    <CopyableCode code={it.sku} variant="sku" />
                  </div>
                  <span className="font-bold text-[#0F172A] tabular-nums">×{it.quantity}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
