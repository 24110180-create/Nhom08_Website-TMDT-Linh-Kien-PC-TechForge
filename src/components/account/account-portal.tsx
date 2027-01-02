"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Cpu,
  FileDown,
  Package,
  ShieldCheck,
  Star,
  Ticket,
  User,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { CopyableCode } from "@/components/shared/copyable-code";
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

interface OrderDTO {
  id: string;
  orderCode: string;
  status: string;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  province: string;
  distanceKm: number;
  createdAt: string;
  paymentMethod: string | null;
  paymentStatus: string | null;
  installmentMonths: number | null;
  monthlyPayment: number | null;
  items: Array<{
    id: string;
    quantity: number;
    unitPrice: number;
    productName: string;
    productSlug: string;
    productSku: string;
  }>;
}

interface BuildDTO {
  id: string;
  shareCode: string;
  name: string;
  segment: string;
  totalPrice: number;
  totalTdp: number;
  isCompatible: boolean;
  createdAt: string;
  itemCount: number;
}

interface VoucherDTO {
  id: string;
  code: string;
  discountType: string;
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number | null;
  endAt: string;
  remaining: number;
}

export function AccountPortal({
  user,
  orders,
  builds,
  vouchers,
}: {
  user: { id: string; fullName: string; email: string; phone: string | null; role: string };
  orders: OrderDTO[];
  builds: BuildDTO[];
  vouchers: VoucherDTO[];
}) {
  const [tab, setTab] = useState<"profile" | "orders" | "builds" | "vouchers">("orders");
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  async function downloadInvoice(orderId: string) {
    setDownloadingId(orderId);
    try {
      const res = await fetch("/api/documents/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ docType: "ORDER_INVOICE", orderId }),
      });
      if (!res.ok) {
        toast.error("Không thể tải hóa đơn PDF.");
        return;
      }
      const docCode = res.headers.get("X-Document-Code") || "hoa-don";
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${docCode}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Đã tải ${docCode}.pdf`);
    } finally {
      setDownloadingId(null);
    }
  }

  const navItems = [
    { id: "profile" as const, label: "Hồ sơ cá nhân", icon: User },
    { id: "orders" as const, label: `Đơn hàng của tôi (${orders.length})`, icon: Package },
    { id: "builds" as const, label: `Cấu hình PC (${builds.length})`, icon: Cpu },
    { id: "vouchers" as const, label: `Kho Voucher (${vouchers.length})`, icon: Ticket },
  ];

  const statusBadge = (status: string) => {
    const meta = ORDER_STATUS_META[status as OrderStatusKey];
    return meta ? meta.badge : "border-slate-200 bg-slate-50 text-slate-700";
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Sidebar */}
      <aside className="lg:col-span-3">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
          <div className="border-b border-slate-100 pb-4">
            <p className="text-sm font-extrabold text-[#0F172A]">{user.fullName}</p>
            <p className="truncate text-xs text-[#475569]">{user.email}</p>
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
              <ShieldCheck className="h-3 w-3" />
              {user.role}
            </span>
          </div>
          <nav className="mt-3 space-y-1">
            {navItems.map((n) => {
              const Icon = n.icon;
              const active = tab === n.id;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setTab(n.id)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-bold transition-all ${
                    active
                      ? "bg-[#E11D48] text-white"
                      : "text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {n.label}
                </button>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Right Content */}
      <div className="space-y-4 lg:col-span-9">
        {tab === "profile" && (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
            <h2 className="text-lg font-extrabold text-[#0F172A]">Hồ sơ cá nhân</h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-4">
                <dt className="text-xs text-[#475569]">Họ và tên</dt>
                <dd className="mt-1 text-sm font-bold text-[#0F172A]">{user.fullName}</dd>
              </div>
              <div className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-4">
                <dt className="text-xs text-[#475569]">Email đăng nhập</dt>
                <dd className="mt-1 font-mono text-sm font-bold text-[#0F172A]">{user.email}</dd>
              </div>
              <div className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-4">
                <dt className="text-xs text-[#475569]">Số điện thoại</dt>
                <dd className="mt-1 font-mono text-sm font-bold text-[#0F172A]">
                  {user.phone || "Chưa cập nhật"}
                </dd>
              </div>
              <div className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-4">
                <dt className="text-xs text-[#475569]">Vai trò hệ thống</dt>
                <dd className="mt-1 font-mono text-sm font-bold text-[#E11D48]">{user.role}</dd>
              </div>
            </dl>
          </div>
        )}

        {tab === "orders" && (
          <div className="space-y-3">
            <h2 className="text-lg font-extrabold text-[#0F172A]">Đơn hàng của tôi</h2>
            {orders.length === 0 ? (
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center text-xs text-[#475569]">
                Bạn chưa có đơn hàng nào.
              </div>
            ) : (
              orders.map((o) => (
                <article
                  key={o.id}
                  className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <CopyableCode code={o.orderCode} variant="order" size="sm" />
                      <span className="text-xs text-[#475569] tabular-nums">
                        {new Date(o.createdAt).toLocaleDateString("vi-VN")} · {o.province} ({o.distanceKm} km)
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusBadge(o.status)}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${ORDER_STATUS_META[o.status as OrderStatusKey]?.dot ?? "bg-slate-400"}`} />
                        {ORDER_STATUS_META[o.status as OrderStatusKey]?.label ?? o.status}
                      </span>
                      {o.paymentMethod && o.paymentStatus && (
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${PAYMENT_STATUS_META[o.paymentStatus as PaymentStatusKey]?.badge ?? "bg-slate-100 text-slate-600"}`}>
                          {PAYMENT_METHOD_LABEL[o.paymentMethod as PaymentMethodKey] ?? o.paymentMethod} ·{" "}
                          {PAYMENT_STATUS_META[o.paymentStatus as PaymentStatusKey]?.label ?? o.paymentStatus}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Mini Vietnamese Timeline */}
                  {o.status !== "CANCELLED" && (
                    <div className="mt-3 grid grid-cols-4 gap-1.5 rounded-lg bg-[#F8FAFC] p-2 text-center text-[10px]">
                      {ORDER_STEPS.map((st, idx) => {
                        const stepIdx = ORDER_STATUS_META[o.status as OrderStatusKey]?.stepIndex ?? 0;
                        const active = stepIdx >= idx;
                        return (
                          <div
                            key={st.key}
                            className={`rounded px-1.5 py-1 font-semibold ${
                              active ? "bg-emerald-50 text-emerald-700" : "text-slate-400"
                            }`}
                          >
                            {st.label}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <ul className="mt-3 space-y-2 text-xs">
                    {o.items.map((it) => (
                      <li key={it.id} className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0 space-y-0.5">
                          <Link
                            href={`/products/${it.productSlug}`}
                            className="font-semibold text-[#0F172A] hover:text-[#E11D48]"
                          >
                            {it.productName} <span className="text-[#475569] tabular-nums">×{it.quantity}</span>
                          </Link>
                          <div>
                            <CopyableCode code={it.productSku} variant="sku" />
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#0F172A] tabular-nums">
                            {formatVnd(it.unitPrice * it.quantity)}
                          </span>
                          {o.status === "COMPLETED" && (
                            <Link
                              href={`/products/${it.productSlug}#reviews`}
                              className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 hover:bg-amber-100"
                            >
                              <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                              Đánh giá
                            </Link>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>

                  {o.installmentMonths && o.monthlyPayment && (
                    <p className="mt-2 rounded bg-amber-50 px-3 py-1.5 text-[11px] text-amber-900">
                      Trả góp {o.installmentMonths} tháng:{" "}
                      <strong className="font-mono">{formatVnd(o.monthlyPayment)}/tháng</strong>
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                    <div className="text-xs">
                      <span className="text-[#475569]">Tổng cộng: </span>
                      <span className="font-mono text-base font-extrabold text-[#E11D48]">
                        {formatVnd(o.totalAmount)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/track-order?code=${encodeURIComponent(o.orderCode)}`}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-[#0F172A] hover:border-rose-300 hover:text-[#E11D48]"
                      >
                        Theo dõi đơn
                      </Link>
                      <button
                        type="button"
                        disabled={downloadingId === o.id}
                        onClick={() => void downloadInvoice(o.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-[#E11D48]"
                      >
                        <FileDown className="h-3.5 w-3.5" />
                        {downloadingId === o.id ? "Đang xuất..." : "Hóa đơn PDF (QR)"}
                      </button>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        )}

        {tab === "builds" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#0F172A]">Cấu hình PC đã lưu</h2>
              <Link
                href="/build-pc"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#E11D48] px-3 py-1.5 text-xs font-bold text-white"
              >
                <Wrench className="h-3.5 w-3.5" />
                Tạo cấu hình mới
              </Link>
            </div>
            {builds.length === 0 ? (
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center text-xs text-[#475569]">
                Bạn chưa lưu cấu hình PC nào.
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {builds.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                        {b.segment}
                      </span>
                      <span
                        className={`text-[10px] font-bold ${
                          b.isCompatible ? "text-[#10B981]" : "text-[#E11D48]"
                        }`}
                      >
                        {b.isCompatible ? "Tương thích" : "Có xung đột"}
                      </span>
                    </div>
                    <h3 className="mt-2 text-sm font-extrabold text-[#0F172A]">{b.name}</h3>
                    <p className="mt-1 font-mono text-[11px] text-[#475569]">
                      Mã: {b.shareCode} · {b.itemCount} linh kiện · {b.totalTdp}W
                    </p>
                    <p className="mt-2 font-mono text-lg font-extrabold text-[#E11D48]">
                      {formatVnd(b.totalPrice)}
                    </p>
                    <Link
                      href={`/build-pc?share=${b.shareCode}`}
                      className="mt-3 block rounded-lg bg-[#F8FAFC] border border-slate-200 py-2 text-center text-xs font-bold text-[#0F172A] hover:border-rose-400 hover:text-[#E11D48]"
                    >
                      Mở lại trong Build PC Studio
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "vouchers" && (
          <div className="space-y-3">
            <h2 className="text-lg font-extrabold text-[#0F172A]">Kho Voucher đang mở</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {vouchers.map((v) => (
                <div
                  key={v.id}
                  className="flex flex-col justify-between rounded-2xl border border-dashed border-rose-300 bg-rose-50/40 p-4"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-base font-extrabold text-[#E11D48]">
                        {v.code}
                      </span>
                      <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-[#0F172A]">
                        Còn {v.remaining} lượt
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-bold text-[#0F172A]">
                      Giảm{" "}
                      {v.discountType === "PERCENT"
                        ? `${v.discountValue}%${v.maxDiscount ? ` (tối đa ${formatVnd(v.maxDiscount)})` : ""}`
                        : formatVnd(v.discountValue)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#475569]">
                      Đơn tối thiểu {formatVnd(v.minOrderAmount)} · HSD:{" "}
                      {new Date(v.endAt).toLocaleDateString("vi-VN")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(v.code);
                      toast.success(`Đã sao chép mã ${v.code}!`);
                    }}
                    className="mt-3 rounded-lg bg-[#E11D48] py-1.5 text-xs font-bold text-white hover:bg-[#BE123C]"
                  >
                    Sao chép mã
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
