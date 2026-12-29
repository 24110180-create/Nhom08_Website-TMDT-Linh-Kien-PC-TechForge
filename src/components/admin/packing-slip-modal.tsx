"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Printer, X } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { formatVnd } from "@/lib/security";
import { PAYMENT_METHOD_LABEL, PAYMENT_STATUS_META, type PaymentMethodKey, type PaymentStatusKey } from "@/lib/order-status";

export interface PackingSlipOrder {
  orderCode: string;
  createdAt: string;
  province: string;
  shippingAddress: string;
  distanceKm: number;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  customer: {
    fullName: string;
    phone: string | null;
    email: string;
  };
  payment?: {
    paymentMethod: PaymentMethodKey;
    paymentStatus: PaymentStatusKey;
  } | null;
  items: Array<{
    sku: string;
    name: string;
    quantity: number;
    unitPrice: number;
  }>;
}

export function PackingSlipModal({
  open,
  onOpenChange,
  order,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: PackingSlipOrder;
}) {
  const trackUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/track-order?code=${encodeURIComponent(order.orderCode)}`
      : `https://techforge-pc.local/track-order?code=${encodeURIComponent(order.orderCode)}`;

  const totalQty = order.items.reduce((sum, it) => sum + it.quantity, 0);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="no-print fixed inset-0 z-[60] bg-slate-950/60 backdrop-blur-xs" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-[70] max-h-[92vh] w-[94vw] max-w-[560px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl outline-none print:static print:max-h-none print:w-full print:max-w-none print:translate-x-0 print:translate-y-0 print:overflow-visible print:rounded-none print:p-0 print:shadow-none">
          <div className="no-print mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
            <Dialog.Title className="text-sm font-bold text-[#0F172A]">
              Phiếu đóng gói / Giao nhận (Khổ A5)
            </Dialog.Title>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#E11D48] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#BE123C]"
              >
                <Printer className="h-3.5 w-3.5" />
                In phiếu (A5)
              </button>
              <Dialog.Close
                aria-label="Đóng"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </Dialog.Close>
            </div>
          </div>

          {/* Printable Sheet */}
          <div className="print-sheet space-y-4 rounded-xl border border-slate-300 bg-white p-4 text-[#0F172A]">
            <div className="flex items-start justify-between gap-4 border-b-2 border-[#0F172A] pb-3">
              <div>
                <p className="text-base font-extrabold tracking-tight">TECHFORGE PC</p>
                <p className="text-[11px] text-slate-600">
                  Kho trung tâm: TP. Hồ Chí Minh · Hotline: 1900 8868
                </p>
                <p className="mt-1.5 text-xs font-bold uppercase tracking-wide text-[#E11D48]">
                  Phiếu Đóng Gói &amp; Nhặt Kho
                </p>
              </div>
              <div className="flex flex-col items-center">
                <QRCodeSVG value={trackUrl} size={76} level="M" />
                <p className="mt-1 text-[9.5px] font-semibold text-slate-500">
                  Quét theo dõi đơn
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-[11.5px]">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                <p className="text-[10px] font-semibold uppercase text-slate-500">Mã đơn hàng</p>
                <p className="text-sm font-extrabold tabular-nums">{order.orderCode}</p>
                <p className="mt-0.5 text-[10.5px] text-slate-600 tabular-nums">
                  {new Date(order.createdAt).toLocaleString("vi-VN")}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                <p className="text-[10px] font-semibold uppercase text-slate-500">Thanh toán</p>
                <p className="text-xs font-bold">
                  {order.payment
                    ? PAYMENT_METHOD_LABEL[order.payment.paymentMethod]
                    : "Chưa rõ"}
                </p>
                <p className="mt-0.5 text-[10.5px] font-semibold text-slate-700">
                  {order.payment
                    ? PAYMENT_STATUS_META[order.payment.paymentStatus].label
                    : "—"}
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 p-2.5 text-[11.5px]">
              <p className="text-[10px] font-semibold uppercase text-slate-500">Người nhận</p>
              <p className="font-bold">
                {order.customer.fullName}
                {order.customer.phone ? ` · ${order.customer.phone}` : ""}
              </p>
              <p className="mt-0.5 text-slate-700">
                {order.shippingAddress} ({order.province} · {order.distanceKm.toFixed(1)} km)
              </p>
            </div>

            {/* Picking Checklist */}
            <div>
              <p className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wide text-slate-600">
                Checklist nhặt kho ({totalQty} sản phẩm / {order.items.length} dòng)
              </p>
              <table className="w-full border-collapse border border-slate-300 text-[11px]">
                <thead>
                  <tr className="bg-slate-100 text-left">
                    <th className="w-8 border border-slate-300 px-2 py-1.5 text-center">✓</th>
                    <th className="border border-slate-300 px-2 py-1.5">Mã SKU</th>
                    <th className="border border-slate-300 px-2 py-1.5">Tên linh kiện</th>
                    <th className="w-10 border border-slate-300 px-2 py-1.5 text-center">SL</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((it) => (
                    <tr key={it.sku}>
                      <td className="border border-slate-300 px-2 py-1.5 text-center">
                        <span className="inline-block h-3.5 w-3.5 rounded-xs border border-slate-400" />
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 font-semibold whitespace-nowrap tabular-nums">
                        {it.sku}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5">{it.name}</td>
                      <td className="border border-slate-300 px-2 py-1.5 text-center font-bold tabular-nums">
                        {it.quantity}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-end justify-between border-t border-slate-300 pt-2.5 text-[11.5px]">
              <div className="text-[10.5px] text-slate-600">
                <p>Nhân viên nhặt kho: _____________________</p>
                <p className="mt-1.5">Ghi chú kiểm tra niêm phong &amp; tem bảo hành.</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase text-slate-500">Tổng giá trị đơn</p>
                <p className="text-sm font-extrabold text-[#0F172A] tabular-nums">
                  {formatVnd(order.totalAmount)}
                </p>
                {order.payment?.paymentMethod === "COD" &&
                  order.payment.paymentStatus !== "PAID" && (
                    <p className="text-[10.5px] font-bold text-[#E11D48] tabular-nums">
                      Thu hộ COD: {formatVnd(order.totalAmount)}
                    </p>
                  )}
              </div>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
