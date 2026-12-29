"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  FileDown,
  MapPin,
  Printer,
  ShieldAlert,
  Truck,
  UserCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { CopyableCode } from "@/components/shared/copyable-code";
import { ProductImage } from "@/components/shared/product-image";
import { PackingSlipModal } from "@/components/admin/packing-slip-modal";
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

interface OrderDetailDTO {
  id: string;
  orderCode: string;
  status: OrderStatusKey;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  shippingAddress: string;
  province: string;
  distanceKm: number;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  createdAt: string;
  customer: { fullName: string; email: string; phone: string | null };
  voucher: { code: string; discountType: string; discountValue: number } | null;
  pcBuild: { id: string; name: string; shareCode: string; segment: string } | null;
  invoiceDoc: { docCode: string; createdAt: string } | null;
  payments: Array<{
    id: string;
    paymentMethod: PaymentMethodKey;
    paymentStatus: PaymentStatusKey;
    amount: number;
    transactionRef: string | null;
    installmentMonths: number | null;
    monthlyPayment: number | null;
    paidAt: string | null;
  }>;
  items: Array<{
    id: string;
    productId: string;
    sku: string;
    name: string;
    slug: string;
    brand: string;
    imageUrl: string;
    categoryCode: string;
    quantity: number;
    unitPrice: number;
    costPriceSnapshot?: number;
  }>;
  grossProfit?: number;
  staffAttribution?: Array<{
    id: string;
    action: string;
    role: string | null;
    actorName: string;
    actorEmail: string | null;
    details: string | null;
    status: string;
    createdAt: string;
  }>;
}

