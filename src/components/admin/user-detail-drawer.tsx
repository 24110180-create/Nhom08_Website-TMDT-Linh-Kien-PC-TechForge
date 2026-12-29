"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ClipboardList,
  Cpu,
  KeyRound,
  Lock,
  Package,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  UserCog,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { CopyableCode } from "@/components/shared/copyable-code";
import {
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABEL,
  type OrderStatusKey,
  type PaymentMethodKey,
} from "@/lib/order-status";
import { formatVnd } from "@/lib/security";

export interface UserRowSummary {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: "CUSTOMER" | "STAFF" | "ADMIN";
  failedLoginAttempts: number;
  lockedUntil: string | null;
  isLocked: boolean;
  createdAt: string;
  ordersCount: number;
  buildsCount: number;
  totalSpend: number;
}

interface UserDetailDTO extends UserRowSummary {
  updatedAt: string;
  staffMetrics: {
    ordersHandled: number;
    stockUpdates: number;
    productsCreated: number;
  };
  recentOrders: Array<{
    id: string;
    orderCode: string;
    status: OrderStatusKey;
    totalAmount: number;
    province: string;
    paymentMethod: PaymentMethodKey | null;
    paymentStatus: string | null;
    createdAt: string;
  }>;
  recentBuilds: Array<{
    id: string;
    shareCode: string;
    name: string;
    segment: string;
    totalPrice: number;
    isCompatible: boolean;
    itemCount: number;
    createdAt: string;
  }>;
  auditLogs: Array<{
    id: string;
    action: string;
    role: string | null;
    actorName: string;
    status: string;
    details: string | null;
    createdAt: string;
  }>;
}

function formatLockLabel(lockedUntil: string | null): string {
  if (!lockedUntil) return "Đang bị khóa";
  const d = new Date(lockedUntil);
  if (d.getFullYear() >= 2090) return "Khóa vô thời hạn";
  return `Khóa đến ${d.toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })}`;
}

