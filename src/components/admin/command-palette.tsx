"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  Boxes,
  ClipboardList,
  Database,
  ExternalLink,
  FileCheck2,
  LayoutDashboard,
  Megaphone,
  Moon,
  RotateCcw,
  Search,
  Sun,
  Tag,
  UserCircle2,
  Users,
} from "lucide-react";

interface PaletteItem {
  id: string;
  label: string;
  subtitle: string;
  keywords: string;
  href?: string;
  action?: () => void;
  icon: React.ComponentType<{ className?: string }>;
  group: string;
}

export function CommandPalette({
  open,
  onOpenChange,
  role,
  isDark,
  onToggleTheme,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  role: "STAFF" | "ADMIN";
  isDark: boolean;
  onToggleTheme: (originEl: HTMLElement | null) => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      setQuery("");
      inputRef.current?.focus();
    }, 20);
    return () => clearTimeout(t);
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const base: PaletteItem[] = [
      {
        id: "ops-overview",
        label: "Việc cần làm",
        subtitle: "Tổng quan kho & 5 đơn chờ duyệt mới nhất",
        keywords: "overview tong quan viec can lam kho",
        href: "/admin/operations?tab=overview",
        icon: LayoutDashboard,
        group: "Vận hành",
      },
      {
        id: "ops-products",
        label: "Linh kiện & Specs",
        subtitle: "Quản lý tồn kho, thông số JSON, bật/tắt bán",
        keywords: "products linh kien kho sku specs",
        href: "/admin/operations?tab=products",
        icon: Boxes,
        group: "Vận hành",
      },
      {
        id: "ops-orders",
        label: "Duyệt Đơn hàng",
        subtitle: "Xử lý đơn TFO-..., hoàn kho & in phiếu đóng gói",
        keywords: "orders don hang tfo duyet",
        href: "/admin/operations?tab=orders",
        icon: ClipboardList,
        group: "Vận hành",
      },
      {
        id: "ops-returns",
        label: "Đổi / Trả (RMA)",
        subtitle: "Kiểm định lỗi, duyệt hoàn tiền & cộng lại tồn kho",
        keywords: "rma doi tra hoan tien return",
        href: "/admin/operations?tab=returns",
        icon: RotateCcw,
        group: "Vận hành",
      },
      {
        id: "ops-verify",
        label: "Chứng từ PDF",
        subtitle: "Tra cứu QT- / INV- / TFO- & xác thực chữ ký số",
        keywords: "pdf verify chung tu qr qt inv",
        href: "/admin/operations?tab=verify",
        icon: FileCheck2,
        group: "Vận hành",
      },
    ];

    if (role === "STAFF") {
      base.push({
        id: "ops-promos",
        label: "Khuyến mãi & Voucher (Chỉ xem)",
        subtitle: "Tra cứu ưu đãi đang chạy để tư vấn khách",
        keywords: "voucher khuyen mai flash sale",
        href: "/admin/operations?tab=promotions",
        icon: Tag,
        group: "Tham khảo",
      });
    } else {
      base.unshift(
        {
          id: "bi-dashboard",
          label: "Executive BI Dashboard",
          subtitle: "Doanh thu, lợi nhuận, Funnel, Network & Geo-map",
          keywords: "bi dashboard bao cao doanh thu loi nhuan",
          href: "/admin/dashboard",
          icon: BarChart3,
          group: "Chiến lược & Quản trị",
        },
        {
          id: "admin-users",
          label: "Tài khoản & Phân quyền",
          subtitle: "Tạo user, khóa/mở khóa, đổi role, reset mật khẩu",
          keywords: "users tai khoan nhan vien role khoa",
          href: "/admin/dashboard?tab=users",
          icon: Users,
          group: "Chiến lược & Quản trị",
        },
        {
          id: "admin-marketing",
          label: "UTM / Voucher / Email Cron",
          subtitle: "Quản lý chiến dịch, tạo voucher & quét giỏ hàng",
          keywords: "utm voucher marketing email cron",
          href: "/admin/dashboard?tab=marketing",
          icon: Megaphone,
          group: "Chiến lược & Quản trị",
        },
        {
          id: "admin-summary",
          label: "Data Summary (20 bảng)",
          subtitle: "Thống kê mô tả toàn bộ CSDL MySQL",
          keywords: "data summary mysql db bang",
          href: "/admin/dashboard?tab=summary",
          icon: Database,
          group: "Chiến lược & Quản trị",
        },
      );
    }

    base.push(
      {
        id: "profile",
        label: role === "ADMIN" ? "Hồ sơ Quản trị" : "Hồ sơ Nhân viên",
        subtitle: "Đổi SĐT, mật khẩu, ma trận quyền & log cá nhân",
        keywords: "profile ho so mat khau",
        href: "/admin/profile",
        icon: UserCircle2,
        group: "Cá nhân",
      },
      {
        id: "toggle-theme",
        label: isDark ? "Chuyển sang Light Glass" : "Chuyển sang Dark Glass",
        subtitle: "Áp dụng hiệu ứng chuyển màu cho toàn bộ dự án",
        keywords: "theme dark light night mode sang toi glass",
        icon: isDark ? Sun : Moon,
        action: () => onToggleTheme(null),
        group: "Giao diện",
      },
      {
        id: "storefront",
        label: "Về trang bán hàng",
        subtitle: "Mở Trang chủ cửa hàng TechForge PC",
        keywords: "home storefront ban hang trang chu",
        href: "/",
        icon: ExternalLink,
        group: "Điều hướng nhanh",
      },
    );

    return base;
  }, [role, isDark, onToggleTheme]);

  const trimmed = query.trim();
  const upper = trimmed.toUpperCase();

  const filtered = useMemo(() => {
    if (!trimmed) return items;
    const lower = trimmed.toLowerCase();
    return items.filter(
      (it) =>
        it.label.toLowerCase().includes(lower) ||
        it.subtitle.toLowerCase().includes(lower) ||
        it.keywords.includes(lower),
    );
  }, [items, trimmed]);

  function runSmartLookup() {
    if (!trimmed) return;
    if (upper.startsWith("QT-") || upper.startsWith("INV-")) {
      router.push(`/admin/operations?tab=verify&code=${encodeURIComponent(upper)}`);
    } else if (upper.startsWith("RMA-")) {
      router.push(`/admin/operations?tab=returns&q=${encodeURIComponent(upper)}`);
    } else if (upper.startsWith("TFO-")) {
      router.push(`/admin/operations?tab=orders&q=${encodeURIComponent(upper)}`);
    } else {
      router.push(`/admin/operations?tab=products&q=${encodeURIComponent(trimmed)}`);
    }
    onOpenChange(false);
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="no-print fixed inset-0 z-[80] bg-slate-950/55 backdrop-blur-sm"
              />
            </Dialog.Overlay>
            <Dialog.Content asChild>
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: -12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: -8 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className={`no-print fixed top-[14%] left-1/2 z-[90] w-[92vw] max-w-lg -translate-x-1/2 overflow-hidden rounded-2xl outline-none ${
                  isDark ? "glass-sidebar-dark text-slate-100" : "glass-sidebar-light text-[#0F172A]"
                }`}
              >
                <Dialog.Title className="sr-only">Tìm kiếm nhanh &amp; Lệnh</Dialog.Title>
                <div
                  className={`flex items-center gap-2.5 border-b px-4 py-3 ${
                    isDark ? "border-white/10" : "border-slate-200/80"
                  }`}
                >
                  <Search className={`h-4 w-4 shrink-0 ${isDark ? "text-slate-400" : "text-slate-500"}`} />
                  <input
                    ref={inputRef}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && trimmed) {
                        e.preventDefault();
                        if (
                          upper.startsWith("TFO-") ||
                          upper.startsWith("QT-") ||
                          upper.startsWith("INV-") ||
                          filtered.length === 0
                        ) {
                          runSmartLookup();
                        } else if (filtered[0]) {
                          if (filtered[0].action) filtered[0].action();
                          else if (filtered[0].href) router.push(filtered[0].href);
                          onOpenChange(false);
                        }
                      }
                    }}
                    placeholder="Gõ tên trang, mã TFO-..., SKU hoặc QT-/INV-..."
                    className="!border-0 !bg-transparent w-full text-sm font-medium outline-none placeholder:text-slate-400"
                  />
                  <kbd
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                      isDark ? "bg-white/10 text-slate-300" : "bg-slate-200/80 text-slate-600"
                    }`}
                  >
                    ESC
                  </kbd>
                </div>

                <div className="max-h-[380px] overflow-y-auto p-2">
                  {/* Smart Jump Row for Codes */}
                  {trimmed && (
                    <button
                      type="button"
                      onClick={runSmartLookup}
                      className={`mb-1 flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-semibold ring-1 transition-all hover:brightness-95 ${
                        isDark
                          ? "bg-[var(--accent-soft)] text-[var(--accent-text)] ring-[var(--accent-ring)]"
                          : "bg-[var(--accent-soft)] text-[var(--accent-ink)] ring-[var(--accent-ring)]"
                      }`}
                    >
                      <span className="truncate">
                        {upper.startsWith("TFO-")
                          ? `Tra cứu đơn hàng "${upper}"`
                          : upper.startsWith("QT-") || upper.startsWith("INV-")
                            ? `Xác thực chứng từ "${upper}"`
                            : `Tìm linh kiện theo tên / SKU "${trimmed}"`}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                    </button>
                  )}

                  {filtered.length === 0 ? (
                    <p className="py-8 text-center text-xs text-slate-400">
                      Không có trang phù hợp — nhấn Enter để tìm trực tiếp mã SKU/TFO.
                    </p>
                  ) : (
                    <ul className="space-y-0.5">
                      {filtered.map((item) => {
                        const Icon = item.icon;
                        return (
                          <li key={item.id}>
                            <button
                              type="button"
                              onClick={() => {
                                onOpenChange(false);
                                if (item.action) {
                                  item.action();
                                } else if (item.href) {
                                  router.push(item.href);
                                }
                              }}
                              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors ${
                                isDark
                                  ? "text-slate-100 hover:bg-white/10"
                                  : "text-[#0F172A] hover:bg-slate-900/5"
                              }`}
                            >
                              <span
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                                  isDark
                                    ? "bg-white/10 text-slate-200"
                                    : "bg-slate-100 text-slate-700"
                                }`}
                              >
                                <Icon className="h-4 w-4" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-bold">{item.label}</p>
                                <p
                                  className={`truncate text-[10.5px] ${
                                    isDark ? "text-slate-400" : "text-slate-500"
                                  }`}
                                >
                                  {item.subtitle}
                                </p>
                              </div>
                              <span
                                className={`shrink-0 rounded px-1.5 py-0.5 text-[9.5px] font-semibold ${
                                  isDark
                                    ? "bg-white/5 text-slate-400"
                                    : "bg-slate-100 text-slate-500"
                                }`}
                              >
                                {item.group}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