export function OrderDetailDrawer({
  orderId,
  userRole,
  onClose,
  onUpdated,
}: {
  orderId: string | null;
  userRole: "STAFF" | "ADMIN";
  onClose: () => void;
  onUpdated: () => void;
}) {
  const isAdmin = userRole === "ADMIN";
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<OrderDetailDTO | null>(null);
  const [mutating, setMutating] = useState(false);

  // Cancel confirmation dialog
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("Khách yêu cầu hủy / không liên hệ được");

  // Admin exception override
  const [overrideStatus, setOverrideStatus] = useState<OrderStatusKey>("PENDING");
  const [overrideReason, setOverrideReason] = useState("");
  const [showOverride, setShowOverride] = useState(false);

  // Packing slip modal
  const [slipOpen, setSlipOpen] = useState(false);

  const loadDetail = useCallback(async (id: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/operations/orders/${encodeURIComponent(id)}`, {
        credentials: "include",
        cache: "no-store",
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: { order: OrderDetailDTO };
      };
      if (!res.ok || !json.success || !json.data) {
        toast.error(json.error ?? "Không thể tải chi tiết đơn hàng.");
        return;
      }
      setOrder(json.data.order);
      setOverrideStatus(json.data.order.status);
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      if (!orderId) {
        setOrder(null);
        setShowOverride(false);
        return;
      }
      void loadDetail(orderId);
    }, 0);
    return () => clearTimeout(t);
  }, [orderId, loadDetail]);

  async function transitionStatus(
    nextStatus: OrderStatusKey,
    options?: { reason?: string; override?: boolean },
  ) {
    if (!order) return;
    setMutating(true);
    try {
      const res = await fetch("/api/admin/operations/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          id: order.id,
          status: nextStatus,
          ...(options?.reason ? { reason: options.reason } : {}),
          ...(options?.override ? { override: true } : {}),
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: { status: OrderStatusKey; stockRefunded?: boolean };
      };
      if (!res.ok || !json.success) {
        toast.error(json.error ?? "Không thể cập nhật trạng thái đơn.");
        return;
      }
      toast.success(
        json.data?.stockRefunded
          ? `Đã hủy đơn ${order.orderCode} và tự động hoàn kho.`
          : `Đã chuyển ${order.orderCode} → ${ORDER_STATUS_META[nextStatus].label}`,
      );
      setCancelOpen(false);
      setShowOverride(false);
      setOverrideReason("");
      await loadDetail(order.id);
      onUpdated();
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setMutating(false);
    }
  }

  async function handleDownloadInvoice() {
    if (!order) return;
    try {
      const res = await fetch("/api/documents/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ docType: "ORDER_INVOICE", orderId: order.id }),
      });
      if (!res.ok) {
        toast.error("Không thể tạo file Hóa đơn PDF.");
        return;
      }
      const blob = await res.blob();
      const docCode = res.headers.get("X-Document-Code") ?? order.invoiceDoc?.docCode ?? order.orderCode;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${docCode}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(`Đã tải Hóa đơn PDF ${docCode}.pdf`);
      await loadDetail(order.id);
    } catch {
      toast.error("Lỗi kết nối khi tải PDF.");
    }
  }

  const latestPayment = order?.payments[0] ?? null;
  const stepIndex = order ? ORDER_STATUS_META[order.status].stepIndex : -1;

  return (
    <>
      <AnimatePresence>
        {orderId && (
          <div className="no-print fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              className="relative z-10 flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-extrabold text-[#0F172A]">Chi tiết đơn hàng</h3>
                    {order && (
                      <>
                        <CopyableCode code={order.orderCode} variant="order" size="sm" />
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${ORDER_STATUS_META[order.status].badge}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${ORDER_STATUS_META[order.status].dot}`} />
                          {ORDER_STATUS_META[order.status].label}
                        </span>
                      </>
                    )}
                  </div>
                  {order && (
                    <p className="text-[11.5px] text-slate-500 tabular-nums">
                      Đặt lúc {new Date(order.createdAt).toLocaleString("vi-VN")}
                      {order.pcBuild ? ` · Build PC (${order.pcBuild.shareCode})` : ""}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Đóng"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Scroll Body */}
              <div className="flex-1 space-y-4 overflow-y-auto p-5">
                {loading || !order ? (
                  <div className="space-y-3">
                    <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
                    <div className="h-28 animate-pulse rounded-xl bg-slate-100" />
                    <div className="h-44 animate-pulse rounded-xl bg-slate-100" />
                  </div>
                ) : (
                  <>
                    {/* Stepper */}
                    {order.status === "CANCELLED" ? (
                      <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-[#E11D48]" />
                        Đơn hàng này đã bị hủy. Tồn kho đã được hệ thống hoàn lại theo giao dịch.
                      </div>
                    ) : (
                      <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-4">
                        <div className="grid grid-cols-4 gap-2">
                          {ORDER_STEPS.map((st, idx) => {
                            const done = stepIndex >= idx;
                            const current = stepIndex === idx;
                            return (
                              <div key={st.key} className="flex flex-col items-center text-center">
                                <div
                                  className={`flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-bold ${
                                    done
                                      ? "border-emerald-500 bg-emerald-500 text-white"
                                      : "border-slate-300 bg-white text-slate-400"
                                  } ${current ? "ring-4 ring-emerald-500/20" : ""}`}
                                >
                                  {done ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                                </div>
                                <span
                                  className={`mt-1.5 text-[10.5px] font-semibold ${
                                    done ? "text-[#0F172A]" : "text-slate-400"
                                  }`}
                                >
                                  {st.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Recipient & Payment */}
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-slate-200/80 p-3.5 text-xs">
                        <p className="mb-1.5 flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                          <MapPin className="h-3.5 w-3.5 text-[#E11D48]" />
                          Thông tin giao nhận
                        </p>
                        <p className="font-bold text-[#0F172A]">{order.customer.fullName}</p>
                        <p className="text-slate-600 tabular-nums">
                          {order.customer.phone || "Chưa có SĐT"} · {order.customer.email}
                        </p>
                        <p className="mt-1.5 text-slate-700">{order.shippingAddress}</p>
                        <p className="mt-0.5 text-[11px] font-semibold text-slate-500 tabular-nums">
                          {order.province} · {order.distanceKm.toFixed(1)} km · Ship{" "}
                          {formatVnd(order.shippingFee)}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200/80 p-3.5 text-xs">
                        <p className="mb-1.5 flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                          <Truck className="h-3.5 w-3.5 text-blue-600" />
                          Thanh toán &amp; Chứng từ
                        </p>
                        {latestPayment ? (
                          <>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-bold text-[#0F172A]">
                                {PAYMENT_METHOD_LABEL[latestPayment.paymentMethod]}
                              </span>
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${PAYMENT_STATUS_META[latestPayment.paymentStatus].badge}`}
                              >
                                {PAYMENT_STATUS_META[latestPayment.paymentStatus].label}
                              </span>
                            </div>
                            {latestPayment.transactionRef && (
                              <p className="mt-1 text-[11px] text-slate-600 tabular-nums">
                                Mã GD: <span className="font-semibold">{latestPayment.transactionRef}</span>
                              </p>
                            )}
                            {latestPayment.installmentMonths && (
                              <p className="mt-0.5 text-[11px] text-slate-600 tabular-nums">
                                Trả góp {latestPayment.installmentMonths} tháng ·{" "}
                                {formatVnd(latestPayment.monthlyPayment ?? 0)}/tháng
                              </p>
                            )}
                          </>
                        ) : (
                          <p className="text-slate-500">Chưa có giao dịch thanh toán.</p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {order.invoiceDoc ? (
                            <CopyableCode code={order.invoiceDoc.docCode} variant="doc" />
                          ) : (
                            <span className="text-[11px] text-slate-400">Chưa xuất PDF hóa đơn</span>
                          )}
                          {order.voucher && (
                            <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-[#E11D48]">
                              Voucher: {order.voucher.code}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Items */}
                    <div className="overflow-hidden rounded-xl border border-slate-200/80">
                      <div className="border-b border-slate-100 bg-slate-50 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        Linh kiện trong đơn ({order.items.length} dòng)
                      </div>
                      <ul className="divide-y divide-slate-100">
                        {order.items.map((it) => (
                          <li key={it.id} className="flex items-center gap-3 px-4 py-2.5 text-xs">
                            <ProductImage
                              src={it.imageUrl}
                              alt={it.name}
                              categoryCode={it.categoryCode}
                              className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <Link
                                href={`/products/${it.slug}`}
                                target="_blank"
                                className="line-clamp-1 font-semibold text-[#0F172A] hover:text-[#E11D48]"
                              >
                                {it.name}
                              </Link>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                                <CopyableCode code={it.sku} variant="sku" />
                                <span className="text-[10.5px] text-slate-500">
                                  SL: <b className="text-[#0F172A] tabular-nums">{it.quantity}</b>
                                </span>
                              </div>
                            </div>
                            <div className="text-right tabular-nums">
                              <p className="font-bold text-[#0F172A]">
                                {formatVnd(it.unitPrice * it.quantity)}
                              </p>
                              <p className="text-[10.5px] text-slate-500">
                                {formatVnd(it.unitPrice)}/sp
                              </p>
                            </div>
                          </li>
                        ))}
                      </ul>
                      <div className="space-y-1 border-t border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs tabular-nums">
                        <div className="flex justify-between text-slate-600">
                          <span>Tạm tính</span>
                          <span>{formatVnd(order.subtotal)}</span>
                        </div>
                        {order.discountAmount > 0 && (
                          <div className="flex justify-between text-emerald-700">
                            <span>Giảm giá Voucher</span>
                            <span>-{formatVnd(order.discountAmount)}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-slate-600">
                          <span>Phí vận chuyển</span>
                          <span>{formatVnd(order.shippingFee)}</span>
                        </div>
                        <div className="flex justify-between border-t border-slate-200 pt-1.5 text-sm font-extrabold text-[#0F172A]">
                          <span>Tổng thanh toán</span>
                          <span className="text-[#E11D48]">{formatVnd(order.totalAmount)}</span>
                        </div>
                        {isAdmin && order.grossProfit !== undefined && (
                          <div className="flex justify-between rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-800">
                            <span>Lãi gộp đơn hàng (Chỉ Admin)</span>
                            <span>{formatVnd(order.grossProfit)}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* ADMIN-ONLY Staff Attribution & Exception Override */}
                    {isAdmin && (
                      <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/40 p-4 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <p className="flex items-center gap-1.5 font-bold text-amber-900">
                            <UserCheck className="h-4 w-4" />
                            Dấu vết người xử lý (Staff Attribution · Chỉ Admin)
                          </p>
                          <button
                            type="button"
                            onClick={() => setShowOverride((v) => !v)}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100"
                          >
                            <ShieldAlert className="h-3.5 w-3.5" />
                            {showOverride ? "Đóng ngoại lệ" : "Điều chỉnh ngoại lệ"}
                          </button>
                        </div>

                        {showOverride && (
                          <div className="space-y-2 rounded-lg border border-amber-300 bg-white p-3">
                            <p className="text-[11px] text-amber-900">
                              Chỉ dùng khi nhân viên bấm nhầm. Nếu khôi phục từ <b>Đã hủy</b>, hệ
                              thống sẽ kiểm tra và trừ lại tồn kho trong transaction.
                            </p>
                            <div className="grid gap-2 sm:grid-cols-2">
                              <select
                                value={overrideStatus}
                                onChange={(e) => setOverrideStatus(e.target.value as OrderStatusKey)}
                                className="h-8 rounded-lg border border-slate-200 px-2 text-xs font-semibold"
                              >
                                {(Object.keys(ORDER_STATUS_META) as OrderStatusKey[]).map((st) => (
                                  <option key={st} value={st}>
                                    {ORDER_STATUS_META[st].label}
                                  </option>
                                ))}
                              </select>
                              <input
                                value={overrideReason}
                                onChange={(e) => setOverrideReason(e.target.value)}
                                placeholder="Lý do điều chỉnh ngoại lệ..."
                                className="h-8 rounded-lg border border-slate-200 px-2.5 text-xs"
                              />
                            </div>
                            <button
                              type="button"
                              disabled={mutating || !overrideReason.trim()}
                              onClick={() =>
                                void transitionStatus(overrideStatus, {
                                  override: true,
                                  reason: overrideReason.trim(),
                                })
                              }
                              className="h-8 rounded-lg bg-amber-600 px-3 text-[11.5px] font-bold text-white hover:bg-amber-700 disabled:opacity-50"
                            >
                              Áp dụng trạng thái ngoại lệ
                            </button>
                          </div>
                        )}

                        {order.staffAttribution && order.staffAttribution.length > 0 ? (
                          <ul className="space-y-1.5">
                            {order.staffAttribution.map((log) => (
                              <li
                                key={log.id}
                                className="rounded-lg border border-amber-200/70 bg-white px-3 py-2 text-[11px]"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-1">
                                  <span className="font-bold text-[#0F172A]">
                                    {log.actorName}{" "}
                                    {log.role && (
                                      <span className="rounded bg-slate-100 px-1 py-0.5 text-[9.5px] text-slate-600">
                                        {log.role}
                                      </span>
                                    )}
                                  </span>
                                  <span className="text-[10.5px] text-slate-500 tabular-nums">
                                    {new Date(log.createdAt).toLocaleString("vi-VN")}
                                  </span>
                                </div>
                                <p className="mt-0.5 text-slate-600">{log.details ?? log.action}</p>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-[11px] text-amber-800/80">
                            Chưa có bản ghi nhân viên xử lý cho đơn hàng này.
                          </p>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Sticky Footer Actions */}
              {order && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-[#F8FAFC] px-5 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleDownloadInvoice()}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
                    >
                      <FileDown className="h-3.5 w-3.5 text-[#E11D48]" />
                      Tải Hóa đơn PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => setSlipOpen(true)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
                    >
                      <Printer className="h-3.5 w-3.5 text-slate-700" />
                      In Phiếu đóng gói
                    </button>
                  </div>

                  {/* 1-Way State Machine Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    {(order.status === "PENDING" || order.status === "CONFIRMED") && (
                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => setCancelOpen(true)}
                        className="h-9 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-[#E11D48] hover:bg-rose-100 disabled:opacity-50"
                      >
                        Hủy đơn
                      </button>
                    )}
                    {order.status === "PENDING" && (
                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => void transitionStatus("CONFIRMED")}
                        className="h-9 rounded-lg bg-blue-600 px-4 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        Xác nhận đơn
                      </button>
                    )}
                    {order.status === "CONFIRMED" && (
                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => void transitionStatus("SHIPPING")}
                        className="h-9 rounded-lg bg-violet-600 px-4 text-xs font-bold text-white hover:bg-violet-700 disabled:opacity-50"
                      >
                        Bàn giao vận chuyển
                      </button>
                    )}
                    {order.status === "SHIPPING" && (
                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => void transitionStatus("COMPLETED")}
                        className="h-9 rounded-lg bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        Đánh dấu Hoàn thành
                      </button>
                    )}
                  </div>
                </div>
              )}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Radix Cancel Order Dialog */}
      <Dialog.Root open={cancelOpen} onOpenChange={setCancelOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="no-print fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-xs" />
          <Dialog.Content className="no-print fixed top-1/2 left-1/2 z-[80] w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-5 shadow-2xl outline-none">
            <Dialog.Title className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
              <AlertTriangle className="h-5 w-5 text-[#E11D48]" />
              Xác nhận hủy đơn {order?.orderCode}
            </Dialog.Title>
            <Dialog.Description className="mt-1.5 text-xs text-slate-600">
              Hệ thống sẽ tự động <b>hoàn lại tồn kho</b> cho toàn bộ linh kiện trong đơn, chuyển
              thanh toán chờ sang thất bại và ghi lại vào Audit Log.
            </Dialog.Description>
            <div className="mt-3">
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                Lý do hủy đơn (bắt buộc)
              </label>
              <textarea
                rows={3}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full rounded-lg border border-slate-200 p-2.5 text-xs outline-none focus:border-[#E11D48]"
              />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <Dialog.Close className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                Đóng
              </Dialog.Close>
              <button
                type="button"
                disabled={mutating || !cancelReason.trim()}
                onClick={() =>
                  void transitionStatus("CANCELLED", { reason: cancelReason.trim() })
                }
                className="h-9 rounded-lg bg-[#E11D48] px-4 text-xs font-bold text-white hover:bg-[#BE123C] disabled:opacity-50"
              >
                {mutating ? "Đang hủy..." : "Xác nhận hủy & hoàn kho"}
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Printable Packing Slip Modal */}
      {order && (
        <PackingSlipModal
          open={slipOpen}
          onOpenChange={setSlipOpen}
          order={{
            orderCode: order.orderCode,
            createdAt: order.createdAt,
            province: order.province,
            shippingAddress: order.shippingAddress,
            distanceKm: order.distanceKm,
            subtotal: order.subtotal,
            discountAmount: order.discountAmount,
            shippingFee: order.shippingFee,
            totalAmount: order.totalAmount,
            customer: order.customer,
            payment: latestPayment
              ? {
                  paymentMethod: latestPayment.paymentMethod,
                  paymentStatus: latestPayment.paymentStatus,
                }
              : null,
            items: order.items,
          }}
        />
      )}
    </>
  );
}
