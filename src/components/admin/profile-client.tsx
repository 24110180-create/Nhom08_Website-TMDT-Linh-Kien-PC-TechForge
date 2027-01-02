"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  Eye,
  KeyRound,
  Lock,
  Package,
  Save,
  ShieldCheck,
  UserCircle2,
} from "lucide-react";
import { toast } from "sonner";

interface ProfileResponse {
  profile: {
    id: string;
    email: string;
    fullName: string;
    phone: string | null;
    role: "STAFF" | "ADMIN";
    createdAt: string;
  };
  metrics: {
    ordersHandled: number;
    stockUpdates: number;
    productsCreated: number;
    totalActions: number;
  };
  auditLogs: Array<{
    id: string;
    action: string;
    targetResource: string;
    status: string;
    details: string | null;
    createdAt: string;
  }>;
}

const PERMISSION_ROWS: Array<{
  feature: string;
  staff: "FULL" | "READ" | "DENY";
  admin: "FULL" | "READ" | "DENY";
}> = [
  { feature: "Quản lý & duyệt đơn hàng (luồng 1 chiều)", staff: "FULL", admin: "FULL" },
  { feature: "Điều chỉnh trạng thái đơn ngoại lệ & Staff Attribution", staff: "DENY", admin: "FULL" },
  { feature: "Sửa thông số specs, nhập kho nhanh, bật/tắt hiển thị", staff: "FULL", admin: "FULL" },
  { feature: "Xem giá vốn (cost_price), lãi gộp & xóa sản phẩm", staff: "DENY", admin: "FULL" },
  { feature: "Tra cứu & tải chứng từ PDF (QT-/INV-)", staff: "FULL", admin: "FULL" },
  { feature: "Khuyến mãi, Flash Sale & Voucher đang chạy", staff: "READ", admin: "FULL" },
  { feature: "Xuất tệp CSV đơn hàng / tồn kho", staff: "DENY", admin: "FULL" },
  { feature: "Executive BI Dashboard & Data Summary", staff: "DENY", admin: "FULL" },
  { feature: "Quản lý Tài khoản, Phân quyền & Audit Logs toàn hệ thống", staff: "DENY", admin: "FULL" },
];

function PermBadge({ level }: { level: "FULL" | "READ" | "DENY" }) {
  if (level === "FULL") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-700 ring-1 ring-emerald-200">
        <CheckCircle2 className="h-3 w-3" /> Toàn quyền
      </span>
    );
  }
  if (level === "READ") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10.5px] font-bold text-amber-800 ring-1 ring-amber-200">
        <Eye className="h-3 w-3" /> Chỉ xem
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10.5px] font-bold text-slate-500 ring-1 ring-slate-200">
      <Lock className="h-3 w-3" /> Chỉ Admin
    </span>
  );
}

