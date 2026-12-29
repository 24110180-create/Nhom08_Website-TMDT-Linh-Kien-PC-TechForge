"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { flexRender } from "@tanstack/react-table";
import {
  getCoreRowModel,
  useLegacyTable as useReactTable,
  type LegacyColumnDef as ColumnDef,
} from "@tanstack/react-table/legacy";
import { motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  KeyRound,
  Lock,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  UserCog,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { UserDetailDrawer, type UserRowSummary } from "@/components/admin/user-detail-drawer";
import { formatVnd } from "@/lib/security";

interface UsersKpi {
  total: number;
  customers: number;
  staff: number;
  admins: number;
  locked: number;
}

type FilterPill = "ALL" | "CUSTOMER" | "STAFF" | "ADMIN" | "LOCKED";

export function UserManagementPanel({
  currentAdminId,
  onMutated,
}: {
  currentAdminId: string;
  onMutated?: () => void;
}) {
  const [filterPill, setFilterPill] = useState<FilterPill>("ALL");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"newest" | "spend_desc" | "orders_desc">("newest");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [kpi, setKpi] = useState<UsersKpi>({ total: 0, customers: 0, staff: 0, admins: 0, locked: 0 });
  const [rows, setRows] = useState<UserRowSummary[]>([]);

  // Detail Drawer
  const [detailUserId, setDetailUserId] = useState<string | null>(null);
  const [detailRefreshKey, setDetailRefreshKey] = useState(0);

  // Dialogs
  const [lockTarget, setLockTarget] = useState<UserRowSummary | null>(null);
  const [lockDuration, setLockDuration] = useState<"1h" | "24h" | "permanent">("24h");
  const [lockReason, setLockReason] = useState("");

  const [unlockTarget, setUnlockTarget] = useState<UserRowSummary | null>(null);
  const [unlockReason, setUnlockReason] = useState("");

  const [roleTarget, setRoleTarget] = useState<UserRowSummary | null>(null);
  const [nextRole, setNextRole] = useState<"CUSTOMER" | "STAFF" | "ADMIN">("STAFF");
  const [roleReason, setRoleReason] = useState("");

  const [resetTarget, setResetTarget] = useState<UserRowSummary | null>(null);
  const [resetCustomPass, setResetCustomPass] = useState("");
  const [issuedTempPass, setIssuedTempPass] = useState<{ email: string; pass: string } | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newRole, setNewRole] = useState<"CUSTOMER" | "STAFF" | "ADMIN">("STAFF");
  const [newPassword, setNewPassword] = useState("");
  const [createdCreds, setCreatedCreds] = useState<{ email: string; pass: string; role: string } | null>(null);

  const [busy, setBusy] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams({
        page: String(page),
        pageSize: "10",
        sort,
      });
      if (filterPill === "LOCKED") {
        sp.set("status", "LOCKED");
      } else if (filterPill !== "ALL") {
        sp.set("role", filterPill);
      }
      if (q.trim()) sp.set("q", q.trim());

      const res = await fetch(`/api/admin/users?${sp.toString()}`, {
        credentials: "include",
        cache: "no-store",
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: {
          kpi: UsersKpi;
          page: number;
          total: number;
          totalPages: number;
          users: UserRowSummary[];
        };
      };
      if (!res.ok || !json.success || !json.data) {
        toast.error(json.error ?? "Không thể tải danh sách tài khoản.");
        return;
      }
      setKpi(json.data.kpi);
      setTotal(json.data.total);
      setTotalPages(json.data.totalPages);
      setRows(json.data.users);
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  }, [page, sort, filterPill, q]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadUsers();
    }, 0);
    return () => clearTimeout(t);
  }, [loadUsers]);

  function refreshAll() {
    void loadUsers();
    setDetailRefreshKey((k) => k + 1);
    onMutated?.();
  }

  async function submitLock(e: React.FormEvent) {
    e.preventDefault();
    if (!lockTarget || !lockReason.trim()) {
      toast.error("Vui lòng nhập lý do khóa tài khoản.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          id: lockTarget.id,
          action: "LOCK",
          duration: lockDuration,
          reason: lockReason.trim(),
        }),
      });
      const json = (await res.json()) as { success: boolean; error?: string };
      if (!res.ok || !json.success) {
        toast.error(json.error ?? "Không thể khóa tài khoản.");
        return;
      }
      toast.warning(`Đã khóa ${lockTarget.email} và thu hồi phiên đăng nhập.`);
      setLockTarget(null);
      setLockReason("");
      refreshAll();
    } finally {
      setBusy(false);
    }
  }

  async function submitUnlock(e: React.FormEvent) {
    e.preventDefault();
    if (!unlockTarget) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          id: unlockTarget.id,
          action: "UNLOCK",
          reason: unlockReason.trim() || undefined,
        }),
      });
      const json = (await res.json()) as { success: boolean; error?: string };
      if (!res.ok || !json.success) {
        toast.error(json.error ?? "Không thể mở khóa.");
        return;
      }
      toast.success(`Đã mở khóa tài khoản ${unlockTarget.email}.`);
      setUnlockTarget(null);
      setUnlockReason("");
      refreshAll();
    } finally {
      setBusy(false);
    }
  }

  async function submitRole(e: React.FormEvent) {
    e.preventDefault();
    if (!roleTarget) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          id: roleTarget.id,
          action: "ROLE",
          role: nextRole,
          reason: roleReason.trim() || undefined,
        }),
      });
      const json = (await res.json()) as { success: boolean; error?: string };
      if (!res.ok || !json.success) {
        toast.error(json.error ?? "Không thể đổi vai trò.");
        return;
      }
      toast.success(`Đã cập nhật quyền ${roleTarget.email}: ${roleTarget.role} → ${nextRole}.`);
      setRoleTarget(null);
      setRoleReason("");
      refreshAll();
    } finally {
      setBusy(false);
    }
  }

  async function submitResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          id: resetTarget.id,
          action: "RESET_PASSWORD",
          ...(resetCustomPass.trim() ? { newPassword: resetCustomPass.trim() } : {}),
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: { email: string; tempPassword: string };
      };
      if (!res.ok || !json.success || !json.data) {
        toast.error(json.error ?? "Không thể đặt lại mật khẩu.");
        return;
      }
      setIssuedTempPass({ email: json.data.email, pass: json.data.tempPassword });
      setResetCustomPass("");
      toast.success(`Đã đặt lại mật khẩu cho ${json.data.email}.`);
      refreshAll();
    } finally {
      setBusy(false);
    }
  }

  async function submitCreateUser(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim() || newPassword.length < 6) {
      toast.error("Nhập đầy đủ Họ tên, Email và Mật khẩu (≥6 ký tự).");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          fullName: newName.trim(),
          email: newEmail.trim(),
          phone: newPhone.trim() || null,
          role: newRole,
          password: newPassword,
        }),
      });
      const json = (await res.json()) as { success: boolean; error?: string };
      if (!res.ok || !json.success) {
        toast.error(json.error ?? "Không thể tạo tài khoản.");
        return;
      }
      setCreatedCreds({ email: newEmail.trim().toLowerCase(), pass: newPassword, role: newRole });
      toast.success(`Đã tạo tài khoản ${newRole}: ${newEmail.trim().toLowerCase()}`);
      setNewName("");
      setNewEmail("");
      setNewPhone("");
      setNewPassword("");
      refreshAll();
    } finally {
      setBusy(false);
    }
  }

  const columns = useMemo<ColumnDef<UserRowSummary>[]>(
    () => [
      {
        id: "identity",
        header: "Tài khoản / Liên hệ",
        cell: ({ row }) => {
          const u = row.original;
          const isSelf = u.id === currentAdminId;
          return (
            <div className="min-w-[200px]">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDetailUserId(u.id)}
                  className="text-left font-bold text-[#0F172A] hover:text-[#E11D48]"
                >
                  {u.fullName}
                </button>
                {isSelf && (
                  <span className="rounded bg-[#E11D48] px-1.5 py-0.5 text-[9.5px] font-bold text-white">
                    Bạn
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500">{u.email}</p>
              {u.phone && <p className="text-[10.5px] text-slate-400 tabular-nums">{u.phone}</p>}
            </div>
          );
        },
      },
      {
        id: "role",
        header: "Vai trò",
        cell: ({ row }) => {
          const u = row.original;
          const isSelf = u.id === currentAdminId;
          return (
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                  u.role === "ADMIN"
                    ? "bg-rose-100 text-[#E11D48]"
                    : u.role === "STAFF"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-slate-100 text-slate-700"
                }`}
              >
                {u.role}
              </span>
              {!isSelf && (
                <button
                  type="button"
                  title="Đổi vai trò (có xác nhận)"
                  onClick={() => {
                    setRoleTarget(u);
                    setNextRole(u.role);
                    setRoleReason("");
                  }}
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-blue-700"
                >
                  <UserCog className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          );
        },
      },
      {
        id: "activity",
        header: "Đơn / Build / Chi tiêu",
        cell: ({ row }) => {
          const u = row.original;
          return (
            <div className="whitespace-nowrap text-[11.5px] tabular-nums">
              <p className="font-semibold text-[#0F172A]">
                {u.ordersCount} đơn · {u.buildsCount} build
              </p>
              <p className="text-[11px] font-bold text-[#E11D48]">{formatVnd(u.totalSpend)}</p>
            </div>
          );
        },
      },
      {
        id: "security",
        header: "Trạng thái bảo mật",
        cell: ({ row }) => {
          const u = row.original;
          if (u.isLocked) {
            const d = u.lockedUntil ? new Date(u.lockedUntil) : null;
            const label =
              d && d.getFullYear() >= 2090
                ? "Khóa vô thời hạn"
                : d
                  ? `Khóa đến ${d.toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })}`
                  : "Đang khóa";
            return (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[10.5px] font-bold text-[#E11D48] ring-1 ring-rose-200 whitespace-nowrap">
                <ShieldAlert className="h-3 w-3" />
                {label}
              </span>
            );
          }
          if (u.failedLoginAttempts > 0) {
            return (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10.5px] font-bold text-amber-800 ring-1 ring-amber-200 whitespace-nowrap tabular-nums">
                Hoạt động · Sai {u.failedLoginAttempts} lần
              </span>
            );
          }
          return (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-700 ring-1 ring-emerald-200 whitespace-nowrap">
              <ShieldCheck className="h-3 w-3" />
              Hoạt động
            </span>
          );
        },
      },
      {
        id: "actions",
        header: () => <span className="block text-right">Hành động</span>,
        cell: ({ row }) => {
          const u = row.original;
          const isSelf = u.id === currentAdminId;
          return (
            <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
              <button
                type="button"
                onClick={() => setDetailUserId(u.id)}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-bold text-[#0F172A] hover:border-slate-400 hover:bg-slate-50"
              >
                <Eye className="h-3.5 w-3.5" />
                Chi tiết
              </button>
              <button
                type="button"
                title="Đặt lại mật khẩu tạm"
                onClick={() => {
                  setResetTarget(u);
                  setResetCustomPass("");
                  setIssuedTempPass(null);
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700"
              >
                <KeyRound className="h-3.5 w-3.5" />
              </button>
              {u.isLocked ? (
                <button
                  type="button"
                  onClick={() => {
                    setUnlockTarget(u);
                    setUnlockReason("");
                  }}
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                >
                  <Unlock className="h-3.5 w-3.5" />
                  Mở khóa
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSelf}
                  title={isSelf ? "Không thể tự khóa tài khoản đang đăng nhập" : "Khóa tài khoản"}
                  onClick={() => {
                    setLockTarget(u);
                    setLockDuration("24h");
                    setLockReason("");
                  }}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-[11px] font-bold text-[#E11D48] hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Lock className="h-3.5 w-3.5" />
                  Khóa
                </button>
              )}
            </div>
          );
        },
      },
    ],
    [currentAdminId],
  );

  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: totalPages,
  });

  const filterTabs: Array<{ key: FilterPill; label: string; count: number }> = [
    { key: "ALL", label: "Tất cả", count: kpi.total },
    { key: "CUSTOMER", label: "Khách hàng", count: kpi.customers },
    { key: "STAFF", label: "Nhân viên", count: kpi.staff },
    { key: "ADMIN", label: "Admin", count: kpi.admins },
    { key: "LOCKED", label: "Đang khóa", count: kpi.locked },
  ];

  return (
    <div className="space-y-4">
      {/* 4 Clickable KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => {
            setFilterPill("ALL");
            setPage(1);
          }}
          className="rounded-2xl bg-white p-4 text-left ring-1 ring-slate-200/80 transition-all hover:shadow-md"
        >
          <p className="text-[11px] font-semibold text-slate-500">Tổng tài khoản</p>
          <p className="mt-1 text-2xl font-extrabold text-[#0F172A] tabular-nums">{kpi.total}</p>
          <p className="mt-0.5 text-[11px] text-slate-400 tabular-nums">{kpi.admins} Quản trị viên</p>
        </button>

        <button
          type="button"
          onClick={() => {
            setFilterPill("STAFF");
            setPage(1);
          }}
          className="rounded-2xl bg-white p-4 text-left ring-1 ring-amber-200/80 transition-all hover:shadow-md"
        >
          <p className="text-[11px] font-semibold text-amber-800">Nhân viên vận hành (STAFF)</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-700 tabular-nums">{kpi.staff}</p>
          <p className="mt-0.5 text-[11px] text-amber-600">Quyền xử lý đơn &amp; kho</p>
        </button>

        <button
          type="button"
          onClick={() => {
            setFilterPill("CUSTOMER");
            setPage(1);
          }}
          className="rounded-2xl bg-white p-4 text-left ring-1 ring-blue-200/80 transition-all hover:shadow-md"
        >
          <p className="text-[11px] font-semibold text-blue-700">Khách hàng (CUSTOMER)</p>
          <p className="mt-1 text-2xl font-extrabold text-blue-700 tabular-nums">{kpi.customers}</p>
          <p className="mt-0.5 text-[11px] text-blue-600">Mua sắm &amp; Build PC</p>
        </button>

        <button
          type="button"
          onClick={() => {
            setFilterPill("LOCKED");
            setPage(1);
          }}
          className="rounded-2xl bg-white p-4 text-left ring-1 ring-rose-200/80 transition-all hover:shadow-md"
        >
          <p className="text-[11px] font-semibold text-[#E11D48]">Đang bị khóa</p>
          <p className="mt-1 text-2xl font-extrabold text-[#E11D48] tabular-nums">{kpi.locked}</p>
          <p className="mt-0.5 text-[11px] text-rose-600">JWT bị thu hồi tức thì</p>
        </button>
      </div>

      {/* Role/Status Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1 overflow-x-auto rounded-xl bg-white p-1 ring-1 ring-slate-200/80 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {filterTabs.map((t) => {
            const active = filterPill === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setFilterPill(t.key);
                  setPage(1);
                }}
                className={`relative flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active ? "text-white" : "text-slate-600 hover:bg-slate-100 hover:text-[#0F172A]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="userFilterPill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-[#E11D48]"
                  />
                )}
                <span className="relative z-10 whitespace-nowrap">{t.label}</span>
                <span
                  className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                    active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            setCreatedCreds(null);
            setCreateOpen(true);
          }}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#E11D48] px-4 text-xs font-bold text-white shadow-xs transition-all hover:bg-[#BE123C] active:scale-95"
        >
          <Plus className="h-4 w-4" />
          Tạo tài khoản
        </button>
      </div>

      {/* Search & Sort Bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-white p-3.5 ring-1 ring-slate-200/80">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm theo Họ tên, Email hoặc Số điện thoại..."
            className="h-9 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] pr-3 pl-8 text-xs outline-none focus:border-[#E11D48] focus:bg-white"
          />
        </div>
        <select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value as "newest" | "spend_desc" | "orders_desc");
            setPage(1);
          }}
          className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium"
        >
          <option value="newest">Mới nhất</option>
          <option value="spend_desc">Chi tiêu cao nhất</option>
          <option value="orders_desc">Nhiều đơn hàng nhất</option>
        </select>
      </div>

      {/* @tanstack/react-table */}
      <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/80">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-slate-500">
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((header) => (
                    <th key={header.id} className="px-4 py-3">
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-12 text-center text-slate-400">
                    Đang tải danh sách tài khoản...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-12 text-center text-slate-500">
                    Không tìm thấy tài khoản nào khớp bộ lọc.
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="transition-colors hover:bg-slate-50/70">
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3 align-middle">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-[#F8FAFC] px-4 py-2.5 text-xs text-slate-600">
          <span className="tabular-nums">
            Hiển thị <b>{rows.length}</b> / <b>{total}</b> tài khoản · Trang <b>{page}</b>/{totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 font-semibold disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Trước
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 font-semibold disabled:opacity-40"
            >
              Sau <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* User Detail Slide-Over Drawer */}
      <UserDetailDrawer
        userId={detailUserId}
        currentAdminId={currentAdminId}
        refreshKey={detailRefreshKey}
        onClose={() => setDetailUserId(null)}
        onOpenLock={(u) => {
          setLockTarget(u);
          setLockDuration("24h");
          setLockReason("");
        }}
        onOpenUnlock={(u) => {
          setUnlockTarget(u);
          setUnlockReason("");
        }}
        onOpenRole={(u) => {
          setRoleTarget(u);
          setNextRole(u.role);
          setRoleReason("");
        }}
        onOpenResetPassword={(u) => {
          setResetTarget(u);
          setResetCustomPass("");
          setIssuedTempPass(null);
        }}
      />

      {/* Radix Dialog: Khóa tài khoản */}
      <Dialog.Root open={Boolean(lockTarget)} onOpenChange={(o) => !o && setLockTarget(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="no-print fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-xs" />
          <Dialog.Content className="no-print fixed top-1/2 left-1/2 z-[80] w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-5 shadow-2xl outline-none">
            <div className="flex items-start justify-between gap-2">
              <Dialog.Title className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
                <Lock className="h-5 w-5 text-[#E11D48]" />
                Khóa tài khoản
              </Dialog.Title>
              <Dialog.Close className="rounded p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </Dialog.Close>
            </div>
            <Dialog.Description className="mt-1.5 text-xs text-slate-600">
              Khóa <b>{lockTarget?.fullName}</b> ({lockTarget?.email}). Hệ thống sẽ{" "}
              <b>thu hồi phiên JWT ngay lập tức</b> và ghi lại vào bảng `audit_logs`.
            </Dialog.Description>
            <form onSubmit={submitLock} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                  Thời hạn khóa
                </label>
                <div className="grid grid-cols-3 gap-1.5 text-xs">
                  {(
                    [
                      { k: "1h", label: "1 giờ" },
                      { k: "24h", label: "24 giờ" },
                      { k: "permanent", label: "Vô thời hạn" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.k}
                      type="button"
                      onClick={() => setLockDuration(opt.k)}
                      className={`rounded-lg border py-2 font-bold transition-colors ${
                        lockDuration === opt.k
                          ? "border-[#E11D48] bg-rose-50 text-[#E11D48]"
                          : "border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                  Lý do khóa (bắt buộc)
                </label>
                <textarea
                  required
                  rows={3}
                  value={lockReason}
                  onChange={(e) => setLockReason(e.target.value)}
                  placeholder="VD: Nhân viên nghỉ việc / nghi vấn gian lận đơn hàng..."
                  className="w-full rounded-lg border border-slate-200 p-2.5 text-xs outline-none focus:border-[#E11D48]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Dialog.Close className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                  Hủy
                </Dialog.Close>
                <button
                  type="submit"
                  disabled={busy || !lockReason.trim()}
                  className="h-9 rounded-lg bg-[#E11D48] px-4 text-xs font-bold text-white hover:bg-[#BE123C] disabled:opacity-50"
                >
                  {busy ? "Đang khóa..." : "Xác nhận khóa"}
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Radix Dialog: Mở khóa tài khoản */}
      <Dialog.Root open={Boolean(unlockTarget)} onOpenChange={(o) => !o && setUnlockTarget(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="no-print fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-xs" />
          <Dialog.Content className="no-print fixed top-1/2 left-1/2 z-[80] w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-5 shadow-2xl outline-none">
            <Dialog.Title className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
              <Unlock className="h-5 w-5 text-emerald-600" />
              Mở khóa tài khoản
            </Dialog.Title>
            <Dialog.Description className="mt-1.5 text-xs text-slate-600">
              Mở khóa cho <b>{unlockTarget?.fullName}</b> ({unlockTarget?.email}), reset bộ đếm đăng
              nhập sai về 0 và ghi vào `audit_logs`.
            </Dialog.Description>
            <form onSubmit={submitUnlock} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                  Ghi chú / Lý do mở khóa (tùy chọn)
                </label>
                <textarea
                  rows={2}
                  value={unlockReason}
                  onChange={(e) => setUnlockReason(e.target.value)}
                  placeholder="VD: Đã xác minh lại với nhân viên qua điện thoại..."
                  className="w-full rounded-lg border border-slate-200 p-2.5 text-xs outline-none focus:border-emerald-500"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Dialog.Close className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                  Hủy
                </Dialog.Close>
                <button
                  type="submit"
                  disabled={busy}
                  className="h-9 rounded-lg bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {busy ? "Đang mở..." : "Xác nhận mở khóa"}
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Radix Dialog: Đổi Role có xác nhận */}
      <Dialog.Root open={Boolean(roleTarget)} onOpenChange={(o) => !o && setRoleTarget(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="no-print fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-xs" />
          <Dialog.Content className="no-print fixed top-1/2 left-1/2 z-[80] w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-5 shadow-2xl outline-none">
            <Dialog.Title className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
              <UserCog className="h-5 w-5 text-blue-600" />
              Đổi vai trò tài khoản
            </Dialog.Title>
            <Dialog.Description className="mt-1.5 text-xs text-slate-600">
              Thay đổi quyền hạn của <b>{roleTarget?.email}</b> (hiện tại:{" "}
              <b>{roleTarget?.role}</b>).
            </Dialog.Description>
            <form onSubmit={submitRole} className="mt-4 space-y-3">
              <div className="grid grid-cols-3 gap-1.5 text-xs">
                {(["CUSTOMER", "STAFF", "ADMIN"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setNextRole(r)}
                    className={`rounded-lg border py-2 font-bold ${
                      nextRole === r
                        ? "border-[#E11D48] bg-[#E11D48] text-white"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
              {nextRole === "ADMIN" && roleTarget?.role !== "ADMIN" && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] font-medium text-amber-900">
                  Cảnh báo: Quyền <b>ADMIN</b> có toàn quyền xem giá vốn, lợi nhuận, xuất CSV và
                  quản lý tài khoản.
                </p>
              )}
              <input
                value={roleReason}
                onChange={(e) => setRoleReason(e.target.value)}
                placeholder="Lý do đổi quyền (tùy chọn, lưu Audit Log)..."
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-[#E11D48]"
              />
              <div className="flex justify-end gap-2">
                <Dialog.Close className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                  Hủy
                </Dialog.Close>
                <button
                  type="submit"
                  disabled={busy || nextRole === roleTarget?.role}
                  className="h-9 rounded-lg bg-[#E11D48] px-4 text-xs font-bold text-white transition-all hover:bg-[#BE123C] disabled:opacity-50"
                >
                  {busy ? "Đang lưu..." : "Xác nhận đổi quyền"}
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Radix Dialog: Đặt lại mật khẩu */}
      <Dialog.Root open={Boolean(resetTarget)} onOpenChange={(o) => !o && setResetTarget(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="no-print fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-xs" />
          <Dialog.Content className="no-print fixed top-1/2 left-1/2 z-[80] w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-5 shadow-2xl outline-none">
            <Dialog.Title className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
              <KeyRound className="h-5 w-5 text-amber-600" />
              Đặt lại mật khẩu
            </Dialog.Title>
            {issuedTempPass ? (
              <div className="mt-3 space-y-3">
                <p className="text-xs text-slate-600">
                  Mật khẩu tạm mới của <b>{issuedTempPass.email}</b> (chỉ hiển thị 1 lần, không lưu
                  plaintext trong Audit Log):
                </p>
                <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5">
                  <span className="text-sm font-extrabold tracking-wide text-emerald-900 tabular-nums">
                    {issuedTempPass.pass}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(issuedTempPass.pass);
                      toast.success("Đã sao chép mật khẩu tạm!");
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                  >
                    <Copy className="h-3 w-3" /> Copy
                  </button>
                </div>
                <div className="flex justify-end">
                  <Dialog.Close className="h-9 rounded-lg bg-[#E11D48] px-4 text-xs font-bold text-white transition-all hover:bg-[#BE123C]">
                    Đóng
                  </Dialog.Close>
                </div>
              </div>
            ) : (
              <form onSubmit={submitResetPassword} className="mt-3 space-y-3">
                <p className="text-xs text-slate-600">
                  Để trống ô bên dưới nếu muốn hệ thống tự sinh mật khẩu tạm ngẫu nhiên an toàn cho{" "}
                  <b>{resetTarget?.email}</b>.
                </p>
                <input
                  type="text"
                  value={resetCustomPass}
                  onChange={(e) => setResetCustomPass(e.target.value)}
                  placeholder="Để trống = tự sinh mật khẩu ngẫu nhiên..."
                  className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-amber-500"
                />
                <div className="flex justify-end gap-2">
                  <Dialog.Close className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-700">
                    Hủy
                  </Dialog.Close>
                  <button
                    type="submit"
                    disabled={busy}
                    className="h-9 rounded-lg bg-amber-600 px-4 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-50"
                  >
                    {busy ? "Đang đặt lại..." : "Cấp mật khẩu mới"}
                  </button>
                </div>
              </form>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Radix Dialog: Tạo tài khoản mới */}
      <Dialog.Root open={createOpen} onOpenChange={setCreateOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="no-print fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-xs" />
          <Dialog.Content className="no-print fixed top-1/2 left-1/2 z-[80] w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-5 shadow-2xl outline-none">
            <div className="flex items-start justify-between gap-2">
              <Dialog.Title className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
                <Plus className="h-5 w-5 text-[#E11D48]" />
                Tạo tài khoản mới
              </Dialog.Title>
              <Dialog.Close className="rounded p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </Dialog.Close>
            </div>
            {createdCreds ? (
              <div className="mt-3 space-y-3 text-xs">
                <p className="font-semibold text-emerald-700">
                  Đã tạo tài khoản {createdCreds.role} thành công!
                </p>
                <div className="space-y-1 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                  <p>Email: <b>{createdCreds.email}</b></p>
                  <p>Mật khẩu: <b>{createdCreds.pass}</b></p>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(
                        `Email: ${createdCreds.email} | Password: ${createdCreds.pass}`,
                      );
                      toast.success("Đã sao chép thông tin đăng nhập!");
                    }}
                    className="h-9 rounded-lg border border-slate-200 px-3 font-semibold"
                  >
                    Copy thông tin
                  </button>
                  <Dialog.Close className="h-9 rounded-lg bg-[#E11D48] px-4 font-bold text-white transition-all hover:bg-[#BE123C]">
                    Xong
                  </Dialog.Close>
                </div>
              </div>
            ) : (
              <form onSubmit={submitCreateUser} className="mt-3 space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Họ và tên</label>
                  <input
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="VD: Nguyễn Minh Tuấn"
                    className="h-9 w-full rounded-lg border border-slate-200 px-3 outline-none focus:border-[#E11D48]"
                  />
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Email</label>
                    <input
                      required
                      type="email"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="nhanvien@pcstore.vn"
                      className="h-9 w-full rounded-lg border border-slate-200 px-3 outline-none focus:border-[#E11D48]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">SĐT (tùy chọn)</label>
                    <input
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      placeholder="090xxxxxxx"
                      className="h-9 w-full rounded-lg border border-slate-200 px-3 outline-none focus:border-[#E11D48]"
                    />
                  </div>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Vai trò</label>
                    <select
                      value={newRole}
                      onChange={(e) => setNewRole(e.target.value as "CUSTOMER" | "STAFF" | "ADMIN")}
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 font-semibold"
                    >
                      <option value="STAFF">STAFF (Vận hành)</option>
                      <option value="CUSTOMER">CUSTOMER (Khách)</option>
                      <option value="ADMIN">ADMIN (Quản trị)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Mật khẩu ban đầu</label>
                    <input
                      required
                      type="text"
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Tối thiểu 6 ký tự"
                      className="h-9 w-full rounded-lg border border-slate-200 px-3 outline-none focus:border-[#E11D48]"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <Dialog.Close className="h-9 rounded-lg border border-slate-200 px-4 font-semibold text-slate-700">
                    Hủy
                  </Dialog.Close>
                  <button
                    type="submit"
                    disabled={busy}
                    className="h-9 rounded-lg bg-[#E11D48] px-4 font-bold text-white hover:bg-[#BE123C] disabled:opacity-50"
                  >
                    {busy ? "Đang tạo..." : "Tạo tài khoản"}
                  </button>
                </div>
              </form>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
