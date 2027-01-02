"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Cpu,
  Crown,
  ExternalLink,
  Eye,
  EyeOff,
  FileDown,
  KeyRound,
  MapPin,
  MessageSquare,
  Package,
  Pencil,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Share2,
  ShieldCheck,
  ShoppingCart,
  Star,
  Ticket,
  Trash2,
  TrendingUp,
  User,
  Wallet,
  Wrench,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { EditBuildDialog } from "@/components/account/edit-build-dialog";
import { CopyableCode } from "@/components/shared/copyable-code";
import { ProductImage } from "@/components/shared/product-image";
import {
  ORDER_STATUS_META,
  ORDER_STEPS,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_META,
  RETURN_REASON_LABEL,
  RETURN_STATUS_META,
  RETURN_STEPS,
  RETURN_TYPE_LABEL,
  type OrderStatusKey,
  type PaymentMethodKey,
  type PaymentStatusKey,
  type ReturnReasonKey,
  type ReturnStatusKey,
  type ReturnTypeKey,
} from "@/lib/order-status";
import { formatVnd } from "@/lib/security";

export interface OrderDTO {
  id: string;
  orderCode: string;
  status: string;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  voucherCode: string | null;
  shippingAddress: string;
  province: string;
  distanceKm: number;
  createdAt: string;
  paymentMethod: string | null;
  paymentStatus: string | null;
  installmentMonths: number | null;
  monthlyPayment: number | null;
  invoiceDocCode: string | null;
  items: Array<{
    id: string;
    productId: string;
    quantity: number;
    unitPrice: number;
    productName: string;
    productSlug: string;
    productSku: string;
    imageUrl: string;
    categoryCode: string;
    inStock: boolean;
  }>;
}

export interface BuildDTO {
  id: string;
  shareCode: string;
  name: string;
  segment: string;
  totalPrice: number;
  totalTdp: number;
  isCompatible: boolean;
  createdAt: string;
  itemCount: number;
  items: Array<{
    productId: string;
    slotCode: string;
    quantity: number;
    name: string;
    sku: string;
    slug: string;
    price: number;
    inStock: boolean;
    categoryCode: string;
  }>;
}

export interface VoucherDTO {
  id: string;
  code: string;
  discountType: string;
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number | null;
  categoryName: string | null;
  usageLimit: number;
  endAt: string;
  remaining: number;
}

export interface ReturnRequestDTO {
  id: string;
  rmaCode: string;
  orderId: string;
  orderItemId: string;
  orderCode: string;
  type: string;
  reason: string;
  quantity: number;
  refundAmount: number;
  customerNote: string | null;
  status: string;
  staffNote: string | null;
  restocked: boolean;
  resolvedAt: string | null;
  createdAt: string;
  product: {
    name: string;
    slug: string;
    sku: string;
    imageUrl: string;
    categoryCode: string;
  };
}

type AccountTab = "orders" | "builds" | "vouchers" | "profile";

type OrderFilterKey = "ALL" | OrderStatusKey | "RETURNS";

const ORDER_PAGE_SIZE = 5;

const TIERS = [
  { name: "Thành viên", min: 0, badge: "bg-slate-100 text-slate-700 ring-1 ring-slate-200", bar: "bg-slate-500" },
  { name: "Hạng Bạc", min: 15_000_000, badge: "bg-blue-50 text-blue-700 ring-1 ring-blue-200", bar: "bg-blue-500" },
  { name: "Hạng Vàng", min: 40_000_000, badge: "bg-amber-50 text-amber-800 ring-1 ring-amber-200", bar: "bg-amber-500" },
  { name: "Kim cương", min: 100_000_000, badge: "bg-rose-50 text-[#E11D48] ring-1 ring-rose-200", bar: "bg-[#E11D48]" },
] as const;