export function UserDetailDrawer({
  userId,
  currentAdminId,
  refreshKey,
  onClose,
  onOpenLock,
  onOpenUnlock,
  onOpenRole,
  onOpenResetPassword,
}: {
  userId: string | null;
  currentAdminId: string;
  refreshKey: number;
  onClose: () => void;
  onOpenLock: (user: UserRowSummary) => void;
  onOpenUnlock: (user: UserRowSummary) => void;
  onOpenRole: (user: UserRowSummary) => void;
  onOpenResetPassword: (user: UserRowSummary) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<UserDetailDTO | null>(null);

  const loadDetail = useCallback(async (id: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(id)}`, {
        credentials: "include",
        cache: "no-store",
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: { user: UserDetailDTO };
      };
      if (!res.ok || !json.success || !json.data) {
        toast.error(json.error ?? "Không thể tải chi tiết tài khoản.");
        return;
      }
      setDetail(json.data.user);
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      if (!userId) {
        setDetail(null);
        return;
      }
      void loadDetail(userId);
    }, 0);
    return () => clearTimeout(t);
  }, [userId, refreshKey, loadDetail]);

  const isSelf = detail?.id === currentAdminId;
  const isInternal = detail?.role === "STAFF" || detail?.role === "ADMIN";

  return (
    <AnimatePresence>
      {userId && (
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
                  <h3 className="text-base font-extrabold text-[#0F172A]">
                    {detail?.fullName ?? "Chi tiết tài khoản"}
                  </h3>
                  {detail && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                        detail.role === "ADMIN"
                          ? "bg-rose-100 text-[#E11D48]"
                          : detail.role === "STAFF"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {detail.role}
                    </span>
                  )}
                  {isSelf && (
                    <span className="rounded bg-[#0F172A] px-1.5 py-0.5 text-[9.5px] font-bold text-white">
                      Bạn
                    </span>
                  )}
                </div>
                {detail && (
                  <p className="truncate text-xs text-slate-500">
                    {detail.email} · {detail.phone || "Chưa có SĐT"} · Gia nhập{" "}
                    <span className="tabular-nums">
                      {new Date(detail.createdAt).toLocaleDateString("vi-VN")}
                    </span>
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

            {/* Body */}
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {loading || !detail ? (
                <div className="space-y-3">
                  <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
                  <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
                  <div className="h-40 animate-pulse rounded-xl bg-slate-100" />
                </div>
              ) : (
                <>
                  {/* Security status banner */}
                  {detail.isLocked ? (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900">
                      <span className="flex items-center gap-2 font-bold">
                        <ShieldAlert className="h-4 w-4 shrink-0 text-[#E11D48]" />
                        {formatLockLabel(detail.lockedUntil)} — Phiên JWT đã bị vô hiệu hóa
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs text-emerald-800">
                      <span className="flex items-center gap-2 font-semibold">
                        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                        Tài khoản đang hoạt động bình thường
                        {detail.failedLoginAttempts > 0
                          ? ` (${detail.failedLoginAttempts} lần nhập sai gần đây)`
                          : ""}
                      </span>
                    </div>
                  )}

                  {/* Quick KPIs */}
                  <div className="grid grid-cols-3 gap-2.5 text-xs">
                    <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-3">
                      <p className="text-[10.5px] font-semibold text-slate-500">Chi tiêu hợp lệ</p>
                      <p className="mt-0.5 text-sm font-extrabold text-[#E11D48] tabular-nums">
                        {formatVnd(detail.totalSpend)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-3">
                      <p className="text-[10.5px] font-semibold text-slate-500">Đơn hàng</p>
                      <p className="mt-0.5 text-base font-extrabold text-[#0F172A] tabular-nums">
                        {detail.ordersCount}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-3">
                      <p className="text-[10.5px] font-semibold text-slate-500">Cấu hình PC</p>
                      <p className="mt-0.5 text-base font-extrabold text-[#0F172A] tabular-nums">
                        {detail.buildsCount}
                      </p>
                    </div>
                  </div>

                  {/* Staff Performance if STAFF/ADMIN */}
                  {isInternal && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3.5 text-xs">
                      <p className="mb-2 font-bold text-amber-900">Hiệu suất vận hành nội bộ</p>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="rounded-lg bg-white px-3 py-2 ring-1 ring-amber-200/60">
                          <p className="flex items-center gap-1 text-[10px] text-slate-500">
                            <ClipboardList className="h-3 w-3 text-blue-600" /> Duyệt đơn
                          </p>
                          <p className="mt-0.5 text-sm font-extrabold text-[#0F172A] tabular-nums">
                            {detail.staffMetrics.ordersHandled}
                          </p>
                        </div>
                        <div className="rounded-lg bg-white px-3 py-2 ring-1 ring-amber-200/60">
                          <p className="flex items-center gap-1 text-[10px] text-slate-500">
                            <Package className="h-3 w-3 text-emerald-600" /> Cập nhật kho
                          </p>
                          <p className="mt-0.5 text-sm font-extrabold text-[#0F172A] tabular-nums">
                            {detail.staffMetrics.stockUpdates}
                          </p>
                        </div>
                        <div className="rounded-lg bg-white px-3 py-2 ring-1 ring-amber-200/60">
                          <p className="flex items-center gap-1 text-[10px] text-slate-500">
                            <Cpu className="h-3 w-3 text-[#E11D48]" /> Tạo SP mới
                          </p>
                          <p className="mt-0.5 text-sm font-extrabold text-[#0F172A] tabular-nums">
                            {detail.staffMetrics.productsCreated}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Recent Orders */}
                  <div className="overflow-hidden rounded-xl border border-slate-200/80">
                    <div className="border-b border-slate-100 bg-slate-50 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                      5 đơn hàng gần nhất
                    </div>
                    {detail.recentOrders.length === 0 ? (
                      <p className="px-4 py-4 text-center text-xs text-slate-400">
                        Chưa phát sinh đơn hàng nào.
                      </p>
                    ) : (
                      <ul className="divide-y divide-slate-100 text-xs">
                        {detail.recentOrders.map((o) => {
                          const meta = ORDER_STATUS_META[o.status];
                          return (
                            <li
                              key={o.id}
                              className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
                            >
                              <div className="space-y-0.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <CopyableCode code={o.orderCode} variant="order" />
                                  <span
                                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.badge}`}
                                  >
                                    {meta.label}
                                  </span>
                                </div>
                                <p className="text-[10.5px] text-slate-500 tabular-nums">
                                  {new Date(o.createdAt).toLocaleDateString("vi-VN")} · {o.province}
                                  {o.paymentMethod
                                    ? ` · ${PAYMENT_METHOD_LABEL[o.paymentMethod]}`
                                    : ""}
                                </p>
                              </div>
                              <div className="flex items-center gap-2.5">
                                <span className="font-bold text-[#0F172A] tabular-nums">
                                  {formatVnd(o.totalAmount)}
                                </span>
                                <Link
                                  href={`/admin/operations?tab=orders&q=${encodeURIComponent(o.orderCode)}`}
                                  className="rounded-md border border-slate-200 px-2 py-1 text-[10.5px] font-semibold text-slate-700 hover:border-[#E11D48] hover:text-[#E11D48]"
                                >
                                  Mở đơn
                                </Link>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>

                  {/* Recent PC Builds */}
                  {detail.recentBuilds.length > 0 && (
                    <div className="overflow-hidden rounded-xl border border-slate-200/80">
                      <div className="border-b border-slate-100 bg-slate-50 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        Cấu hình PC đã lưu
                      </div>
                      <ul className="divide-y divide-slate-100 text-xs">
                        {detail.recentBuilds.map((b) => (
                          <li
                            key={b.id}
                            className="flex items-center justify-between gap-2 px-4 py-2.5"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-[#0F172A]">{b.name}</p>
                              <p className="text-[10.5px] text-slate-500 tabular-nums">
                                {b.segment} · {b.itemCount} linh kiện · {b.shareCode}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-bold text-[#E11D48] tabular-nums">
                                {formatVnd(b.totalPrice)}
                              </span>
                              <Link
                                href={`/build-pc?share=${b.shareCode}`}
                                target="_blank"
                                className="rounded-md border border-slate-200 px-2 py-1 text-[10.5px] font-semibold hover:border-slate-400"
                              >
                                Xem
                              </Link>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Audit Logs */}
                  <div className="overflow-hidden rounded-xl border border-slate-200/80">
                    <div className="border-b border-slate-100 bg-slate-50 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                      Nhật ký hoạt động &amp; tác động bảo mật (20 dòng gần nhất)
                    </div>
                    {detail.auditLogs.length === 0 ? (
                      <p className="px-4 py-4 text-center text-xs text-slate-400">
                        Chưa có bản ghi kiểm toán nào.
                      </p>
                    ) : (
                      <ul className="max-h-60 divide-y divide-slate-100 overflow-y-auto text-[11px]">
                        {detail.auditLogs.map((l) => (
                          <li key={l.id} className="px-4 py-2">
                            <div className="flex flex-wrap items-center justify-between gap-1">
                              <span className="font-bold text-[#0F172A]">{l.action}</span>
                              <span className="text-[10px] text-slate-400 tabular-nums">
                                {new Date(l.createdAt).toLocaleString("vi-VN")}
                              </span>
                            </div>
                            <p className="mt-0.5 text-slate-600">
                              {l.details ?? "—"} <span className="text-slate-400">({l.actorName})</span>
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Sticky Action Footer */}
            {detail && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-[#F8FAFC] px-5 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isSelf}
                    onClick={() => onOpenRole(detail)}
                    title={isSelf ? "Không thể tự đổi quyền chính mình" : undefined}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-[#0F172A] hover:border-blue-400 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <UserCog className="h-3.5 w-3.5" />
                    Đổi Role
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenResetPassword(detail)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-[#0F172A] hover:border-amber-400 hover:text-amber-700"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Đặt lại MK
                  </button>
                </div>

                {detail.isLocked ? (
                  <button
                    type="button"
                    onClick={() => onOpenUnlock(detail)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <Unlock className="h-3.5 w-3.5" />
                    Mở khóa tài khoản
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isSelf}
                    onClick={() => onOpenLock(detail)}
                    title={isSelf ? "Không thể tự khóa chính mình" : undefined}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D48] px-4 text-xs font-bold text-white hover:bg-[#BE123C] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    Khóa tài khoản
                  </button>
                )}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