export function ProfileClient() {
  const [data, setData] = useState<ProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [phone, setPhone] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPhone, setSavingPhone] = useState(false);
  const [savingPass, setSavingPass] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/profile", { credentials: "include", cache: "no-store" });
      const json = (await res.json()) as { success: boolean; data?: ProfileResponse };
      if (res.ok && json.success && json.data) {
        setData(json.data);
        setPhone(json.data.profile.phone ?? "");
      }
    } catch {
      toast.error("Không thể tải hồ sơ cá nhân.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  async function savePhone(e: React.FormEvent) {
    e.preventDefault();
    setSavingPhone(true);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ phone }),
      });
      const json = (await res.json()) as { success: boolean; error?: string };
      if (!res.ok || !json.success) {
        toast.error(json.error ?? "Không thể cập nhật SĐT.");
        return;
      }
      toast.success("Đã cập nhật số điện thoại.");
      void load();
    } finally {
      setSavingPhone(false);
    }
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!currentPassword || newPassword.length < 6) {
      toast.error("Nhập mật khẩu hiện tại và mật khẩu mới tối thiểu 6 ký tự.");
      return;
    }
    setSavingPass(true);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = (await res.json()) as { success: boolean; error?: string };
      if (!res.ok || !json.success) {
        toast.error(json.error ?? "Không thể đổi mật khẩu.");
        return;
      }
      toast.success("Đổi mật khẩu thành công.");
      setCurrentPassword("");
      setNewPassword("");
      void load();
    } finally {
      setSavingPass(false);
    }
  }

  if (loading || !data) {
    return (
      <div className="space-y-4">
        <div className="h-28 animate-pulse rounded-2xl bg-white" />
        <div className="h-64 animate-pulse rounded-2xl bg-white" />
      </div>
    );
  }

  const { profile, metrics, auditLogs } = data;
  const isAdmin = profile.role === "ADMIN";

  return (
    <div className="space-y-5">
      {/* Identity Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5 ring-1 ring-slate-200/80">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E11D48] text-white shadow-sm">
            <UserCircle2 className="h-7 w-7" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-extrabold text-[#0F172A]">{profile.fullName}</h1>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                  isAdmin ? "bg-rose-100 text-[#E11D48]" : "bg-amber-100 text-amber-800"
                }`}
              >
                {isAdmin ? "ADMIN · Quản trị viên" : "STAFF · Nhân viên Vận hành"}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              {profile.email} · Gia nhập{" "}
              <span className="tabular-nums">
                {new Date(profile.createdAt).toLocaleDateString("vi-VN")}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Personal Performance KPIs */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div className="flex items-start justify-between gap-3 rounded-2xl bg-white p-5 ring-1 ring-slate-200/80 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
          <div>
            <p className="text-xs font-semibold text-slate-500">Lượt xử lý đơn hàng</p>
            <p className="mt-1.5 text-[28px] leading-tight font-extrabold text-[#0F172A] tabular-nums">
              {metrics.ordersHandled}
            </p>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-200">
            <ClipboardList className="h-5 w-5" />
          </span>
        </div>
        <div className="flex items-start justify-between gap-3 rounded-2xl bg-white p-5 ring-1 ring-slate-200/80 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
          <div>
            <p className="text-xs font-semibold text-slate-500">Lượt cập nhật kho / specs</p>
            <p className="mt-1.5 text-[28px] leading-tight font-extrabold text-[#0F172A] tabular-nums">
              {metrics.stockUpdates}
            </p>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
            <Package className="h-5 w-5" />
          </span>
        </div>
        <div className="flex items-start justify-between gap-3 rounded-2xl bg-white p-5 ring-1 ring-slate-200/80 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
          <div>
            <p className="text-xs font-semibold text-slate-500">Sản phẩm mới tạo</p>
            <p className="mt-1.5 text-[28px] leading-tight font-extrabold text-[#0F172A] tabular-nums">
              {metrics.productsCreated}
            </p>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-[#E11D48] ring-1 ring-rose-200">
            <ShieldCheck className="h-5 w-5" />
          </span>
        </div>
      </div>

      {/* Forms: Phone & Password */}
      <div className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={savePhone} className="space-y-3 rounded-2xl bg-white p-5 ring-1 ring-slate-200/80">
          <h2 className="text-sm font-bold text-[#0F172A]">Thông tin liên hệ</h2>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              Số điện thoại
            </label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="090xxxxxxx"
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-[#E11D48] tabular-nums"
            />
          </div>
          <button
            type="submit"
            disabled={savingPhone}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D48] px-4 text-xs font-bold text-white transition-all hover:bg-[#BE123C] active:scale-95 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {savingPhone ? "Đang lưu..." : "Lưu SĐT"}
          </button>
        </form>

        <form onSubmit={savePassword} className="space-y-3 rounded-2xl bg-white p-5 ring-1 ring-slate-200/80">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#0F172A]">
            <KeyRound className="h-4 w-4 text-[#E11D48]" />
            Đổi mật khẩu
          </h2>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Mật khẩu hiện tại"
              className="h-10 rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-[#E11D48]"
            />
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Mật khẩu mới (≥6 ký tự)"
              className="h-10 rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-[#E11D48]"
            />
          </div>
          <button
            type="submit"
            disabled={savingPass}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D48] px-4 text-xs font-bold text-white hover:bg-[#BE123C] disabled:opacity-50"
          >
            {savingPass ? "Đang cập nhật..." : "Đổi mật khẩu"}
          </button>
        </form>
      </div>

      {/* Role Permission Matrix */}
      <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/80">
        <div className="border-b border-slate-100 px-5 py-3.5">
          <h2 className="text-sm font-bold text-[#0F172A]">Bảng Ma trận Quyền hạn được cấp</h2>
          <p className="text-[11.5px] text-slate-500">
            Cột làm nổi bật thể hiện vai trò hiện tại của tài khoản này ({profile.role}).
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-5 py-2.5">Tính năng / Tài nguyên</th>
                <th className={`px-4 py-2.5 text-center ${!isAdmin ? "bg-amber-50 text-amber-800" : ""}`}>
                  STAFF (Thực thi)
                </th>
                <th className={`px-4 py-2.5 text-center ${isAdmin ? "bg-rose-50 text-[#E11D48]" : ""}`}>
                  ADMIN (Chiến lược)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PERMISSION_ROWS.map((row) => (
                <tr key={row.feature}>
                  <td className="px-5 py-2.5 font-medium text-[#0F172A]">{row.feature}</td>
                  <td className={`px-4 py-2.5 text-center ${!isAdmin ? "bg-amber-50/40" : ""}`}>
                    <PermBadge level={row.staff} />
                  </td>
                  <td className={`px-4 py-2.5 text-center ${isAdmin ? "bg-rose-50/40" : ""}`}>
                    <PermBadge level={row.admin} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Own Audit Logs */}
      <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/80">
        <div className="border-b border-slate-100 px-5 py-3.5">
          <h2 className="text-sm font-bold text-[#0F172A]">Nhật ký thao tác của riêng bạn</h2>
          <p className="text-[11.5px] text-slate-500">
            Lọc trực tiếp từ bảng `audit_logs` theo tài khoản đang đăng nhập (25 thao tác gần nhất).
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Thời gian</th>
                <th className="px-4 py-2.5">Hành động</th>
                <th className="px-4 py-2.5">Trạng thái</th>
                <th className="px-4 py-2.5">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                    Bạn chưa thực hiện thao tác nào được ghi nhận.
                  </td>
                </tr>
              ) : (
                auditLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-2.5 whitespace-nowrap text-slate-500 tabular-nums">
                      {new Date(l.createdAt).toLocaleString("vi-VN")}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-[#0F172A]">{l.action}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          l.status === "SUCCESS"
                            ? "bg-emerald-50 text-emerald-700"
                            : l.status === "WARNING"
                              ? "bg-amber-50 text-amber-800"
                              : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {l.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">{l.details ?? l.targetResource}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