function computeMemberTier(totalSpent: number) {
  let idx = 0;
  for (let i = 0; i < TIERS.length; i++) {
    if (totalSpent >= TIERS[i].min) idx = i;
  }
  const current = TIERS[idx];
  const next = TIERS[idx + 1] ?? null;
  const pct = next
    ? Math.min(100, Math.round(((totalSpent - current.min) / (next.min - current.min)) * 100))
    : 100;
  const remaining = next ? Math.max(0, next.min - totalSpent) : 0;
  return { current, next, pct, remaining };
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "KH";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const SEGMENT_META: Record<string, { label: string; cls: string }> = {
  OFFICE: { label: "Văn phòng", cls: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" },
  GAMING: { label: "Gaming", cls: "bg-rose-50 text-[#E11D48] ring-1 ring-rose-200" },
  WORKSTATION: { label: "Workstation", cls: "bg-violet-50 text-violet-700 ring-1 ring-violet-200" },
};

const ORDER_STATUS_TABS: Array<{ key: OrderFilterKey; label: string }> = [
  { key: "ALL", label: "Tất cả" },
  { key: "PENDING", label: "Chờ duyệt" },
  { key: "CONFIRMED", label: "Đã xác nhận" },
  { key: "SHIPPING", label: "Đang giao" },
  { key: "COMPLETED", label: "Hoàn thành" },
  { key: "CANCELLED", label: "Đã hủy" },
  { key: "RETURNS", label: "Trả hàng/Hoàn tiền" },
];

export function AccountPortal({
  initialTab = "orders",
  user,
  stats,
  orders,
  builds,
  vouchers,
  returns,
}: {
  initialTab?: AccountTab;
  user: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    role: string;
    createdAt: string;
  };
  stats: {
    totalSpent: number;
    completedOrders: number;
    reviewCount: number;
  };
  orders: OrderDTO[];
  builds: BuildDTO[];
  vouchers: VoucherDTO[];
  returns: ReturnRequestDTO[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<AccountTab>(initialTab);

  // Orders filter / search / expand / pagination
  const [statusFilter, setStatusFilter] = useState<OrderFilterKey>("ALL");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderPage, setOrderPage] = useState(1);
  const [expandedOrders, setExpandedOrders] = useState<Record<string, boolean>>({});
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [reorderingId, setReorderingId] = useState<string | null>(null);

  // Builds actions
  const [buildPdfId, setBuildPdfId] = useState<string | null>(null);
  const [buildCartId, setBuildCartId] = useState<string | null>(null);
  const [editingBuild, setEditingBuild] = useState<BuildDTO | null>(null);
  const [deletingBuildId, setDeletingBuildId] = useState<string | null>(null);

  // Vouchers filter
  const [voucherFilter, setVoucherFilter] = useState<"ALL" | "PERCENT" | "FIXED">("ALL");

  // RMA Create Dialog state
  const [rmaDialogOrder, setRmaDialogOrder] = useState<OrderDTO | null>(null);
  const [rmaItemId, setRmaItemId] = useState("");
  const [rmaQty, setRmaQty] = useState(1);
  const [rmaType, setRmaType] = useState<ReturnTypeKey>("RETURN_REFUND");
  const [rmaReason, setRmaReason] = useState<ReturnReasonKey>("DEFECTIVE");
  const [rmaNote, setRmaNote] = useState("");
  const [rmaSubmitting, setRmaSubmitting] = useState(false);

  const rmaByOrderItemId = useMemo(() => {
    const map = new Map<string, ReturnRequestDTO>();
    for (const r of returns) {
      if (!map.has(r.orderItemId)) {
        map.set(r.orderItemId, r);
      }
    }
    return map;
  }, [returns]);

  const activeRmaCount = useMemo(
    () =>
      returns.filter((r) =>
        ["PENDING", "INSPECTING", "APPROVED"].includes(r.status),
      ).length,
    [returns],
  );

  function openRmaDialog(order: OrderDTO) {
    const firstAvailable =
      order.items.find((it) => {
        const prev = rmaByOrderItemId.get(it.id);
        return !prev || !["PENDING", "INSPECTING", "APPROVED"].includes(prev.status);
      }) ?? order.items[0];
    setRmaDialogOrder(order);
    setRmaItemId(firstAvailable?.id ?? "");
    setRmaQty(1);
    setRmaType("RETURN_REFUND");
    setRmaReason("DEFECTIVE");
    setRmaNote("");
  }

  async function submitRmaRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!rmaDialogOrder || !rmaItemId) return;
    setRmaSubmitting(true);
    try {
      const res = await fetch("/api/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          orderId: rmaDialogOrder.id,
          orderItemId: rmaItemId,
          type: rmaType,
          reason: rmaReason,
          quantity: rmaQty,
          customerNote: rmaNote.trim() || undefined,
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: { rmaCode: string };
      };
      if (!res.ok || !json.success) {
        toast.error(json.error ?? "Không thể gửi yêu cầu Đổi / Trả.");
        return;
      }
      toast.success(`Đã gửi yêu cầu ${json.data?.rmaCode ?? "RMA"} thành công!`);
      setRmaDialogOrder(null);
      setStatusFilter("RETURNS");
      setOrderPage(1);
      setTab("orders");
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setRmaSubmitting(false);
    }
  }

  // Profile edit state
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const tier = useMemo(() => computeMemberTier(stats.totalSpent), [stats.totalSpent]);

  const statusCounts = useMemo(() => {
    const map: Record<string, number> = { ALL: orders.length, RETURNS: returns.length };
    for (const o of orders) {
      map[o.status] = (map[o.status] ?? 0) + 1;
    }
    return map;
  }, [orders, returns.length]);

  const filteredOrders = useMemo(() => {
    if (statusFilter === "RETURNS") return [];
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== "ALL" && o.status !== statusFilter) return false;
      if (!q) return true;
      if (o.orderCode.toLowerCase().includes(q)) return true;
      if (o.province.toLowerCase().includes(q)) return true;
      return o.items.some(
        (it) =>
          it.productName.toLowerCase().includes(q) ||
          it.productSku.toLowerCase().includes(q),
      );
    });
  }, [orders, statusFilter, orderSearch]);

  const filteredReturns = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    if (!q) return returns;
    return returns.filter(
      (r) =>
        r.rmaCode.toLowerCase().includes(q) ||
        r.orderCode.toLowerCase().includes(q) ||
        r.product.name.toLowerCase().includes(q) ||
        r.product.sku.toLowerCase().includes(q),
    );
  }, [returns, orderSearch]);

  const totalOrderPages = Math.max(1, Math.ceil(filteredOrders.length / ORDER_PAGE_SIZE));
  const safeOrderPage = Math.min(orderPage, totalOrderPages);
  const visibleOrders = useMemo(() => {
    const start = (safeOrderPage - 1) * ORDER_PAGE_SIZE;
    return filteredOrders.slice(start, start + ORDER_PAGE_SIZE);
  }, [filteredOrders, safeOrderPage]);

  const filteredVouchers = useMemo(() => {
    if (voucherFilter === "ALL") return vouchers;
    return vouchers.filter((v) => v.discountType === voucherFilter);
  }, [vouchers, voucherFilter]);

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
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối khi xuất hóa đơn PDF.");
    } finally {
      setDownloadingId(null);
    }
  }

  async function reorderOrder(order: OrderDTO) {
    const available = order.items.filter((it) => it.inStock);
    if (available.length === 0) {
      toast.error("Các sản phẩm trong đơn này hiện đã hết hàng.");
      return;
    }
    setReorderingId(order.id);
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          items: available.map((it) => ({
            productId: it.productId,
            quantity: Math.min(20, it.quantity),
          })),
        }),
      });
      if (!res.ok) {
        toast.error("Không thể thêm lại sản phẩm vào giỏ hàng.");
        return;
      }
      window.dispatchEvent(new Event("tf-cart-updated"));
      const skipped = order.items.length - available.length;
      toast.success(
        skipped > 0
          ? `Đã thêm ${available.length} SP vào giỏ (${skipped} SP tạm hết hàng).`
          : `Đã thêm trọn bộ ${available.length} SP vào giỏ hàng!`,
      );
      router.push("/cart");
    } catch {
      toast.error("Lỗi kết nối khi mua lại đơn hàng.");
    } finally {
      setReorderingId(null);
    }
  }

  async function downloadBuildQuote(build: BuildDTO) {
    if (build.items.length === 0) {
      toast.error("Cấu hình chưa có linh kiện nào.");
      return;
    }
    setBuildPdfId(build.id);
    try {
      const res = await fetch("/api/documents/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          docType: "BUILD_QUOTE",
          buildName: build.name,
          customerName: user.fullName,
          items: build.items.map((it) => ({
            productId: it.productId,
            quantity: Math.min(4, it.quantity),
          })),
        }),
      });
      if (!res.ok) {
        toast.error("Không thể xuất PDF báo giá.");
        return;
      }
      const docCode = res.headers.get("X-Document-Code") || "bao-gia";
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${docCode}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Đã xuất báo giá ${docCode}.pdf`);
    } catch {
      toast.error("Lỗi kết nối khi xuất báo giá PDF.");
    } finally {
      setBuildPdfId(null);
    }
  }

  async function addBuildToCart(build: BuildDTO) {
    const available = build.items.filter((it) => it.inStock);
    if (available.length === 0) {
      toast.error("Các linh kiện trong cấu hình hiện đã hết hàng.");
      return;
    }
    setBuildCartId(build.id);
    try {
      // Đặt mua riêng cấu hình PC đã lưu qua ?buy=...&buildId=... — KHÔNG gộp ép các món khác trong giỏ!
      const buyParam = available
        .map((it) => `${encodeURIComponent(it.productId)}:${Math.min(20, it.quantity)}`)
        .join(",");
      toast.success(`Chuyển tới thanh toán riêng bộ "${build.name}"!`);
      router.push(`/checkout?buy=${buyParam}&buildId=${encodeURIComponent(build.id)}`);
    } finally {
      setBuildCartId(null);
    }
  }

  function copyBuildShareLink(shareCode: string) {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/build-pc?share=${encodeURIComponent(shareCode)}`;
    void navigator.clipboard?.writeText(url);
    toast.success("Đã sao chép link chia sẻ cấu hình PC!");
  }

  async function deleteSavedBuild(build: BuildDTO) {
    setDeletingBuildId(build.id);
    try {
      const res = await fetch(`/api/build-pc/${encodeURIComponent(build.id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        toast.error("Không thể xóa cấu hình này.");
        return;
      }
      toast.success(`Đã xóa cấu hình "${build.name}".`);
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setDeletingBuildId(null);
    }
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ fullName, phone }),
      });
      const json = (await res.json()) as { success: boolean; error?: string };
      if (!res.ok || !json.success) {
        toast.error(json.error ?? "Không thể cập nhật thông tin.");
        return;
      }
      toast.success("Đã lưu thông tin cá nhân!");
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("Mật khẩu mới phải có ít nhất 6 ký tự.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Xác nhận mật khẩu mới chưa khớp.");
      return;
    }
    setSavingPassword(true);
    try {
      const res = await fetch("/api/account/profile", {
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
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Đổi mật khẩu thành công!");
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setSavingPassword(false);
    }
  }

  const navItems: Array<{
    id: AccountTab;
    label: string;
    shortLabel: string;
    count?: number;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "orders", label: "Đơn hàng của tôi", shortLabel: "Đơn hàng", count: orders.length, icon: Package },
    { id: "builds", label: "Cấu hình PC đã lưu", shortLabel: "Build PC", count: builds.length, icon: Cpu },
    { id: "vouchers", label: "Kho Voucher", shortLabel: "Voucher", count: vouchers.length, icon: Ticket },
    { id: "profile", label: "Hồ sơ & Bảo mật", shortLabel: "Hồ sơ", icon: User },
  ];

  const pwStrength =
    newPassword.length === 0
      ? null
      : newPassword.length < 6
        ? { label: "Quá ngắn", cls: "text-rose-600", w: "w-1/4 bg-rose-500" }
        : newPassword.length < 10
          ? { label: "Trung bình", cls: "text-amber-600", w: "w-2/3 bg-amber-500" }
          : { label: "Mạnh", cls: "text-emerald-600", w: "w-full bg-emerald-500" };

  return (
    <div className="precision-console space-y-5">
      {/* Top Member Header + Quick Action */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xs">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#E11D48] to-rose-700 text-sm font-black text-white shadow-sm">
            {getInitials(user.fullName)}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-extrabold tracking-tight text-[#0F172A]">
                Xin chào, {user.fullName}
              </h1>
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${tier.current.badge}`}>
                <Crown className="h-3 w-3" />
                {tier.current.name}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[#475569]">
              {user.email} · Thành viên từ{" "}
              <span className="font-semibold tabular-nums">
                {new Date(user.createdAt).toLocaleDateString("vi-VN")}
              </span>
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/build-pc"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#E11D48] px-4 text-xs font-bold text-white transition-all hover:bg-[#BE123C] active:scale-95"
          >
            <Wrench className="h-3.5 w-3.5" />
            Build PC mới
          </Link>
          <Link
            href="/products"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-xs font-bold text-[#0F172A] transition-colors hover:border-rose-300 hover:text-[#E11D48]"
          >
            Mua sắm tiếp
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* 4 Member KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setTab("orders")}
          className="group flex items-start justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 text-left shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-md sm:p-5"
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#475569]">Tổng chi tiêu tích lũy</p>
            <p className="mt-1.5 truncate font-mono text-xl font-extrabold text-[#0F172A] tabular-nums sm:text-2xl">
              {formatVnd(stats.totalSpent)}
            </p>
            <p className="mt-1 text-[11px] font-medium text-emerald-700">
              {stats.completedOrders} đơn hoàn thành
            </p>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
            <Wallet className="h-5 w-5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter("ALL");
            setTab("orders");
          }}
          className="group flex items-start justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 text-left shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-md sm:p-5"
        >
          <div>
            <p className="text-xs font-semibold text-[#475569]">Tổng đơn hàng</p>
            <p className="mt-1.5 font-mono text-xl font-extrabold text-[#0F172A] tabular-nums sm:text-2xl">
              {orders.length}
            </p>
            <p className="mt-1 text-[11px] font-medium text-amber-700">
              {statusCounts.PENDING ?? 0} chờ duyệt · {statusCounts.SHIPPING ?? 0} đang giao
            </p>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-200">
            <Package className="h-5 w-5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setTab("builds")}
          className="group flex items-start justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 text-left shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-md sm:p-5"
        >
          <div>
            <p className="text-xs font-semibold text-[#475569]">Cấu hình PC đã lưu</p>
            <p className="mt-1.5 font-mono text-xl font-extrabold text-[#0F172A] tabular-nums sm:text-2xl">
              {builds.length}
            </p>
            <p className="mt-1 text-[11px] font-medium text-[#475569]">
              {stats.reviewCount} đánh giá Verified
            </p>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-[#E11D48] ring-1 ring-rose-200">
            <Cpu className="h-5 w-5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setTab("vouchers")}
          className="group flex items-start justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 text-left shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-md sm:p-5"
        >
          <div>
            <p className="text-xs font-semibold text-[#475569]">Voucher khả dụng</p>
            <p className="mt-1.5 font-mono text-xl font-extrabold text-[#0F172A] tabular-nums sm:text-2xl">
              {vouchers.length}
            </p>
            <p className="mt-1 text-[11px] font-medium text-violet-700">
              Sẵn sàng áp tại Giỏ hàng
            </p>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700 ring-1 ring-violet-200">
            <Ticket className="h-5 w-5" />
          </span>
        </button>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left Sidebar */}
        <aside className="lg:col-span-3">
          <div className="space-y-4 lg:sticky lg:top-24">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs">
              {/* Mobile horizontal nav + Desktop vertical nav */}
              <nav className="flex gap-1 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex-col lg:space-y-1 lg:overflow-visible lg:pb-0">
                {navItems.map((n) => {
                  const Icon = n.icon;
                  const active = tab === n.id;
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => setTab(n.id)}
                      className={`relative flex shrink-0 items-center justify-between gap-2 rounded-[4px] px-3.5 py-2.5 text-left text-xs font-bold transition-colors ${
                        active
                          ? "text-[#0F172A] bg-rose-50/70"
                          : "text-[#475569] hover:bg-slate-100/80 hover:text-[#0F172A]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="customerNavPill"
                          transition={{ type: "spring", stiffness: 420, damping: 34 }}
                          className="absolute bottom-0 left-0 h-[2px] w-full bg-[#E11D48] lg:top-1.5 lg:bottom-1.5 lg:h-auto lg:w-[2.5px]"
                        />
                      )}
                      <span className="relative z-10 flex items-center gap-2.5 whitespace-nowrap">
                        <Icon className={`h-4 w-4 shrink-0 ${active ? "text-[#E11D48]" : "opacity-75"}`} />
                        <span className="hidden lg:inline">{n.label}</span>
                        <span className="lg:hidden">{n.shortLabel}</span>
                      </span>
                      {n.count !== undefined && (
                        <span
                          className={`relative z-10 rounded-[3px] px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                            active ? "bg-white text-[#E11D48]" : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {n.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              {/* Membership Progress Card */}
              <div className="mt-4 hidden border-t border-slate-100 pt-4 lg:block">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-bold text-[#0F172A]">
                    <TrendingUp className="h-3.5 w-3.5 text-[#E11D48]" />
                    Tiến trình hạng
                  </span>
                  <span className="font-mono text-[11px] font-bold text-[#475569] tabular-nums">
                    {tier.pct}%
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${tier.pct}%` }}
                    transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                    className={`h-full rounded-full ${tier.current.bar}`}
                  />
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-[#475569]">
                  {tier.next ? (
                    <>
                      Mua thêm{" "}
                      <strong className="font-mono text-[#0F172A]">
                        {formatVnd(tier.remaining)}
                      </strong>{" "}
                      để lên <strong>{tier.next.name}</strong>.
                    </>
                  ) : (
                    "Bạn đang ở hạng cao nhất của Tam Sên PC!"
                  )}
                </p>
              </div>
            </div>

            {/* Trust note */}
            <div className="hidden rounded-2xl border border-[#E2E8F0] bg-white p-4 text-xs lg:block">
              <p className="flex items-center gap-1.5 font-bold text-[#0F172A]">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Chứng từ điện tử ký số
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#475569]">
                Mọi hóa đơn PDF đều gắn mã QR đối chiếu SHA-256 &amp; HMAC-SHA256.
              </p>
              <Link
                href="/verify-document"
                className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#E11D48] hover:underline"
              >
                Mở trang xác thực QR
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </aside>

        {/* Right Main Area */}
        <div className="min-w-0 lg:col-span-9">
          <AnimatePresence mode="wait">
            {/* ==================== TAB 1: ORDERS ==================== */}
            {tab === "orders" && (
              <motion.div
                key="orders"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className="space-y-4"
              >
                {/* Shopee-style 7 Horizontal Underline Tabs + Wide Search Bar */}
                <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xs">
                  <div className="flex overflow-x-auto border-b border-slate-100 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {ORDER_STATUS_TABS.map((st) => {
                      const active = statusFilter === st.key;
                      const cnt = statusCounts[st.key] ?? 0;
                      const showCount = st.key !== "ALL" && cnt > 0;
                      return (
                        <button
                          key={st.key}
                          type="button"
                          onClick={() => {
                            setStatusFilter(st.key);
                            setOrderPage(1);
                          }}
                          className={`relative flex shrink-0 flex-1 items-center justify-center gap-1 whitespace-nowrap px-3 py-3.5 text-[12.5px] transition-colors sm:text-[13px] ${
                            active
                              ? "font-bold text-[#E11D48]"
                              : "font-medium text-[#334155] hover:text-[#E11D48]"
                          }`}
                        >
                          <span>{st.label}</span>
                          {showCount && (
                            <span
                              className={`font-mono text-[11px] tabular-nums ${
                                active ? "font-bold text-[#E11D48]" : "text-slate-400"
                              }`}
                            >
                              ({cnt})
                            </span>
                          )}
                          {active && (
                            <motion.span
                              layoutId="orderStatusUnderline"
                              transition={{ type: "spring", stiffness: 450, damping: 34 }}
                              className="absolute right-0 bottom-0 left-0 h-[2.5px] bg-[#E11D48]"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="bg-slate-50/70 p-3">
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        value={orderSearch}
                        onChange={(e) => {
                          setOrderSearch(e.target.value);
                          setOrderPage(1);
                        }}
                        placeholder="Bạn có thể tìm kiếm theo mã đơn TFO-..., mã RMA-..., Tên sản phẩm hoặc SKU"
                        className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-4 pl-10 text-xs text-[#0F172A] outline-none placeholder:text-slate-400 focus:border-[#E11D48]"
                      />
                    </div>
                  </div>
                </div>

                {/* 7th Tab: Trả hàng / Hoàn tiền (RMA) inline right inside Đơn hàng của tôi */}
                {statusFilter === "RETURNS" ? (
                  <div className="space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs">
                      <span className="text-[#475569]">
                        Hiển thị <strong className="font-mono text-[#0F172A]">{filteredReturns.length}</strong> yêu cầu trả hàng / hoàn tiền ·{" "}
                        <strong className="font-mono text-amber-700">{activeRmaCount} đang xử lý</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setStatusFilter("COMPLETED");
                          setOrderPage(1);
                        }}
                        className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#E11D48] px-3 font-bold text-white hover:bg-[#BE123C]"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Tạo từ đơn Hoàn thành
                      </button>
                    </div>

                    {filteredReturns.length === 0 ? (
                      <div className="rounded-2xl border border-[#E2E8F0] bg-white px-6 py-12 text-center">
                        <RotateCcw className="mx-auto h-9 w-9 text-slate-300" />
                        <p className="mt-2 text-sm font-bold text-[#0F172A]">
                          Chưa có yêu cầu Trả hàng / Hoàn tiền nào
                        </p>
                        <p className="mt-1 text-xs text-[#475569]">
                          Chuyển sang mục <strong>Hoàn thành</strong> và bấm <strong>Đổi / Trả hàng</strong> trên đơn bạn muốn hỗ trợ.
                        </p>
                      </div>
                    ) : (
                      filteredReturns.map((r) => {
                        const stMeta = RETURN_STATUS_META[r.status as ReturnStatusKey];
                        const stepIdx = stMeta?.stepIndex ?? 0;
                        return (
                          <article
                            key={r.id}
                            className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xs transition-colors hover:border-rose-200"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-3 sm:px-5">
                              <div className="flex flex-wrap items-center gap-2">
                                <CopyableCode code={r.rmaCode} variant="doc" size="sm" />
                                <span className="text-xs text-slate-400">·</span>
                                <CopyableCode code={r.orderCode} variant="order" size="sm" />
                                <span className="text-xs text-[#475569] tabular-nums">
                                  {new Date(r.createdAt).toLocaleDateString("vi-VN")}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10.5px] font-bold text-slate-700">
                                  {RETURN_TYPE_LABEL[r.type as ReturnTypeKey] ?? r.type}
                                </span>
                                <span
                                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                                    stMeta?.badge ?? "border-slate-200 bg-slate-50 text-slate-700"
                                  }`}
                                >
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full ${stMeta?.dot ?? "bg-slate-400"}`}
                                  />
                                  {stMeta?.label ?? r.status}
                                </span>
                              </div>
                            </div>

                            <div className="space-y-4 p-4 sm:p-5">
                              {r.status !== "REJECTED" ? (
                                <div className="rounded-xl bg-[#F8FAFC] px-3 py-3 sm:px-5">
                                  <div className="relative flex items-center justify-between">
                                    <div className="absolute right-4 left-4 top-3 h-0.5 bg-slate-200" />
                                    <div
                                      className="absolute left-4 top-3 h-0.5 bg-[#E11D48] transition-all duration-300"
                                      style={{
                                        width: `${Math.max(0, (stepIdx / (RETURN_STEPS.length - 1)) * 100)}%`,
                                        maxWidth: "calc(100% - 2rem)",
                                      }}
                                    />
                                    {RETURN_STEPS.map((st, idx) => {
                                      const done = stepIdx >= idx;
                                      const current = stepIdx === idx;
                                      return (
                                        <div
                                          key={st.key}
                                          className="relative z-10 flex flex-col items-center gap-1.5 text-center"
                                        >
                                          <span
                                            className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold transition-all ${
                                              done
                                                ? current
                                                  ? "bg-[#E11D48] text-white ring-4 ring-rose-100"
                                                  : "bg-[#E11D48] text-white"
                                                : "border border-slate-300 bg-white text-slate-400"
                                            }`}
                                          >
                                            {done ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                                          </span>
                                          <span
                                            className={`text-[10.5px] font-semibold whitespace-nowrap ${
                                              done ? "text-[#E11D48]" : "text-slate-400"
                                            }`}
                                          >
                                            {st.label}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              ) : (
                                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                                  <p>
                                    Yêu cầu đã bị <strong>Từ chối</strong>. Vui lòng xem ghi chú phản hồi từ bộ phận kỹ thuật bên dưới.
                                  </p>
                                </div>
                              )}

                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex min-w-0 items-center gap-3">
                                  <Link
                                    href={`/products/${r.product.slug}`}
                                    className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
                                  >
                                    <ProductImage
                                      src={r.product.imageUrl}
                                      alt={r.product.name}
                                      categoryCode={r.product.categoryCode}
                                      className="h-full w-full object-cover"
                                    />
                                  </Link>
                                  <div className="min-w-0 space-y-1">
                                    <Link
                                      href={`/products/${r.product.slug}`}
                                      className="line-clamp-1 text-xs font-bold text-[#0F172A] hover:text-[#E11D48] sm:text-[13px]"
                                    >
                                      {r.product.name}
                                    </Link>
                                    <div className="flex flex-wrap items-center gap-2">
                                      <CopyableCode code={r.product.sku} variant="sku" />
                                      <span className="font-mono text-[11px] font-semibold text-[#475569] tabular-nums">
                                        SL: ×{r.quantity}
                                      </span>
                                      {r.restocked && (
                                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                                          Đã hoàn kho
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-[11px] text-[#475569]">
                                      Lý do:{" "}
                                      <strong className="text-[#0F172A]">
                                        {RETURN_REASON_LABEL[r.reason as ReturnReasonKey] ?? r.reason}
                                      </strong>
                                    </p>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <p className="text-[10.5px] font-medium text-[#475569]">
                                    {r.type === "RETURN_REFUND" ? "Số tiền hoàn dự kiến" : "Hình thức xử lý"}
                                  </p>
                                  <p className="font-mono text-base font-extrabold text-[#E11D48] tabular-nums">
                                    {r.type === "RETURN_REFUND" ? formatVnd(r.refundAmount) : "Đổi mới 1–1"}
                                  </p>
                                </div>
                              </div>

                              {(r.customerNote || r.staffNote) && (
                                <div className="grid gap-2.5 sm:grid-cols-2">
                                  {r.customerNote && (
                                    <div className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-xs">
                                      <p className="font-bold text-[#475569]">Ghi chú của bạn</p>
                                      <p className="mt-1 text-[#0F172A]">{r.customerNote}</p>
                                    </div>
                                  )}
                                  {r.staffNote && (
                                    <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3 text-xs">
                                      <p className="flex items-center gap-1 font-bold text-[#E11D48]">
                                        <MessageSquare className="h-3.5 w-3.5" />
                                        Phản hồi từ TechForge PC
                                      </p>
                                      <p className="mt-1 text-slate-900">{r.staffNote}</p>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>
                ) : visibleOrders.length === 0 ? (
                  <div className="rounded-2xl border border-[#E2E8F0] bg-white px-6 py-12 text-center">
                    <Package className="mx-auto h-9 w-9 text-slate-300" />
                    <p className="mt-2 text-sm font-bold text-[#0F172A]">
                      Không tìm thấy đơn hàng phù hợp
                    </p>
                    <p className="mt-1 text-xs text-[#475569]">
                      Thử đổi trạng thái lọc hoặc từ khóa tìm kiếm khác.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {visibleOrders.map((o) => {
                      const statusMeta = ORDER_STATUS_META[o.status as OrderStatusKey];
                      const stepIdx = statusMeta?.stepIndex ?? 0;
                      const expanded = Boolean(expandedOrders[o.id]);
                      const hasMoreItems = o.items.length > 2;
                      const shownItems = expanded ? o.items : o.items.slice(0, 2);
                      const verifyCode = o.invoiceDocCode ?? o.orderCode;

                      return (
                        <article
                          key={o.id}
                          className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xs transition-colors hover:border-rose-200"
                        >
                          {/* Order Header */}
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-3 sm:px-5">
                            <div className="flex flex-wrap items-center gap-2">
                              <CopyableCode code={o.orderCode} variant="order" size="sm" />
                              <span className="inline-flex items-center gap-1 text-xs text-[#475569] tabular-nums">
                                <MapPin className="h-3 w-3 shrink-0" />
                                {new Date(o.createdAt).toLocaleDateString("vi-VN")} · {o.province} ({o.distanceKm} km)
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                                  statusMeta?.badge ?? "border-slate-200 bg-slate-50 text-slate-700"
                                }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${statusMeta?.dot ?? "bg-slate-400"}`}
                                />
                                {statusMeta?.label ?? o.status}
                              </span>
                              {o.paymentMethod && o.paymentStatus && (
                                <span
                                  className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${
                                    PAYMENT_STATUS_META[o.paymentStatus as PaymentStatusKey]?.badge ??
                                    "border-slate-200 bg-slate-100 text-slate-600"
                                  }`}
                                >
                                  {PAYMENT_METHOD_LABEL[o.paymentMethod as PaymentMethodKey] ??
                                    o.paymentMethod}{" "}
                                  ·{" "}
                                  {PAYMENT_STATUS_META[o.paymentStatus as PaymentStatusKey]?.label ??
                                    o.paymentStatus}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="p-4 sm:p-5">
                            {/* Connected Visual Stepper Timeline */}
                            {o.status !== "CANCELLED" && (
                              <div className="mb-4 rounded-xl bg-[#F8FAFC] px-3 py-3 sm:px-5">
                                <div className="relative flex items-center justify-between">
                                  <div className="absolute right-4 left-4 top-3 h-0.5 bg-slate-200" />
                                  <div
                                    className="absolute left-4 top-3 h-0.5 bg-emerald-500 transition-all duration-300"
                                    style={{
                                      width: `${Math.max(0, (stepIdx / (ORDER_STEPS.length - 1)) * 100)}%`,
                                      maxWidth: "calc(100% - 2rem)",
                                    }}
                                  />
                                  {ORDER_STEPS.map((st, idx) => {
                                    const done = stepIdx >= idx;
                                    const isCurrent = stepIdx === idx;
                                    return (
                                      <div
                                        key={st.key}
                                        className="relative z-10 flex flex-col items-center gap-1.5 text-center"
                                      >
                                        <span
                                          className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold transition-all ${
                                            done
                                              ? isCurrent
                                                ? "bg-emerald-600 text-white ring-4 ring-emerald-100"
                                                : "bg-emerald-500 text-white"
                                              : "border border-slate-300 bg-white text-slate-400"
                                          }`}
                                        >
                                          {done ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                                        </span>
                                        <span
                                          className={`text-[10.5px] font-semibold whitespace-nowrap ${
                                            done ? "text-emerald-700" : "text-slate-400"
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

                            {/* Line items with thumbnails */}
                            <ul className="divide-y divide-slate-100">
                              {shownItems.map((it) => (
                                <li
                                  key={it.id}
                                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                                >
                                  <div className="flex min-w-0 items-center gap-3">
                                    <Link
                                      href={`/products/${it.productSlug}`}
                                      className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
                                    >
                                      <ProductImage
                                        src={it.imageUrl}
                                        alt={it.productName}
                                        categoryCode={it.categoryCode}
                                        className="h-full w-full object-cover"
                                      />
                                    </Link>
                                    <div className="min-w-0 space-y-1">
                                      <Link
                                        href={`/products/${it.productSlug}`}
                                        className="line-clamp-1 text-xs font-bold text-[#0F172A] hover:text-[#E11D48] sm:text-[13px]"
                                      >
                                        {it.productName}
                                      </Link>
                                      <div className="flex flex-wrap items-center gap-2">
                                        <CopyableCode code={it.productSku} variant="sku" />
                                        <span className="font-mono text-[11px] font-semibold text-[#475569] tabular-nums">
                                          SL: ×{it.quantity}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex shrink-0 flex-col items-end gap-1">
                                    <span className="font-mono text-xs font-bold text-[#0F172A] tabular-nums sm:text-[13px]">
                                      {formatVnd(it.unitPrice * it.quantity)}
                                    </span>
                                    {o.status === "COMPLETED" && (
                                      <div className="flex flex-wrap items-center justify-end gap-1">
                                        {rmaByOrderItemId.has(it.id) && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setStatusFilter("RETURNS");
                                              setOrderPage(1);
                                            }}
                                            className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                                              RETURN_STATUS_META[
                                                rmaByOrderItemId.get(it.id)!.status as ReturnStatusKey
                                              ]?.badge ?? "border-slate-200 bg-slate-50 text-slate-600"
                                            }`}
                                          >
                                            RMA:{" "}
                                            {RETURN_STATUS_META[
                                              rmaByOrderItemId.get(it.id)!.status as ReturnStatusKey
                                            ]?.label ?? rmaByOrderItemId.get(it.id)!.status}
                                          </button>
                                        )}
                                        <Link
                                          href={`/products/${it.productSlug}#reviews`}
                                          className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100"
                                        >
                                          <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-500" />
                                          Đánh giá
                                        </Link>
                                      </div>
                                    )}
                                  </div>
                                </li>
                              ))}
                            </ul>

                            {hasMoreItems && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedOrders((prev) => ({
                                    ...prev,
                                    [o.id]: !prev[o.id],
                                  }))
                                }
                                className="mt-2.5 inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1 text-[11px] font-bold text-[#475569] transition-colors hover:text-[#0F172A]"
                              >
                                <ChevronDown
                                  className={`h-3.5 w-3.5 transition-transform ${
                                    expanded ? "rotate-180" : ""
                                  }`}
                                />
                                {expanded
                                  ? "Thu gọn danh sách"
                                  : `Xem thêm ${o.items.length - 2} linh kiện khác`}
                              </button>
                            )}

                            {/* Financial Breakdown */}
                            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 rounded-xl bg-[#F8FAFC] px-3.5 py-2.5 text-[11.5px] text-[#475569]">
                              <span>
                                Tạm tính:{" "}
                                <strong className="font-mono text-[#0F172A] tabular-nums">
                                  {formatVnd(o.subtotal)}
                                </strong>
                              </span>
                              {o.discountAmount > 0 && (
                                <span className="text-emerald-700">
                                  Giảm{o.voucherCode ? ` (${o.voucherCode})` : ""}:{" "}
                                  <strong className="font-mono tabular-nums">
                                    -{formatVnd(o.discountAmount)}
                                  </strong>
                                </span>
                              )}
                              <span>
                                Phí ship ({o.distanceKm} km):{" "}
                                <strong className="font-mono text-[#0F172A] tabular-nums">
                                  {o.shippingFee === 0 ? "Miễn phí" : formatVnd(o.shippingFee)}
                                </strong>
                              </span>
                              {o.installmentMonths && o.monthlyPayment && (
                                <span className="text-amber-800">
                                  Trả góp {o.installmentMonths}T:{" "}
                                  <strong className="font-mono tabular-nums">
                                    {formatVnd(o.monthlyPayment)}/tháng
                                  </strong>
                                </span>
                              )}
                            </div>

                            {/* Footer Total + Actions */}
                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
                              <div>
                                <span className="text-xs text-[#475569]">Tổng thanh toán: </span>
                                <span className="font-mono text-lg font-extrabold text-[#E11D48] tabular-nums">
                                  {formatVnd(o.totalAmount)}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  disabled={reorderingId === o.id}
                                  onClick={() => void reorderOrder(o)}
                                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-[#0F172A] transition-colors hover:border-rose-300 hover:text-[#E11D48] disabled:opacity-50"
                                >
                                  <RefreshCw
                                    className={`h-3.5 w-3.5 ${
                                      reorderingId === o.id ? "animate-spin" : ""
                                    }`}
                                  />
                                  Mua lại
                                </button>
                                <Link
                                  href={`/track-order?code=${encodeURIComponent(o.orderCode)}`}
                                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-[#0F172A] transition-colors hover:border-rose-300 hover:text-[#E11D48]"
                                >
                                  Theo dõi đơn
                                </Link>
                                {o.status === "COMPLETED" && (
                                  <button
                                    type="button"
                                    onClick={() => openRmaDialog(o)}
                                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-violet-200 bg-violet-50 px-3 text-xs font-semibold text-violet-700 transition-colors hover:bg-violet-100"
                                  >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    Đổi / Trả hàng
                                  </button>
                                )}
                                <Link
                                  href={`/verify-document?code=${encodeURIComponent(verifyCode)}`}
                                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
                                >
                                  <ShieldCheck className="h-3.5 w-3.5" />
                                  Xác thực QR
                                </Link>
                                <button
                                  type="button"
                                  disabled={downloadingId === o.id}
                                  onClick={() => void downloadInvoice(o.id)}
                                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#E11D48] px-3.5 text-xs font-bold text-white transition-all hover:bg-[#BE123C] active:scale-95 disabled:opacity-50"
                                >
                                  <FileDown className="h-3.5 w-3.5" />
                                  {downloadingId === o.id ? "Đang xuất..." : "Hóa đơn PDF"}
                                </button>
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}

                {/* Pagination */}
                {statusFilter !== "RETURNS" && totalOrderPages > 1 && (
                  <div className="flex items-center justify-between rounded-2xl border border-[#E2E8F0] bg-white px-4 py-3 text-xs">
                    <span className="text-[#475569] tabular-nums">
                      Hiển thị{" "}
                      <strong className="text-[#0F172A]">
                        {(safeOrderPage - 1) * ORDER_PAGE_SIZE + 1}–
                        {Math.min(safeOrderPage * ORDER_PAGE_SIZE, filteredOrders.length)}
                      </strong>{" "}
                      / {filteredOrders.length} đơn hàng
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={safeOrderPage <= 1}
                        onClick={() => setOrderPage((p) => Math.max(1, p - 1))}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 font-semibold text-[#0F172A] hover:bg-slate-50 disabled:opacity-40"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        Trước
                      </button>
                      <span className="px-2 font-mono font-bold text-[#0F172A] tabular-nums">
                        {safeOrderPage}/{totalOrderPages}
                      </span>
                      <button
                        type="button"
                        disabled={safeOrderPage >= totalOrderPages}
                        onClick={() => setOrderPage((p) => Math.min(totalOrderPages, p + 1))}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 font-semibold text-[#0F172A] hover:bg-slate-50 disabled:opacity-40"
                      >
                        Sau
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* ==================== TAB 2: SAVED PC BUILDS ==================== */}
            {tab === "builds" && (
              <motion.div
                key="builds"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className="space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white px-5 py-4 shadow-2xs">
                  <div>
                    <h2 className="text-base font-extrabold text-[#0F172A]">
                      Cấu hình PC đã lưu ({builds.length})
                    </h2>
                    <p className="text-xs text-[#475569]">
                      Mở lại trong Build PC Studio, xuất báo giá PDF ký số QR hoặc thêm trọn bộ vào giỏ hàng.
                    </p>
                  </div>
                  <Link
                    href="/build-pc"
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#E11D48] px-4 text-xs font-bold text-white hover:bg-[#BE123C]"
                  >
                    <Wrench className="h-3.5 w-3.5" />
                    Tạo cấu hình mới
                  </Link>
                </div>

                {builds.length === 0 ? (
                  <div className="rounded-2xl border border-[#E2E8F0] bg-white px-6 py-12 text-center">
                    <Cpu className="mx-auto h-9 w-9 text-slate-300" />
                    <p className="mt-2 text-sm font-bold text-[#0F172A]">
                      Bạn chưa lưu cấu hình PC nào
                    </p>
                    <Link
                      href="/build-pc"
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#E11D48] px-4 py-2 text-xs font-bold text-white"
                    >
                      Bắt đầu Build PC ngay
                    </Link>
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {builds.map((b) => {
                      const seg = SEGMENT_META[b.segment] ?? {
                        label: b.segment,
                        cls: "bg-slate-100 text-slate-700 ring-1 ring-slate-200",
                      };
                      const keyParts = b.items.slice(0, 4);
                      return (
                        <article
                          key={b.id}
                          className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xs transition-all hover:border-rose-300 hover:shadow-md"
                        >
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${seg.cls}`}>
                                {seg.label}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                                  b.isCompatible
                                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                                    : "bg-rose-50 text-rose-700 ring-1 ring-rose-200"
                                }`}
                              >
                                <CheckCircle2 className="h-3 w-3" />
                                {b.isCompatible ? "Tương thích" : "Có xung đột"}
                              </span>
                            </div>

                            <h3 className="mt-3 text-sm font-extrabold text-[#0F172A]">{b.name}</h3>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[#475569]">
                              <CopyableCode code={b.shareCode} variant="sku" />
                              <span className="tabular-nums">{b.itemCount} linh kiện</span>
                              <span>·</span>
                              <span className="font-mono font-semibold tabular-nums">{b.totalTdp}W TDP</span>
                            </div>

                            {/* Key components preview */}
                            {keyParts.length > 0 && (
                              <div className="mt-3 space-y-1.5 rounded-xl bg-[#F8FAFC] p-3">
                                {keyParts.map((part) => (
                                  <div
                                    key={`${b.id}-${part.slotCode}-${part.sku}`}
                                    className="flex items-center justify-between gap-2 text-[11px]"
                                  >
                                    <span className="flex min-w-0 items-center gap-2">
                                      <span className="w-12 shrink-0 rounded bg-slate-200/70 px-1 py-0.5 text-center font-mono text-[9.5px] font-bold text-slate-700">
                                        {part.slotCode === "MAINBOARD" ? "MAIN" : part.slotCode}
                                      </span>
                                      <span className="truncate font-medium text-[#0F172A]">
                                        {part.name}
                                      </span>
                                    </span>
                                    <span className="shrink-0 font-mono font-semibold text-[#475569] tabular-nums">
                                      {formatVnd(part.price)}
                                    </span>
                                  </div>
                                ))}
                                {b.items.length > 4 && (
                                  <p className="pt-0.5 text-center text-[10.5px] font-semibold text-slate-500">
                                    + {b.items.length - 4} linh kiện khác
                                  </p>
                                )}
                              </div>
                            )}
                          </div>

                          <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] text-[#475569]">
                                Lưu ngày {new Date(b.createdAt).toLocaleDateString("vi-VN")}
                              </span>
                              <span className="font-mono text-lg font-extrabold text-[#E11D48] tabular-nums">
                                {formatVnd(b.totalPrice)}
                              </span>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                disabled={buildCartId === b.id}
                                onClick={() => void addBuildToCart(b)}
                                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-[#E11D48] text-xs font-bold text-white transition-all hover:bg-[#BE123C] active:scale-95 disabled:opacity-50"
                              >
                                <ShoppingCart className="h-3.5 w-3.5" />
                                {buildCartId === b.id ? "Đang thêm..." : "Đặt mua ngay"}
                              </button>
                              <button
                                type="button"
                                disabled={buildPdfId === b.id}
                                onClick={() => void downloadBuildQuote(b)}
                                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-[#0F172A] hover:border-rose-300 hover:text-[#E11D48] disabled:opacity-50"
                              >
                                <FileDown className="h-3.5 w-3.5" />
                                {buildPdfId === b.id ? "Đang xuất..." : "Tải PDF (QR)"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingBuild(b)}
                                className="col-span-2 inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 text-xs font-bold text-[#E11D48] transition-colors hover:bg-rose-100"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Sửa / Đổi linh kiện
                              </button>
                              <button
                                type="button"
                                onClick={() => copyBuildShareLink(b.shareCode)}
                                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-[#475569] hover:border-slate-400 hover:text-[#0F172A]"
                              >
                                <Share2 className="h-3.5 w-3.5" />
                                Copy link
                              </button>
                              <button
                                type="button"
                                disabled={deletingBuildId === b.id}
                                onClick={() => void deleteSavedBuild(b)}
                                className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-500 hover:border-rose-300 hover:bg-rose-50 hover:text-[#E11D48] disabled:opacity-40"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                {deletingBuildId === b.id ? "Đang xóa..." : "Xóa"}
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </motion.div>
            )}

            {/* ==================== TAB 3: VOUCHERS ==================== */}
            {tab === "vouchers" && (
              <motion.div
                key="vouchers"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className="space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white px-5 py-4 shadow-2xs">
                  <div>
                    <h2 className="text-base font-extrabold text-[#0F172A]">
                      Kho Voucher đang mở ({filteredVouchers.length})
                    </h2>
                    <p className="text-xs text-[#475569]">
                      Sao chép mã và áp dụng trực tiếp tại Giỏ hàng hoặc Checkout.
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    {(
                      [
                        { k: "ALL", label: "Tất cả" },
                        { k: "PERCENT", label: "Giảm %" },
                        { k: "FIXED", label: "Giảm tiền" },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.k}
                        type="button"
                        onClick={() => setVoucherFilter(f.k)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                          voucherFilter === f.k
                            ? "bg-[#E11D48] text-white"
                            : "bg-slate-100 text-[#475569] hover:text-[#0F172A]"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredVouchers.length === 0 ? (
                  <div className="rounded-2xl border border-[#E2E8F0] bg-white px-6 py-12 text-center text-xs text-[#475569]">
                    Hiện không có mã Voucher thuộc loại này.
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {filteredVouchers.map((v) => {
                      const usedPct =
                        v.usageLimit > 0
                          ? Math.min(100, Math.round(((v.usageLimit - v.remaining) / v.usageLimit) * 100))
                          : 0;
                      const outOfStock = v.remaining <= 0;
                      return (
                        <article
                          key={v.id}
                          className="flex overflow-hidden rounded-2xl border border-dashed border-rose-300 bg-white shadow-2xs"
                        >
                          {/* Left discount stub */}
                          <div className="flex w-28 shrink-0 flex-col items-center justify-center border-r border-dashed border-rose-200 bg-rose-50/70 px-2 py-4 text-center">
                            <span className="font-mono text-lg font-black text-[#E11D48] leading-tight">
                              {v.discountType === "PERCENT"
                                ? `${v.discountValue}%`
                                : formatVnd(v.discountValue).replace(" ₫", "")}
                            </span>
                            <span className="mt-0.5 text-[10px] font-bold uppercase text-rose-700">
                              {v.discountType === "PERCENT" ? "Giảm %" : "VNĐ"}
                            </span>
                          </div>

                          {/* Right details */}
                          <div className="flex min-w-0 flex-1 flex-col justify-between p-4">
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-sm font-extrabold text-[#0F172A]">
                                  {v.code}
                                </span>
                                <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-[#475569]">
                                  {v.categoryName ?? "Toàn đơn hàng"}
                                </span>
                              </div>
                              <p className="mt-1 text-xs font-semibold text-[#0F172A]">
                                Đơn tối thiểu {formatVnd(v.minOrderAmount)}
                                {v.maxDiscount ? ` · Tối đa ${formatVnd(v.maxDiscount)}` : ""}
                              </p>

                              {/* Remaining usage bar */}
                              <div className="mt-2.5">
                                <div className="flex items-center justify-between text-[10.5px] text-[#475569] tabular-nums">
                                  <span>
                                    {outOfStock ? "Đã hết lượt" : `Còn ${v.remaining}/${v.usageLimit} lượt`}
                                  </span>
                                  <span>HSD: {new Date(v.endAt).toLocaleDateString("vi-VN")}</span>
                                </div>
                                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                                  <div
                                    className="h-full rounded-full bg-[#E11D48]"
                                    style={{ width: `${usedPct}%` }}
                                  />
                                </div>
                              </div>
                            </div>

                            <div className="mt-3 flex items-center gap-2">
                              <button
                                type="button"
                                disabled={outOfStock}
                                onClick={() => {
                                  void navigator.clipboard?.writeText(v.code);
                                  toast.success(`Đã sao chép mã ${v.code}!`);
                                }}
                                className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg bg-[#E11D48] text-xs font-bold text-white transition-all hover:bg-[#BE123C] disabled:opacity-40"
                              >
                                <Copy className="h-3 w-3" />
                                Sao chép
                              </button>
                              <Link
                                href="/cart"
                                className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-[#0F172A] hover:border-rose-300 hover:text-[#E11D48]"
                              >
                                Dùng ngay
                                <ArrowRight className="h-3 w-3" />
                              </Link>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </motion.div>
            )}

            {/* ==================== TAB 4: PROFILE & SECURITY ==================== */}
            {tab === "profile" && (
              <motion.div
                key="profile"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className="grid gap-4 lg:grid-cols-2"
              >
                {/* Edit Profile Form */}
                <form
                  onSubmit={(e) => void saveProfile(e)}
                  className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xs"
                >
                  <div className="border-b border-slate-100 pb-3">
                    <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
                      <User className="h-4 w-4 text-[#E11D48]" />
                      Thông tin cá nhân
                    </h2>
                    <p className="mt-0.5 text-xs text-[#475569]">
                      Cập nhật họ tên hiển thị và số điện thoại nhận hàng.
                    </p>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#475569]">
                      Email đăng nhập (cố định)
                    </label>
                    <input
                      value={user.email}
                      disabled
                      className="h-10 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3 font-mono text-xs text-slate-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="acc-fullname"
                      className="mb-1 block text-xs font-semibold text-[#475569]"
                    >
                      Họ và tên
                    </label>
                    <input
                      id="acc-fullname"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      minLength={2}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm outline-none focus:border-[#E11D48]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="acc-phone"
                      className="mb-1 block text-xs font-semibold text-[#475569]"
                    >
                      Số điện thoại
                    </label>
                    <input
                      id="acc-phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="090xxxxxxx"
                      className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 font-mono text-sm outline-none focus:border-[#E11D48] tabular-nums"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#E11D48] px-5 text-xs font-bold text-white transition-all hover:bg-[#BE123C] active:scale-95 disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {savingProfile ? "Đang lưu..." : "Lưu thay đổi"}
                  </button>
                </form>

                {/* Change Password Form */}
                <form
                  onSubmit={(e) => void changePassword(e)}
                  className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xs"
                >
                  <div className="border-b border-slate-100 pb-3">
                    <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
                      <KeyRound className="h-4 w-4 text-[#E11D48]" />
                      Đổi mật khẩu bảo mật
                    </h2>
                    <p className="mt-0.5 text-xs text-[#475569]">
                      Mật khẩu được mã hóa bằng bcryptjs và ghi nhật ký an toàn.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="acc-cur-pw"
                      className="mb-1 block text-xs font-semibold text-[#475569]"
                    >
                      Mật khẩu hiện tại
                    </label>
                    <div className="relative">
                      <input
                        id="acc-cur-pw"
                        type={showCurrentPw ? "text" : "password"}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        required
                        className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pr-10 pl-3 text-sm outline-none focus:border-[#E11D48]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPw((v) => !v)}
                        aria-label="Hiện/ẩn mật khẩu hiện tại"
                        className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                      >
                        {showCurrentPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="acc-new-pw"
                      className="mb-1 block text-xs font-semibold text-[#475569]"
                    >
                      Mật khẩu mới
                    </label>
                    <div className="relative">
                      <input
                        id="acc-new-pw"
                        type={showNewPw ? "text" : "password"}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                        minLength={6}
                        className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pr-10 pl-3 text-sm outline-none focus:border-[#E11D48]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPw((v) => !v)}
                        aria-label="Hiện/ẩn mật khẩu mới"
                        className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                      >
                        {showNewPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {pwStrength && (
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div className={`h-full rounded-full transition-all ${pwStrength.w}`} />
                        </div>
                        <span className={`text-[10.5px] font-bold ${pwStrength.cls}`}>
                          {pwStrength.label}
                        </span>
                      </div>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="acc-confirm-pw"
                      className="mb-1 block text-xs font-semibold text-[#475569]"
                    >
                      Xác nhận mật khẩu mới
                    </label>
                    <input
                      id="acc-confirm-pw"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={6}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm outline-none focus:border-[#E11D48]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingPassword}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#E11D48] px-5 text-xs font-bold text-white transition-all hover:bg-[#BE123C] active:scale-95 disabled:opacity-50"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    {savingPassword ? "Đang cập nhật..." : "Cập nhật mật khẩu"}
                  </button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Edit / Swap Component Modal for Saved PC Builds */}
      <EditBuildDialog
        build={editingBuild}
        onClose={() => setEditingBuild(null)}
        onSaved={() => router.refresh()}
        onBuyNow={(buyParam, buildId) => {
          router.push(`/checkout?buy=${buyParam}&buildId=${encodeURIComponent(buildId)}`);
        }}
      />

      {/* Create RMA Radix Dialog Modal */}
      <Dialog.Root
        open={Boolean(rmaDialogOrder)}
        onOpenChange={(open) => {
          if (!open) setRmaDialogOrder(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[70] bg-slate-950/55 backdrop-blur-xs" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-[80] w-[94vw] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-5 shadow-2xl outline-none ring-1 ring-slate-200">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <Dialog.Title className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
                  <RotateCcw className="h-4 w-4 text-violet-600" />
                  Gửi yêu cầu Đổi / Trả hàng (RMA)
                </Dialog.Title>
                <Dialog.Description className="mt-0.5 text-xs text-[#475569]">
                  Đơn hàng{" "}
                  <strong className="font-mono text-[#0F172A]">
                    {rmaDialogOrder?.orderCode}
                  </strong>{" "}
                  · Kỹ thuật viên phản hồi trong vòng 24 giờ.
                </Dialog.Description>
              </div>
              <Dialog.Close className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-[#0F172A]">
                <X className="h-4 w-4" />
              </Dialog.Close>
            </div>

            {rmaDialogOrder && (
              <form onSubmit={(e) => void submitRmaRequest(e)} className="mt-4 space-y-3.5 text-xs">
                <div>
                  <label className="mb-1 block font-semibold text-[#475569]">
                    Chọn sản phẩm cần Đổi / Trả
                  </label>
                  <select
                    value={rmaItemId}
                    onChange={(e) => {
                      setRmaItemId(e.target.value);
                      setRmaQty(1);
                    }}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 font-medium outline-none focus:border-violet-500"
                  >
                    {rmaDialogOrder.items.map((it) => {
                      const prev = rmaByOrderItemId.get(it.id);
                      const blocked =
                        prev && ["PENDING", "INSPECTING", "APPROVED"].includes(prev.status);
                      return (
                        <option key={it.id} value={it.id} disabled={Boolean(blocked)}>
                          {it.productName} ({it.productSku}) · SL mua: {it.quantity}
                          {blocked ? ` [Đang xử lý ${prev.rmaCode}]` : ""}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-semibold text-[#475569]">
                      Hình thức yêu cầu
                    </label>
                    <select
                      value={rmaType}
                      onChange={(e) => setRmaType(e.target.value as ReturnTypeKey)}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 font-medium outline-none focus:border-violet-500"
                    >
                      <option value="RETURN_REFUND">Trả hàng &amp; Hoàn tiền</option>
                      <option value="EXCHANGE">Đổi sản phẩm mới</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-[#475569]">
                      Số lượng yêu cầu
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={
                        rmaDialogOrder.items.find((i) => i.id === rmaItemId)?.quantity ?? 1
                      }
                      value={rmaQty}
                      onChange={(e) =>
                        setRmaQty(Math.max(1, Number(e.target.value) || 1))
                      }
                      className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 font-mono font-bold outline-none focus:border-violet-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-[#475569]">
                    Lý do Đổi / Trả
                  </label>
                  <select
                    value={rmaReason}
                    onChange={(e) => setRmaReason(e.target.value as ReturnReasonKey)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 font-medium outline-none focus:border-violet-500"
                  >
                    {(Object.entries(RETURN_REASON_LABEL) as Array<[ReturnReasonKey, string]>).map(
                      ([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ),
                    )}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-[#475569]">
                    Mô tả chi tiết tình trạng sản phẩm
                  </label>
                  <textarea
                    rows={3}
                    value={rmaNote}
                    onChange={(e) => setRmaNote(e.target.value)}
                    placeholder="Ví dụ: Quạt VGA kêu to khi chạy tải nặng, còn nguyên hộp và phụ kiện..."
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 outline-none focus:border-violet-500"
                  />
                </div>

                {rmaType === "RETURN_REFUND" && (
                  <div className="flex items-center justify-between rounded-xl bg-violet-50 px-3.5 py-2.5 text-violet-900">
                    <span className="font-medium">Số tiền hoàn dự kiến</span>
                    <strong className="font-mono text-sm font-extrabold tabular-nums">
                      {formatVnd(
                        (rmaDialogOrder.items.find((i) => i.id === rmaItemId)?.unitPrice ?? 0) *
                          rmaQty,
                      )}
                    </strong>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <Dialog.Close className="h-9 rounded-xl border border-slate-200 px-4 font-semibold text-slate-700 hover:bg-slate-50">
                    Hủy
                  </Dialog.Close>
                  <button
                    type="submit"
                    disabled={rmaSubmitting}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#E11D48] px-4 font-bold text-white hover:bg-[#BE123C] disabled:opacity-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {rmaSubmitting ? "Đang gửi..." : "Gửi yêu cầu RMA"}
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
