"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import * as Switch from "@radix-ui/react-switch";
import * as Tooltip from "@radix-ui/react-tooltip";
import { flexRender } from "@tanstack/react-table";
import {
  getCoreRowModel,
  useLegacyTable as useReactTable,
  type LegacyColumnDef as ColumnDef,
} from "@tanstack/react-table/legacy";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Download,
  ExternalLink,
  Eye,
  FileCheck2,
  FileDown,
  LayoutDashboard,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Tag,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import type { CategoryCode } from "@/generated/prisma/client";
import { CopyableCode } from "@/components/shared/copyable-code";
import { ProductImage } from "@/components/shared/product-image";
import { VerifyDocumentClient } from "@/components/documents/verify-document-client";
import { OrderDetailDrawer } from "@/components/admin/order-detail-drawer";
import { ProductFormDrawer, type EditableProductDTO } from "@/components/admin/product-form-drawer";
import { QuickRestockPopover } from "@/components/admin/quick-restock-popover";
import {
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_META,
  RETURN_ALLOWED_TRANSITIONS,
  RETURN_REASON_LABEL,
  RETURN_STATUS_META,
  RETURN_TYPE_LABEL,
  type OrderStatusKey,
  type PaymentMethodKey,
  type PaymentStatusKey,
  type ReturnReasonKey,
  type ReturnStatusKey,
  type ReturnTypeKey,
} from "@/lib/order-status";
import { formatVnd } from "@/lib/security";
import { CATEGORY_META } from "@/lib/specs-display";

type OpsTab = "overview" | "products" | "orders" | "returns" | "verify" | "promotions";

const ALL_CATEGORIES: CategoryCode[] = [
  "CPU",
  "MAINBOARD",
  "RAM",
  "VGA",
  "SSD",
  "PSU",
  "CASE",
  "COOLER",
  "MONITOR",
  "KEYBOARD",
  "MOUSE",
];

interface InventoryPayload {
  summary: {
    totalProducts: number;
    outOfStock: number;
    lowStockCount: number;
    pendingOrders: number;
    confirmedOrders: number;
    issuedDocsCount: number;
    pendingReturns?: number;
  };
  lowStockItems: Array<{
    id: string;
    sku: string;
    name: string;
    brand: string;
    imageUrl: string;
    stock: number;
    price: number;
    categoryCode: CategoryCode;
  }>;
  recentPendingOrders: Array<{
    id: string;
    orderCode: string;
    customerName: string;
    totalAmount: number;
    paymentMethod: PaymentMethodKey | null;
    paymentStatus: PaymentStatusKey | null;
    createdAt: string;
  }>;
}

interface OpsProductRow extends EditableProductDTO {
  estimatedProfit?: number;
  orderItemsCount?: number;
  buildItemsCount?: number;
}

interface OpsOrderRow {
  id: string;
  orderCode: string;
  status: OrderStatusKey;
  totalAmount: number;
  province: string;
  distanceKm: number;
  customerName: string;
  customerPhone: string | null;
  customerEmail: string;
  isBuildPc: boolean;
  buildShareCode: string | null;
  itemCount: number;
  paymentMethod: PaymentMethodKey | null;
  paymentStatus: PaymentStatusKey | null;
  createdAt: string;
}

interface DocListRow {
  id: string;
  docCode: string;
  docType: "BUILD_QUOTE" | "ORDER_INVOICE";
  referenceId: string;
  linkedCode: string | null;
  ownerName: string;
  isAuthentic: boolean;
  createdAt: string;
}

interface OpsReturnRow {
  id: string;
  rmaCode: string;
  orderId: string;
  orderCode: string;
  province: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  type: ReturnTypeKey;
  reason: ReturnReasonKey;
  quantity: number;
  refundAmount: number;
  customerNote: string | null;
  status: ReturnStatusKey;
  staffNote: string | null;
  restocked: boolean;
  resolvedByName: string | null;
  resolvedAt: string | null;
  createdAt: string;
  product: {
    id: string;
    name: string;
    sku: string;
    imageUrl: string;
    stock: number;
    categoryCode: CategoryCode;
  };
}

interface PromotionsPayload {
  vouchers: Array<{
    id: string;
    code: string;
    discountType: "PERCENT" | "FIXED";
    discountValue: number;
    minOrderAmount: number;
    maxDiscount: number | null;
    categoryName: string;
    usageLimit: number;
    usedCount: number;
    remainingUses: number;
    endAt: string;
  }>;
  flashSales: Array<{
    id: string;
    name: string;
    startAt: string;
    endAt: string;
    items: Array<{
      id: string;
      sku: string;
      name: string;
      imageUrl: string;
      regularPrice: number;
      salePrice: number;
      stockLimit: number;
      soldCount: number;
      remainingSlots: number;
    }>;
  }>;
  campaigns: Array<{
    id: string;
    slug: string;
    name: string;
    utmCampaign: string;
    discountBadge: string;
    description: string;
    endAt: string;
  }>;
}

function getStockTier(stock: number) {
  if (stock <= 0) {
    return { label: "Hết hàng", badge: "bg-rose-50 text-rose-700 ring-1 ring-rose-200" };
  }
  if (stock <= 3) {
    return { label: "Nguy cấp", badge: "bg-orange-50 text-orange-700 ring-1 ring-orange-200" };
  }
  if (stock <= 10) {
    return { label: "Sắp hết", badge: "bg-amber-50 text-amber-800 ring-1 ring-amber-200" };
  }
  return { label: "Còn hàng", badge: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" };
}

function extractSpecChips(specs: Record<string, unknown>): string[] {
  const keys = [
    "socket",
    "ramType",
    "chipset",
    "formFactor",
    "vram",
    "wattage",
    "efficiency",
    "capacity",
    "bus",
    "cores",
    "refreshRate",
    "type",
    "switchType",
    "dpi",
  ];
  const chips: string[] = [];
  for (const k of keys) {
    const val = specs[k];
    if (val === undefined || val === null || val === "") continue;
    if (k === "wattage") chips.push(`${val}W`);
    else chips.push(String(val));
    if (chips.length >= 3) break;
  }
  return chips;
}

function parseTab(raw: string | null): OpsTab {
  if (
    raw === "products" ||
    raw === "orders" ||
    raw === "returns" ||
    raw === "verify" ||
    raw === "promotions"
  ) {
    return raw;
  }
  return "overview";
}

export function OperationsConsole({
  userName,
  userRole,
}: {
  userName: string;
  userRole: "STAFF" | "ADMIN";
}) {
  const isAdmin = userRole === "ADMIN";
  const router = useRouter();
  const searchParams = useSearchParams();

  const tabParam = searchParams.get("tab");
  const qParam = searchParams.get("q") ?? "";
  const codeParam = searchParams.get("code") ?? "";

  const tab = parseTab(tabParam);

  // Overview state
  const [inventory, setInventory] = useState<InventoryPayload | null>(null);
  const [invLoading, setInvLoading] = useState(true);

  // Products state
  const [products, setProducts] = useState<OpsProductRow[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [prodTotal, setProdTotal] = useState(0);
  const [prodPage, setProdPage] = useState(1);
  const [prodTotalPages, setProdTotalPages] = useState(1);
  const [prodQ, setProdQ] = useState(tabParam === "products" ? qParam : "");
  const [prodCat, setProdCat] = useState("ALL");
  const [prodBrand, setProdBrand] = useState("ALL");
  const [prodStockStatus, setProdStockStatus] = useState("all");
  const [prodSort, setProdSort] = useState("stock_asc");
  const [prodLoading, setProdLoading] = useState(false);

  // Product Form Drawer & Delete Dialog
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingProd, setEditingProd] = useState<EditableProductDTO | null>(null);
  const [deletingProd, setDeletingProd] = useState<OpsProductRow | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  // Orders state
  const [orders, setOrders] = useState<OpsOrderRow[]>([]);
  const [ordCounts, setOrdCounts] = useState<Record<string, number>>({ ALL: 0 });
  const [ordStatus, setOrdStatus] = useState("ALL");
  const [ordPayment, setOrdPayment] = useState("ALL");
  const [ordQ, setOrdQ] = useState(tabParam === "orders" ? qParam : "");
  const [ordPage, setOrdPage] = useState(1);
  const [ordTotal, setOrdTotal] = useState(0);
  const [ordTotalPages, setOrdTotalPages] = useState(1);
  const [ordLoading, setOrdLoading] = useState(false);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);

  // Verify / Recent documents state
  const [docs, setDocs] = useState<DocListRow[]>([]);
  const [docsType, setDocsType] = useState("ALL");
  const [docsQ, setDocsQ] = useState("");
  const [docsPage, setDocsPage] = useState(1);
  const [docsTotalPages, setDocsTotalPages] = useState(1);
  const [docsLoading, setDocsLoading] = useState(false);
  const [verifySeedCode, setVerifySeedCode] = useState(codeParam);

  // Read-only Promotions state
  const [promos, setPromos] = useState<PromotionsPayload | null>(null);
  const [promoLoading, setPromoLoading] = useState(false);

  // RMA Returns state
  const [returnsList, setReturnsList] = useState<OpsReturnRow[]>([]);
  const [rmaCounts, setRmaCounts] = useState<Record<string, number>>({ ALL: 0 });
  const [rmaStatus, setRmaStatus] = useState("ALL");
  const [rmaQ, setRmaQ] = useState(tabParam === "returns" ? qParam : "");
  const [rmaLoading, setRmaLoading] = useState(false);
  const [activeRma, setActiveRma] = useState<OpsReturnRow | null>(null);
  const [rmaNextStatus, setRmaNextStatus] = useState<ReturnStatusKey>("INSPECTING");
  const [rmaStaffNote, setRmaStaffNote] = useState("");
  const [rmaRestock, setRmaRestock] = useState(false);
  const [rmaSaving, setRmaSaving] = useState(false);

  // Sync URL params when navigating via AdminShell sidebar / quick search
  useEffect(() => {
    const t = setTimeout(() => {
      if (tab === "products" && qParam) {
        setProdQ(qParam);
        setProdPage(1);
      }
      if (tab === "orders" && qParam) {
        setOrdQ(qParam);
        setOrdPage(1);
      }
      if (tab === "returns" && qParam) {
        setRmaQ(qParam);
      }
      if (tab === "verify" && codeParam) {
        setVerifySeedCode(codeParam);
      }
    }, 0);
    return () => clearTimeout(t);
  }, [tab, qParam, codeParam]);

  function switchTab(next: OpsTab, extraQuery?: Record<string, string>) {
    const params = new URLSearchParams();
    params.set("tab", next);
    if (extraQuery) {
      for (const [k, v] of Object.entries(extraQuery)) {
        if (v) params.set(k, v);
      }
    }
    router.replace(`/admin/operations?${params.toString()}`, { scroll: false });
  }

  // Fetchers
  const fetchInventory = useCallback(async () => {
    setInvLoading(true);
    try {
      const res = await fetch("/api/admin/operations/inventory", {
        credentials: "include",
        cache: "no-store",
      });
      const json = (await res.json()) as { success: boolean; data?: InventoryPayload };
      if (res.ok && json.success && json.data) setInventory(json.data);
    } catch {
      toast.error("Không thể tải tổng quan tồn kho.");
    } finally {
      setInvLoading(false);
    }
  }, []);

  const fetchProducts = useCallback(async () => {
    setProdLoading(true);
    try {
      const sp = new URLSearchParams({
        page: String(prodPage),
        pageSize: "12",
        sort: prodSort,
        stockStatus: prodStockStatus,
      });
      if (prodCat !== "ALL") sp.set("category", prodCat);
      if (prodBrand !== "ALL") sp.set("brand", prodBrand);
      if (prodQ.trim()) sp.set("q", prodQ.trim());

      const res = await fetch(`/api/admin/operations/products?${sp.toString()}`, {
        credentials: "include",
        cache: "no-store",
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: {
          products: OpsProductRow[];
          brands: string[];
          total: number;
          totalPages: number;
        };
      };
      if (res.ok && json.success && json.data) {
        setProducts(json.data.products ?? []);
        setBrands(json.data.brands ?? []);
        setProdTotal(json.data.total ?? 0);
        setProdTotalPages(json.data.totalPages ?? 1);
      }
    } catch {
      toast.error("Không thể tải danh sách linh kiện.");
    } finally {
      setProdLoading(false);
    }
  }, [prodPage, prodSort, prodStockStatus, prodCat, prodBrand, prodQ]);

  const fetchOrders = useCallback(async () => {
    setOrdLoading(true);
    try {
      const sp = new URLSearchParams({
        page: String(ordPage),
        pageSize: "12",
        status: ordStatus,
        paymentMethod: ordPayment,
      });
      if (ordQ.trim()) sp.set("q", ordQ.trim());

      const res = await fetch(`/api/admin/operations/orders?${sp.toString()}`, {
        credentials: "include",
        cache: "no-store",
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: {
          orders: OpsOrderRow[];
          statusCounts: Record<string, number>;
          total: number;
          totalPages: number;
        };
      };
      if (res.ok && json.success && json.data) {
        setOrders(json.data.orders ?? []);
        setOrdCounts(json.data.statusCounts ?? { ALL: 0 });
        setOrdTotal(json.data.total ?? 0);
        setOrdTotalPages(json.data.totalPages ?? 1);
      }
    } catch {
      toast.error("Không thể tải danh sách đơn hàng.");
    } finally {
      setOrdLoading(false);
    }
  }, [ordPage, ordStatus, ordPayment, ordQ]);

  const fetchDocs = useCallback(async () => {
    setDocsLoading(true);
    try {
      const sp = new URLSearchParams({
        page: String(docsPage),
        pageSize: "10",
        docType: docsType,
      });
      if (docsQ.trim()) sp.set("q", docsQ.trim());
      const res = await fetch(`/api/documents/list?${sp.toString()}`, {
        credentials: "include",
        cache: "no-store",
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: { documents: DocListRow[]; totalPages: number };
      };
      if (res.ok && json.success && json.data) {
        setDocs(json.data.documents);
        setDocsTotalPages(json.data.totalPages);
      }
    } catch {
      toast.error("Không thể tải danh sách chứng từ gần đây.");
    } finally {
      setDocsLoading(false);
    }
  }, [docsPage, docsType, docsQ]);

  const fetchPromos = useCallback(async () => {
    setPromoLoading(true);
    try {
      const res = await fetch("/api/admin/shared/promotions", {
        credentials: "include",
        cache: "no-store",
      });
      const json = (await res.json()) as { success: boolean; data?: PromotionsPayload };
      if (res.ok && json.success && json.data) setPromos(json.data);
    } catch {
      toast.error("Không thể tải chương trình khuyến mãi.");
    } finally {
      setPromoLoading(false);
    }
  }, []);

  const fetchReturns = useCallback(async () => {
    setRmaLoading(true);
    try {
      const sp = new URLSearchParams({ status: rmaStatus });
      if (rmaQ.trim()) sp.set("q", rmaQ.trim());
      const res = await fetch(`/api/admin/operations/returns?${sp.toString()}`, {
        credentials: "include",
        cache: "no-store",
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: { items: OpsReturnRow[]; statusCounts: Record<string, number> };
      };
      if (res.ok && json.success && json.data) {
        setReturnsList(json.data.items ?? []);
        setRmaCounts(json.data.statusCounts ?? { ALL: 0 });
      }
    } catch {
      toast.error("Không thể tải danh sách yêu cầu Đổi / Trả (RMA).");
    } finally {
      setRmaLoading(false);
    }
  }, [rmaStatus, rmaQ]);

  function openRmaModal(row: OpsReturnRow) {
    setActiveRma(row);
    const allowed = RETURN_ALLOWED_TRANSITIONS[row.status] ?? [];
    setRmaNextStatus(allowed[0] ?? row.status);
    setRmaStaffNote(row.staffNote ?? "");
    setRmaRestock(false);
  }

  async function saveRmaUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!activeRma) return;
    setRmaSaving(true);
    try {
      const res = await fetch("/api/admin/operations/returns", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          id: activeRma.id,
          status: rmaNextStatus,
          staffNote: rmaStaffNote.trim(),
          restock: rmaRestock,
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: { rmaCode: string; restocked: boolean };
      };
      if (!res.ok || !json.success) {
        toast.error(json.error ?? "Không thể cập nhật trạng thái RMA.");
        return;
      }
      toast.success(
        rmaRestock && !activeRma.restocked
          ? `Đã cập nhật ${activeRma.rmaCode} & hoàn kho +${activeRma.quantity} (${activeRma.product.sku}).`
          : `Đã cập nhật ${activeRma.rmaCode} sang "${RETURN_STATUS_META[rmaNextStatus].label}".`,
      );
      setActiveRma(null);
      void fetchReturns();
      void fetchInventory();
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setRmaSaving(false);
    }
  }

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchInventory();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchInventory]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (tab === "products") void fetchProducts();
      if (tab === "orders") void fetchOrders();
      if (tab === "returns") void fetchReturns();
      if (tab === "verify") void fetchDocs();
      if (tab === "promotions") void fetchPromos();
    }, 0);
    return () => clearTimeout(t);
  }, [tab, fetchProducts, fetchOrders, fetchReturns, fetchDocs, fetchPromos]);

  const toggleProductActive = useCallback(
    async (prod: OpsProductRow, nextActive: boolean) => {
      try {
        const res = await fetch("/api/admin/operations/products", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ id: prod.id, isActive: nextActive }),
        });
        const json = (await res.json()) as { success: boolean; error?: string };
        if (!res.ok || !json.success) {
          toast.error(json.error ?? "Không thể cập nhật trạng thái bán.");
          return;
        }
        toast.success(
          nextActive
            ? `Đã bật hiển thị bán ${prod.sku}.`
            : `Đã tạm ẩn ${prod.sku} khỏi cửa hàng.`,
        );
        void fetchProducts();
        void fetchInventory();
      } catch {
        toast.error("Lỗi kết nối máy chủ.");
      }
    },
    [fetchProducts, fetchInventory],
  );

  async function confirmDeleteProduct() {
    if (!deletingProd) return;
    setDeleteBusy(true);
    try {
      const res = await fetch(
        `/api/admin/operations/products?id=${encodeURIComponent(deletingProd.id)}`,
        { method: "DELETE", credentials: "include" },
      );
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: { mode: "SOFT_DELETED" | "HARD_DELETED"; message: string };
      };
      if (!res.ok || !json.success) {
        toast.error(json.error ?? "Không thể xóa sản phẩm.");
        return;
      }
      if (json.data?.mode === "SOFT_DELETED") {
        toast.warning(json.data.message);
      } else {
        toast.success(json.data?.message ?? `Đã xóa ${deletingProd.sku}.`);
      }
      setDeletingProd(null);
      void fetchProducts();
      void fetchInventory();
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setDeleteBusy(false);
    }
  }

  function handleExportCsv(type: "products" | "orders") {
    window.open(`/api/admin/operations/export?type=${type}`, "_blank");
    toast.success(`Đang tải xuống CSV ${type === "products" ? "tồn kho" : "đơn hàng"}...`);
  }

  async function handleDownloadDoc(docCode: string) {
    try {
      const res = await fetch(
        `/api/documents/download?code=${encodeURIComponent(docCode)}`,
        { credentials: "include" },
      );
      if (!res.ok) {
        toast.error("Không thể tải tệp PDF.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${docCode}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(`Đã tải ${docCode}.pdf`);
    } catch {
      toast.error("Lỗi khi tải PDF.");
    }
  }

  // @tanstack/react-table columns for Products
  const productColumns = useMemo<ColumnDef<OpsProductRow>[]>(() => {
    const cols: ColumnDef<OpsProductRow>[] = [
      {
        id: "product",
        header: "Sản phẩm / SKU",
        cell: ({ row }) => {
          const p = row.original;
          return (
            <div className="flex min-w-[240px] items-center gap-3">
              <ProductImage
                src={p.imageUrl}
                alt={p.name}
                categoryCode={p.categoryCode}
                className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 bg-white object-cover"
              />
              <div className="min-w-0">
                <p className="line-clamp-1 font-semibold text-[#0F172A]" title={p.name}>
                  {p.name}
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                    {p.brand}
                  </span>
                  <CopyableCode code={p.sku} variant="sku" />
                </div>
              </div>
            </div>
          );
        },
      },
      {
        id: "specs",
        header: "Thông số (Specs)",
        cell: ({ row }) => {
          const p = row.original;
          const chips = extractSpecChips(p.specs ?? {});
          const allEntries = Object.entries(p.specs ?? {});
          return (
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <div className="flex max-w-[220px] flex-wrap gap-1 cursor-help">
                  {chips.length > 0 ? (
                    chips.map((c, idx) => (
                      <span
                        key={`${p.id}-c-${idx}`}
                        className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10.5px] font-medium text-slate-700"
                      >
                        {c}
                      </span>
                    ))
                  ) : (
                    <span className="text-[11px] text-slate-400">Chưa có specs</span>
                  )}
                </div>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content
                  sideOffset={6}
                  className="z-50 max-w-xs rounded-xl border border-slate-700 bg-[#0F172A] p-3 text-[11px] text-slate-100 shadow-xl"
                >
                  <p className="mb-1 font-bold text-rose-300">JSON specs ({p.categoryCode})</p>
                  <div className="space-y-0.5">
                    {allEntries.map(([k, v]) => (
                      <p key={k} className="tabular-nums">
                        <span className="text-slate-400">{k}:</span>{" "}
                        {Array.isArray(v) ? v.join(", ") : String(v)}
                      </p>
                    ))}
                  </div>
                  <Tooltip.Arrow className="fill-[#0F172A]" />
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>
          );
        },
      },
      {
        id: "price",
        header: () => <span className="block text-right">Giá bán / Gốc</span>,
        cell: ({ row }) => {
          const p = row.original;
          return (
            <div className="text-right tabular-nums">
              <p className="font-bold text-[#0F172A]">{formatVnd(p.price)}</p>
              {p.originalPrice > p.price && (
                <p className="text-[10.5px] text-slate-400 line-through">
                  {formatVnd(p.originalPrice)}
                </p>
              )}
            </div>
          );
        },
      },
    ];

    if (isAdmin) {
      cols.push({
        id: "cost",
        header: () => <span className="block text-right text-rose-600">Giá vốn / Lãi gộp</span>,
        cell: ({ row }) => {
          const p = row.original;
          const profit = p.estimatedProfit ?? 0;
          return (
            <div className="text-right tabular-nums">
              <p className="font-semibold text-slate-700">
                {p.costPrice !== undefined ? formatVnd(p.costPrice) : "—"}
              </p>
              <p className="text-[10.5px] font-bold text-emerald-700">+{formatVnd(profit)}</p>
            </div>
          );
        },
      });
    }

    cols.push(
      {
        id: "stock",
        header: "Tồn kho",
        cell: ({ row }) => {
          const p = row.original;
          const tier = getStockTier(p.stock);
          return (
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold tabular-nums ${tier.badge}`}
              >
                {p.stock} · {tier.label}
              </span>
              <QuickRestockPopover
                productId={p.id}
                sku={p.sku}
                productName={p.name}
                currentStock={p.stock}
                onSuccess={() => {
                  void fetchProducts();
                  void fetchInventory();
                }}
              />
            </div>
          );
        },
      },
      {
        id: "active",
        header: "Hiển thị",
        cell: ({ row }) => {
          const p = row.original;
          return (
            <div className="flex items-center gap-2">
              <Switch.Root
                checked={p.isActive}
                onCheckedChange={(checked) => void toggleProductActive(p, checked)}
                aria-label={`Bật/tắt bán ${p.sku}`}
                className="relative h-5 w-9 cursor-pointer rounded-full bg-slate-300 transition-colors data-[state=checked]:bg-emerald-500"
              >
                <Switch.Thumb className="block h-4 w-4 translate-x-0.5 rounded-full bg-white shadow-xs transition-transform data-[state=checked]:translate-x-[18px]" />
              </Switch.Root>
              <span className="text-[10.5px] font-medium text-slate-600">
                {p.isActive ? "Đang bán" : "Tạm ẩn"}
              </span>
            </div>
          );
        },
      },
      {
        id: "actions",
        header: () => <span className="block text-right">Thao tác</span>,
        cell: ({ row }) => {
          const p = row.original;
          return (
            <div className="flex items-center justify-end gap-1">
              <button
                type="button"
                title="Sửa thông tin & specs"
                onClick={() => {
                  setEditingProd(p);
                  setDrawerOpen(true);
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <Link
                href={`/products/${p.slug}`}
                target="_blank"
                title="Xem trên trang bán hàng"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-100"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              {isAdmin && (
                <button
                  type="button"
                  title="Xóa sản phẩm (Chỉ Admin)"
                  onClick={() => setDeletingProd(p)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 text-[#E11D48] hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          );
        },
      },
    );

    return cols;
  }, [isAdmin, fetchInventory, fetchProducts, toggleProductActive]);

  const productTable = useReactTable({
    data: products,
    columns: productColumns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: prodTotalPages,
  });

  // @tanstack/react-table columns for Orders
  const orderColumns = useMemo<ColumnDef<OpsOrderRow>[]>(
    () => [
      {
        id: "orderCode",
        header: "Mã đơn hàng",
        cell: ({ row }) => (
          <div className="whitespace-nowrap">
            <CopyableCode code={row.original.orderCode} variant="order" />
          </div>
        ),
      },
      {
        id: "createdAt",
        header: "Ngày đặt",
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-[11.5px] text-slate-600 tabular-nums">
            {new Date(row.original.createdAt).toLocaleString("vi-VN", {
              dateStyle: "short",
              timeStyle: "short",
            })}
          </span>
        ),
      },
      {
        id: "customer",
        header: "Khách hàng",
        cell: ({ row }) => (
          <div className="min-w-[140px]">
            <p className="font-semibold text-[#0F172A]">{row.original.customerName}</p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {row.original.customerPhone || row.original.province}
            </p>
          </div>
        ),
      },
      {
        id: "summary",
        header: "Tóm tắt SP",
        cell: ({ row }) => (
          <div className="whitespace-nowrap text-[11.5px] text-slate-700">
            <span className="font-semibold tabular-nums">{row.original.itemCount}</span> linh kiện
            {row.original.isBuildPc && (
              <span className="ml-1.5 rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-[#E11D48]">
                Build PC
              </span>
            )}
          </div>
        ),
      },
      {
        id: "total",
        header: () => <span className="block text-right">Tổng tiền</span>,
        cell: ({ row }) => (
          <span className="block text-right font-mono font-semibold text-[#0F172A] tabular-nums">
            {formatVnd(row.original.totalAmount)}
          </span>
        ),
      },
      {
        id: "payment",
        header: "Thanh toán",
        cell: ({ row }) => {
          const m = row.original.paymentMethod;
          const st = row.original.paymentStatus;
          if (!m || !st) return <span className="text-[11px] text-slate-400">—</span>;
          return (
            <div className="flex flex-col items-start gap-0.5 whitespace-nowrap">
              <span className="text-[11px] font-bold text-[#0F172A]">
                {PAYMENT_METHOD_LABEL[m]}
              </span>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${PAYMENT_STATUS_META[st].badge}`}
              >
                {PAYMENT_STATUS_META[st].label}
              </span>
            </div>
          );
        },
      },
      {
        id: "status",
        header: "Trạng thái",
        cell: ({ row }) => {
          const meta = ORDER_STATUS_META[row.original.status];
          return (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${meta.badge}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
              {meta.label}
            </span>
          );
        },
      },
      {
        id: "actions",
        header: () => <span className="block text-right">Thao tác</span>,
        cell: ({ row }) => (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setActiveOrderId(row.original.id)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11.5px] font-bold text-[#0F172A] transition-colors hover:border-[#E11D48] hover:text-[#E11D48]"
            >
              Chi tiết
            </button>
          </div>
        ),
      },
    ],
    [],
  );

  const orderTable = useReactTable({
    data: orders,
    columns: orderColumns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: ordTotalPages,
  });

  const tabs: Array<{ key: OpsTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: string }> = [
    { key: "overview", label: "Tổng quan việc cần làm", icon: LayoutDashboard },
    { key: "products", label: "Linh kiện & Specs", icon: Boxes },
    { key: "orders", label: "Duyệt Đơn hàng", icon: ClipboardList },
    {
      key: "returns",
      label: "Đổi / Trả (RMA)",
      icon: RotateCcw,
      badge:
        (inventory?.summary.pendingReturns ?? 0) > 0
          ? String(inventory?.summary.pendingReturns)
          : undefined,
    },
    { key: "verify", label: "Chứng từ PDF", icon: FileCheck2 },
    {
      key: "promotions",
      label: "Khuyến mãi & Voucher",
      icon: Tag,
      badge: isAdmin ? undefined : "Chỉ xem",
    },
  ];

  const orderStatusTabs: Array<{ key: string; label: string }> = [
    { key: "ALL", label: "Tất cả" },
    { key: "PENDING", label: "Chờ duyệt" },
    { key: "CONFIRMED", label: "Đã xác nhận" },
    { key: "SHIPPING", label: "Đang giao" },
    { key: "COMPLETED", label: "Hoàn thành" },
    { key: "CANCELLED", label: "Đã hủy" },
  ];

  return (
    <Tooltip.Provider delayDuration={180}>
      <div className="space-y-5">
        {/* Heading Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-5 py-4 ring-1 ring-slate-200/80">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#E11D48]">
              {isAdmin ? "Chế độ Giám sát Quản trị (ADMIN)" : "Cổng Nhân viên Vận hành (STAFF)"}
            </p>
            <h1 className="text-xl font-extrabold tracking-tight text-[#0F172A]">
              Cổng Vận hành Kho &amp; Đơn hàng
            </h1>
            <p className="text-xs text-slate-500">
              Xin chào <b>{userName}</b> — Đồng bộ mã đơn <b className="font-mono tabular-nums">TFO-...</b>,
              mã linh kiện <b className="font-mono">SKU</b> &amp; chứng từ số <b className="font-mono">QT-/INV-/RMA-</b>.
            </p>
          </div>
          {tab === "products" && (
            <button
              type="button"
              onClick={() => {
                setEditingProd(null);
                setDrawerOpen(true);
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#E11D48] px-4 text-xs font-bold text-white shadow-xs transition-all hover:bg-[#BE123C] active:scale-95"
            >
              <Plus className="h-4 w-4" />
              Thêm linh kiện
            </button>
          )}
        </div>

        {/* Architectural Underline Top Tabs (Precision Console) */}
        <div className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-2 pt-1.5 rounded-[6px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => switchTab(t.key)}
                className={`relative flex shrink-0 items-center gap-2 px-3.5 py-2.5 text-[12.5px] font-semibold transition-colors ${
                  active ? "text-[#0F172A]" : "text-slate-500 hover:text-[#0F172A]"
                }`}
              >
                <Icon className={`relative z-10 h-4 w-4 ${active ? "text-[#E11D48]" : "opacity-75"}`} />
                <span className="relative z-10 whitespace-nowrap">{t.label}</span>
                {t.badge && (
                  <span
                    className={`relative z-10 rounded-[3px] px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                      active
                        ? "bg-rose-50 text-[#E11D48]"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {t.badge}
                  </span>
                )}
                {active && (
                  <motion.span
                    layoutId="opsMainTabPill"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute right-0 bottom-0 left-0 h-[2px] bg-[#E11D48]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* ==================== TAB 1: OVERVIEW ==================== */}
        {tab === "overview" && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-5"
          >
            {/* 4 Clickable SaaS KPI Cards (hộp icon mềm + hover lift + phân màu ngữ nghĩa chuẩn) */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              <button
                type="button"
                onClick={() => {
                  setOrdStatus("PENDING");
                  setOrdPage(1);
                  switchTab("orders");
                }}
                className="group flex items-start justify-between gap-3 rounded-2xl bg-white p-5 text-left ring-1 ring-amber-200/80 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
              >
                <div>
                  <p className="text-xs font-semibold text-slate-600">Đơn chờ duyệt</p>
                  <p className="mt-1.5 font-mono text-[28px] leading-tight font-bold tracking-tight text-amber-700 tabular-nums">
                    {inventory?.summary.pendingOrders ?? "—"}
                  </p>
                  <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-amber-700 group-hover:underline">
                    Xử lý ngay <ArrowRight className="h-3.5 w-3.5" />
                  </p>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200">
                  <ClipboardList className="h-5 w-5" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setProdStockStatus("low");
                  setProdPage(1);
                  switchTab("products");
                }}
                className={`group flex items-start justify-between gap-3 rounded-2xl bg-white p-5 text-left ring-1 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${
                  (inventory?.summary.outOfStock ?? 0) > 0
                    ? "ring-rose-200/80"
                    : "ring-slate-200/80"
                }`}
              >
                <div>
                  <p className="text-xs font-semibold text-slate-600">Linh kiện sắp hết (≤10)</p>
                  <p className="mt-1.5 font-mono text-[28px] leading-tight font-bold tracking-tight text-[#0F172A] tabular-nums">
                    {inventory?.summary.lowStockCount ?? "—"}
                  </p>
                  {(inventory?.summary.outOfStock ?? 0) > 0 ? (
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-rose-600 group-hover:underline">
                      {inventory?.summary.outOfStock ?? 0} hết hàng <ArrowRight className="h-3.5 w-3.5" />
                    </p>
                  ) : (
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 group-hover:underline">
                      0 hết hàng · Ổn định <ArrowRight className="h-3.5 w-3.5" />
                    </p>
                  )}
                </div>
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${
                    (inventory?.summary.outOfStock ?? 0) > 0
                      ? "bg-rose-50 text-rose-600 ring-rose-200"
                      : "bg-orange-50 text-orange-700 ring-orange-200"
                  }`}
                >
                  <AlertTriangle className="h-5 w-5" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setProdStockStatus("all");
                  setProdPage(1);
                  switchTab("products");
                }}
                className="group flex items-start justify-between gap-3 rounded-2xl bg-white p-5 text-left ring-1 ring-slate-200/80 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
              >
                <div>
                  <p className="text-xs font-semibold text-slate-600">Tổng sản phẩm đang bán</p>
                  <p className="mt-1.5 font-mono text-[28px] leading-tight font-bold tracking-tight text-[#0F172A] tabular-nums">
                    {inventory?.summary.totalProducts ?? "—"}
                  </p>
                  <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-slate-600 group-hover:underline">
                    Quản lý catalog <ArrowRight className="h-3.5 w-3.5" />
                  </p>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-200">
                  <Boxes className="h-5 w-5" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => switchTab("verify")}
                className="group flex items-start justify-between gap-3 rounded-2xl bg-white p-5 text-left ring-1 ring-slate-200/80 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
              >
                <div>
                  <p className="text-xs font-semibold text-slate-600">Chứng từ PDF phát hành</p>
                  <p className="mt-1.5 font-mono text-[28px] leading-tight font-bold tracking-tight text-[#0F172A] tabular-nums">
                    {inventory?.summary.issuedDocsCount ?? "—"}
                  </p>
                  <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 group-hover:underline">
                    Tra cứu &amp; kiểm tra <ArrowRight className="h-3.5 w-3.5" />
                  </p>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                  <FileCheck2 className="h-5 w-5" />
                </span>
              </button>
            </div>

            {(inventory?.summary.pendingReturns ?? 0) > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-5 py-3 text-xs ring-1 ring-violet-200/80">
                <span className="flex items-center gap-2 font-semibold text-[#0F172A]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-50 text-violet-700 ring-1 ring-violet-200">
                    <RotateCcw className="h-4 w-4" />
                  </span>
                  Hiện có{" "}
                  <strong className="font-mono text-violet-700 tabular-nums">
                    {inventory?.summary.pendingReturns}
                  </strong>{" "}
                  yêu cầu Đổi / Trả &amp; Hoàn tiền (RMA) đang chờ duyệt.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setRmaStatus("PENDING");
                    switchTab("returns");
                  }}
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-violet-600 px-3.5 font-bold text-white transition-colors hover:bg-violet-700"
                >
                  Xử lý RMA <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* 2 Parallel Lists */}
            <div className="grid gap-4 lg:grid-cols-2">
              {/* Left: Top 5 Lowest Stock */}
              <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/80">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-[#E11D48]" />
                    <h2 className="text-sm font-bold text-[#0F172A]">Top 5 linh kiện sắp hết nhất</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProdStockStatus("low");
                      switchTab("products");
                    }}
                    className="text-[11.5px] font-semibold text-[#E11D48] hover:underline"
                  >
                    Xem tất cả
                  </button>
                </div>
                {invLoading ? (
                  <div className="space-y-2 p-4">
                    {[1, 2, 3].map((k) => (
                      <div key={k} className="h-12 animate-pulse rounded-lg bg-slate-100" />
                    ))}
                  </div>
                ) : !inventory || (inventory.lowStockItems ?? []).length === 0 ? (
                  <div className="flex flex-col items-center gap-1 px-4 py-10 text-center text-xs text-slate-500">
                    <CheckCircle2 className="h-7 w-7 text-emerald-500" />
                    <p className="font-semibold text-[#0F172A]">Kho hàng dồi dào</p>
                    <p>Không có linh kiện nào dưới ngưỡng cảnh báo (≤10).</p>
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {(inventory.lowStockItems ?? []).slice(0, 5).map((item) => {
                      const tier = getStockTier(item.stock);
                      return (
                        <li
                          key={item.id}
                          className="flex items-center gap-3.5 px-4 py-3 text-[13px] transition-colors hover:bg-slate-50/70"
                        >
                          <ProductImage
                            src={item.imageUrl}
                            alt={item.name}
                            categoryCode={item.categoryCode}
                            className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold text-[#0F172A]">{item.name}</p>
                            <div className="mt-1 flex flex-wrap items-center gap-2">
                              <CopyableCode code={item.sku} variant="sku" />
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${tier.badge}`}
                              >
                                {item.stock} · {tier.label}
                              </span>
                            </div>
                          </div>
                          <QuickRestockPopover
                            productId={item.id}
                            sku={item.sku}
                            productName={item.name}
                            currentStock={item.stock}
                            onSuccess={() => {
                              void fetchInventory();
                            }}
                          />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Right: 5 Newest Pending Orders */}
              <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/80">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <ClipboardList className="h-4 w-4 text-amber-600" />
                    <h2 className="text-sm font-bold text-[#0F172A]">5 đơn chờ duyệt mới nhất</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOrdStatus("PENDING");
                      switchTab("orders");
                    }}
                    className="text-[11.5px] font-semibold text-[#E11D48] hover:underline"
                  >
                    Xem tất cả
                  </button>
                </div>
                {invLoading ? (
                  <div className="space-y-2 p-4">
                    {[1, 2, 3].map((k) => (
                      <div key={k} className="h-12 animate-pulse rounded-lg bg-slate-100" />
                    ))}
                  </div>
                ) : !inventory || (inventory.recentPendingOrders ?? []).length === 0 ? (
                  <div className="flex flex-col items-center gap-1 px-4 py-10 text-center text-xs text-slate-500">
                    <CheckCircle2 className="h-7 w-7 text-emerald-500" />
                    <p className="font-semibold text-[#0F172A]">Đã duyệt hết đơn chờ</p>
                    <p>Hiện không còn đơn hàng ở trạng thái Chờ duyệt.</p>
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {(inventory.recentPendingOrders ?? []).map((ord) => (
                      <li
                        key={ord.id}
                        className="flex items-center justify-between gap-3 px-4 py-3 text-[13px] transition-colors hover:bg-slate-50/70"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <CopyableCode code={ord.orderCode} variant="order" />
                            <span className="truncate font-semibold text-[#0F172A]">
                              {ord.customerName}
                            </span>
                          </div>
                          <p className="text-[11.5px] text-slate-500 tabular-nums">
                            <b className="text-[#0F172A]">{formatVnd(ord.totalAmount)}</b> ·{" "}
                            {new Date(ord.createdAt).toLocaleString("vi-VN", {
                              dateStyle: "short",
                              timeStyle: "short",
                            })}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveOrderId(ord.id)}
                          className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg bg-[#E11D48] px-3.5 text-xs font-semibold text-white transition-all hover:bg-[#BE123C] active:scale-95"
                        >
                          Xử lý
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* ==================== TAB 2: PRODUCTS & SPECS ==================== */}
        {tab === "products" && (
          <div className="space-y-4">
            {/* Multi-layer Filter Bar */}
            <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-white p-3.5 ring-1 ring-slate-200/80">
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  value={prodQ}
                  onChange={(e) => {
                    setProdQ(e.target.value);
                    setProdPage(1);
                  }}
                  placeholder="Tìm theo tên sản phẩm, mã SKU hoặc hãng..."
                  className="h-9 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] pr-3 pl-8 text-xs outline-none focus:border-[#E11D48] focus:bg-white"
                />
              </div>

              <select
                value={prodCat}
                onChange={(e) => {
                  setProdCat(e.target.value);
                  setProdPage(1);
                }}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium"
              >
                <option value="ALL">11 Danh mục</option>
                {ALL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_META[c].shortLabel}
                  </option>
                ))}
              </select>

              <select
                value={prodBrand}
                onChange={(e) => {
                  setProdBrand(e.target.value);
                  setProdPage(1);
                }}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium"
              >
                <option value="ALL">Tất cả hãng</option>
                {brands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>

              <select
                value={prodStockStatus}
                onChange={(e) => {
                  setProdStockStatus(e.target.value);
                  setProdPage(1);
                }}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium"
              >
                <option value="all">Mọi trạng thái kho</option>
                <option value="in">Còn hàng (&gt;10)</option>
                <option value="low">Sắp hết (1–10)</option>
                <option value="out">Hết hàng (0)</option>
                <option value="hidden">Đang tạm ẩn</option>
              </select>

              <select
                value={prodSort}
                onChange={(e) => {
                  setProdSort(e.target.value);
                  setProdPage(1);
                }}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium"
              >
                <option value="stock_asc">Tồn kho thấp nhất</option>
                <option value="price_asc">Giá tăng dần</option>
                <option value="price_desc">Giá giảm dần</option>
                <option value="newest">Mới nhất</option>
              </select>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleExportCsv("products")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-[#0F172A] hover:bg-slate-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  Xuất CSV
                </button>
              )}
            </div>

            {/* TanStack Table */}
            <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/80">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[960px] text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    {productTable.getHeaderGroups().map((hg) => (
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
                    {prodLoading ? (
                      <tr>
                        <td colSpan={productColumns.length} className="px-4 py-12 text-center text-slate-400">
                          Đang tải danh sách linh kiện...
                        </td>
                      </tr>
                    ) : products.length === 0 ? (
                      <tr>
                        <td colSpan={productColumns.length} className="px-4 py-12 text-center text-slate-500">
                          Không tìm thấy sản phẩm nào khớp bộ lọc.
                        </td>
                      </tr>
                    ) : (
                      productTable.getRowModel().rows.map((row) => (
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

              {/* Pagination */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-[#F8FAFC] px-4 py-2.5 text-xs text-slate-600">
                <span className="tabular-nums">
                  Hiển thị <b>{products.length}</b> / <b>{prodTotal}</b> sản phẩm · Trang{" "}
                  <b>{prodPage}</b>/{prodTotalPages}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={prodPage <= 1}
                    onClick={() => setProdPage((p) => Math.max(1, p - 1))}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 font-semibold disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" /> Trước
                  </button>
                  <button
                    type="button"
                    disabled={prodPage >= prodTotalPages}
                    onClick={() => setProdPage((p) => Math.min(prodTotalPages, p + 1))}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 font-semibold disabled:opacity-40"
                  >
                    Sau <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 3: ORDERS ==================== */}
        {tab === "orders" && (
          <div className="space-y-4">
            {/* Sliding Status Tabs */}
            <div className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-2 pt-2 rounded-t-2xl ring-1 ring-slate-200/80 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {orderStatusTabs.map((st) => {
                const active = ordStatus === st.key;
                const count = ordCounts[st.key] ?? 0;
                return (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => {
                      setOrdStatus(st.key);
                      setOrdPage(1);
                    }}
                    className={`relative shrink-0 px-3.5 pb-2.5 pt-1.5 text-xs font-semibold transition-colors ${
                      active ? "text-[#E11D48]" : "text-slate-600 hover:text-[#0F172A]"
                    }`}
                  >
                    <span className="flex items-center gap-1.5 whitespace-nowrap">
                      {st.label}
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                          active
                            ? "bg-rose-50 text-[#E11D48]"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {count}
                      </span>
                    </span>
                    {active && (
                      <motion.span
                        layoutId="orderStatusIndicator"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute right-0 bottom-0 left-0 h-0.5 bg-[#E11D48]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Search & Filter Bar */}
            <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-white p-3.5 ring-1 ring-slate-200/80">
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  value={ordQ}
                  onChange={(e) => {
                    setOrdQ(e.target.value);
                    setOrdPage(1);
                  }}
                  placeholder="Tìm mã đơn TFO-..., tên khách hàng hoặc SĐT..."
                  className="h-9 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] pr-3 pl-8 text-xs outline-none focus:border-[#E11D48] focus:bg-white"
                />
              </div>

              <select
                value={ordPayment}
                onChange={(e) => {
                  setOrdPayment(e.target.value);
                  setOrdPage(1);
                }}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium"
              >
                <option value="ALL">Mọi thanh toán</option>
                <option value="VNPAY">VNPay</option>
                <option value="INSTALLMENT">Trả góp</option>
                <option value="COD">COD</option>
              </select>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleExportCsv("orders")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-[#0F172A] hover:bg-slate-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  Xuất CSV
                </button>
              )}
            </div>

            {/* TanStack Orders Table */}
            <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/80">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[920px] text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    {orderTable.getHeaderGroups().map((hg) => (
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
                    {ordLoading ? (
                      <tr>
                        <td colSpan={orderColumns.length} className="px-4 py-12 text-center text-slate-400">
                          Đang tải danh sách đơn hàng...
                        </td>
                      </tr>
                    ) : orders.length === 0 ? (
                      <tr>
                        <td colSpan={orderColumns.length} className="px-4 py-12 text-center text-slate-500">
                          Không tìm thấy đơn hàng nào khớp bộ lọc.
                        </td>
                      </tr>
                    ) : (
                      orderTable.getRowModel().rows.map((row) => (
                        <tr
                          key={row.id}
                          onClick={() => setActiveOrderId(row.original.id)}
                          className="cursor-pointer transition-colors hover:bg-slate-50/80"
                        >
                          {row.getVisibleCells().map((cell) => (
                            <td
                              key={cell.id}
                              onClick={
                                cell.column.id === "orderCode" || cell.column.id === "actions"
                                  ? (e) => e.stopPropagation()
                                  : undefined
                              }
                              className="px-4 py-3 align-middle"
                            >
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
                  Hiển thị <b>{orders.length}</b> / <b>{ordTotal}</b> đơn hàng · Trang{" "}
                  <b>{ordPage}</b>/{ordTotalPages}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={ordPage <= 1}
                    onClick={() => setOrdPage((p) => Math.max(1, p - 1))}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 font-semibold disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" /> Trước
                  </button>
                  <button
                    type="button"
                    disabled={ordPage >= ordTotalPages}
                    onClick={() => setOrdPage((p) => Math.min(ordTotalPages, p + 1))}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 font-semibold disabled:opacity-40"
                  >
                    Sau <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 3.5: RETURNS / RMA ==================== */}
        {tab === "returns" && (
          <div className="space-y-4">
            {/* Status filter pills */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-3.5 ring-1 ring-slate-200/80">
              <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {(
                  [
                    { key: "ALL", label: "Tất cả" },
                    { key: "PENDING", label: "Chờ duyệt" },
                    { key: "INSPECTING", label: "Đang kiểm tra" },
                    { key: "APPROVED", label: "Đã chấp nhận" },
                    { key: "COMPLETED", label: "Hoàn tất" },
                    { key: "REJECTED", label: "Từ chối" },
                  ] as const
                ).map((st) => {
                  const active = rmaStatus === st.key;
                  return (
                    <button
                      key={st.key}
                      type="button"
                      onClick={() => setRmaStatus(st.key)}
                      className={`relative inline-flex shrink-0 items-center gap-1.5 border-b-2 px-2.5 py-2 text-xs font-semibold transition-colors ${
                        active
                          ? "border-[#E11D48] text-[#0F172A]"
                          : "border-transparent text-slate-500 hover:text-[#0F172A]"
                      }`}
                    >
                      <span>{st.label}</span>
                      <span
                        className={`rounded-[3px] px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                          active ? "bg-rose-50 text-[#E11D48]" : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {rmaCounts[st.key] ?? 0}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  value={rmaQ}
                  onChange={(e) => setRmaQ(e.target.value)}
                  placeholder="Tìm mã RMA-..., TFO-..., SKU hoặc khách..."
                  className="h-9 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] pr-3 pl-8 text-xs outline-none focus:border-[#E11D48] focus:bg-white"
                />
              </div>
            </div>

            {/* RMA Table */}
            <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/80">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[960px] text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Mã RMA / Đơn</th>
                      <th className="px-4 py-3">Khách hàng</th>
                      <th className="px-4 py-3">Sản phẩm / SKU</th>
                      <th className="px-4 py-3">Hình thức &amp; Lý do</th>
                      <th className="px-4 py-3 text-right">Hoàn tiền</th>
                      <th className="px-4 py-3">Trạng thái</th>
                      <th className="px-4 py-3 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rmaLoading ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                          Đang tải danh sách yêu cầu Đổi / Trả...
                        </td>
                      </tr>
                    ) : returnsList.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                          Không tìm thấy yêu cầu Đổi / Trả nào khớp bộ lọc.
                        </td>
                      </tr>
                    ) : (
                      returnsList.map((r) => {
                        const meta = RETURN_STATUS_META[r.status];
                        return (
                          <tr key={r.id} className="transition-colors hover:bg-slate-50/70">
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex flex-col items-start gap-1">
                                <CopyableCode code={r.rmaCode} variant="doc" />
                                <CopyableCode code={r.orderCode} variant="order" />
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-semibold text-[#0F172A]">{r.customerName}</p>
                              <p className="text-[11px] text-slate-500">{r.customerPhone || r.province}</p>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex min-w-[210px] items-center gap-2.5">
                                <ProductImage
                                  src={r.product.imageUrl}
                                  alt={r.product.name}
                                  categoryCode={r.product.categoryCode}
                                  className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 object-cover"
                                />
                                <div className="min-w-0">
                                  <p className="line-clamp-1 font-semibold text-[#0F172A]">
                                    {r.product.name}
                                  </p>
                                  <div className="mt-0.5 flex items-center gap-1.5">
                                    <CopyableCode code={r.product.sku} variant="sku" />
                                    <span className="font-mono text-[10.5px] font-bold text-slate-600 tabular-nums">
                                      ×{r.quantity}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-semibold text-[#0F172A]">
                                {RETURN_TYPE_LABEL[r.type]}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {RETURN_REASON_LABEL[r.reason]}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">
                              {r.type === "RETURN_REFUND" ? (
                                <span className="text-[#E11D48]">{formatVnd(r.refundAmount)}</span>
                              ) : (
                                <span className="text-slate-500">Đổi 1–1</span>
                              )}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex flex-col items-start gap-1">
                                <span
                                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.badge}`}
                                >
                                  <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                                  {meta.label}
                                </span>
                                {r.restocked && (
                                  <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                                    Đã hoàn kho
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => openRmaModal(r)}
                                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11.5px] font-bold text-[#0F172A] transition-colors hover:border-[#E11D48] hover:text-[#E11D48]"
                              >
                                Xử lý
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 4: VERIFY & RECENT DOCS ==================== */}
        {tab === "verify" && (
          <div className="space-y-5">
            <VerifyDocumentClient initialCode={verifySeedCode} />

            <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/80">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
                <div>
                  <h2 className="text-sm font-bold text-[#0F172A]">
                    Danh sách chứng từ phát hành gần đây
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Tìm kiếm theo mã chứng từ (<span className="font-mono">QT-/INV-/RMA-</span>) hoặc mã đơn hàng (<span className="font-mono">TFO-...</span>).
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={docsQ}
                    onChange={(e) => {
                      setDocsQ(e.target.value);
                      setDocsPage(1);
                    }}
                    placeholder="Lọc mã QT-/INV-/TFO-..."
                    className="h-8 w-44 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 text-xs outline-none focus:border-[#E11D48] focus:bg-white"
                  />
                  <select
                    value={docsType}
                    onChange={(e) => {
                      setDocsType(e.target.value);
                      setDocsPage(1);
                    }}
                    className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium"
                  >
                    <option value="ALL">Tất cả loại</option>
                    <option value="BUILD_QUOTE">Báo giá Build PC</option>
                    <option value="ORDER_INVOICE">Hóa đơn điện tử</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[740px] text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Mã chứng từ</th>
                      <th className="px-4 py-2.5">Loại</th>
                      <th className="px-4 py-2.5">Đơn / Build liên kết</th>
                      <th className="px-4 py-2.5">Ngày tạo</th>
                      <th className="px-4 py-2.5">Toàn vẹn</th>
                      <th className="px-4 py-2.5 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {docsLoading ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                          Đang tải chứng từ...
                        </td>
                      </tr>
                    ) : docs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                          Chưa có chứng từ phù hợp.
                        </td>
                      </tr>
                    ) : (
                      docs.map((d) => (
                        <tr key={d.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            <CopyableCode code={d.docCode} variant="doc" />
                          </td>
                          <td className="px-4 py-2.5">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                                d.docType === "ORDER_INVOICE"
                                  ? "bg-blue-50 text-blue-700"
                                  : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {d.docType === "ORDER_INVOICE" ? "Hóa đơn" : "Báo giá PC"}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            {d.linkedCode ? (
                              <CopyableCode
                                code={d.linkedCode}
                                variant={d.docType === "ORDER_INVOICE" ? "order" : "sku"}
                              />
                            ) : (
                              <span className="text-[11px] text-slate-400">{d.referenceId}</span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap text-slate-500 tabular-nums">
                            {new Date(d.createdAt).toLocaleString("vi-VN")}
                          </td>
                          <td className="px-4 py-2.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                                d.isAuthentic
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-rose-50 text-rose-700"
                              }`}
                            >
                              <ShieldCheck className="h-3 w-3" />
                              {d.isAuthentic ? "Hợp lệ" : "Sai lệch"}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setVerifySeedCode(d.docCode)}
                                className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] hover:border-emerald-400 hover:text-emerald-700"
                              >
                                Kiểm tra ngay
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDownloadDoc(d.docCode)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] hover:border-[#E11D48] hover:text-[#E11D48]"
                              >
                                <FileDown className="h-3 w-3" /> PDF
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 bg-[#F8FAFC] px-4 py-2 text-xs text-slate-600">
                <span className="tabular-nums">
                  Trang <b>{docsPage}</b>/{docsTotalPages}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={docsPage <= 1}
                    onClick={() => setDocsPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold disabled:opacity-40"
                  >
                    Trước
                  </button>
                  <button
                    type="button"
                    disabled={docsPage >= docsTotalPages}
                    onClick={() => setDocsPage((p) => Math.min(docsTotalPages, p + 1))}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold disabled:opacity-40"
                  >
                    Sau
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 5: READ-ONLY PROMOTIONS ==================== */}
        {tab === "promotions" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              <span className="flex items-center gap-2 font-semibold">
                <Eye className="h-4 w-4 text-amber-700" />
                Chế độ chỉ xem — Kế thừa từ Quản trị viên. Nhân viên dùng thông tin này để tư vấn khách hàng.
              </span>
              {isAdmin && (
                <Link
                  href="/admin/dashboard?tab=marketing"
                  className="rounded-lg bg-[#E11D48] px-3 py-1.5 text-[11px] font-bold text-white transition-all hover:bg-[#BE123C]"
                >
                  Chỉnh sửa bên trang Quản trị →
                </Link>
              )}
            </div>

            {promoLoading || !promos ? (
              <div className="h-64 animate-pulse rounded-2xl bg-white" />
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {/* Active Vouchers */}
                <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/80">
                  <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
                    <Tag className="h-4 w-4 text-[#E11D48]" />
                    <h2 className="text-sm font-bold text-[#0F172A]">
                      Mã Voucher đang hoạt động ({promos.vouchers.length})
                    </h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[460px] text-left text-xs">
                      <thead className="bg-slate-50 text-[10.5px] font-bold uppercase text-slate-500">
                        <tr>
                          <th className="px-4 py-2">Mã</th>
                          <th className="px-4 py-2">Mức giảm</th>
                          <th className="px-4 py-2">Đơn tối thiểu</th>
                          <th className="px-4 py-2 text-center">Còn lại</th>
                          <th className="px-4 py-2">Hạn dùng</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {promos.vouchers.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                              Chưa có Voucher đang hoạt động.
                            </td>
                          </tr>
                        ) : (
                          promos.vouchers.map((v) => (
                            <tr key={v.id}>
                              <td className="px-4 py-2.5">
                                <CopyableCode code={v.code} variant="sku" />
                                <p className="mt-0.5 text-[10px] text-slate-400">{v.categoryName}</p>
                              </td>
                              <td className="px-4 py-2.5 font-bold text-[#E11D48] tabular-nums">
                                {v.discountType === "PERCENT"
                                  ? `${v.discountValue}%`
                                  : formatVnd(v.discountValue)}
                              </td>
                              <td className="px-4 py-2.5 text-slate-600 tabular-nums">
                                {formatVnd(v.minOrderAmount)}
                              </td>
                              <td className="px-4 py-2.5 text-center font-bold tabular-nums">
                                {v.remainingUses}/{v.usageLimit}
                              </td>
                              <td className="px-4 py-2.5 whitespace-nowrap text-slate-500 tabular-nums">
                                {new Date(v.endAt).toLocaleDateString("vi-VN")}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Active Flash Sales & Campaigns */}
                <div className="space-y-4">
                  <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/80">
                    <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
                      <Zap className="h-4 w-4 text-amber-500" />
                      <h2 className="text-sm font-bold text-[#0F172A]">
                        Flash Sale đang chạy ({promos.flashSales.length})
                      </h2>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {promos.flashSales.length === 0 ? (
                        <p className="px-4 py-6 text-center text-xs text-slate-500">
                          Không có khung giờ Flash Sale nào đang chạy.
                        </p>
                      ) : (
                        promos.flashSales.map((fs) => (
                          <div key={fs.id} className="p-4 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-bold text-[#0F172A]">{fs.name}</p>
                              <span className="text-[10.5px] text-slate-500 tabular-nums">
                                Đến {new Date(fs.endAt).toLocaleDateString("vi-VN")}
                              </span>
                            </div>
                            <ul className="mt-2 space-y-1.5">
                              {fs.items.map((it) => (
                                <li
                                  key={it.id}
                                  className="flex items-center justify-between gap-2 rounded-lg bg-[#F8FAFC] px-2.5 py-1.5"
                                >
                                  <div className="min-w-0">
                                    <p className="truncate font-medium text-[#0F172A]">{it.name}</p>
                                    <span className="text-[10px] text-slate-500">{it.sku}</span>
                                  </div>
                                  <div className="text-right whitespace-nowrap tabular-nums">
                                    <p className="font-bold text-[#E11D48]">{formatVnd(it.salePrice)}</p>
                                    <p className="text-[10px] text-slate-500">
                                      Còn {it.remainingSlots}/{it.stockLimit} suất
                                    </p>
                                  </div>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/80">
                    <div className="border-b border-slate-100 px-4 py-3">
                      <h2 className="text-sm font-bold text-[#0F172A]">
                        Chiến dịch UTM đang hoạt động ({promos.campaigns.length})
                      </h2>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {promos.campaigns.length === 0 ? (
                        <p className="px-4 py-6 text-center text-xs text-slate-500">
                          Chưa có chiến dịch nào đang chạy.
                        </p>
                      ) : (
                        promos.campaigns.map((c) => (
                          <div key={c.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                            <div className="min-w-0">
                              <p className="font-bold text-[#0F172A]">{c.name}</p>
                              <p className="truncate text-[11px] text-slate-500">{c.description}</p>
                            </div>
                            <span className="shrink-0 rounded-full bg-rose-50 px-2.5 py-0.5 text-[10.5px] font-bold text-[#E11D48]">
                              {c.discountBadge}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Drawers */}
        <ProductFormDrawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          userRole={userRole}
          editing={editingProd}
          onSaved={() => {
            void fetchProducts();
            void fetchInventory();
          }}
        />

        <OrderDetailDrawer
          orderId={activeOrderId}
          userRole={userRole}
          onClose={() => setActiveOrderId(null)}
          onUpdated={() => {
            void fetchOrders();
            void fetchInventory();
          }}
        />

        {/* RMA Action Dialog */}
        <Dialog.Root
          open={Boolean(activeRma)}
          onOpenChange={(open) => {
            if (!open) setActiveRma(null);
          }}
        >
          <Dialog.Portal>
            <Dialog.Overlay className="no-print fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-xs" />
            <Dialog.Content className="no-print fixed top-1/2 left-1/2 z-[80] w-[94vw] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-5 shadow-2xl outline-none">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <Dialog.Title className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
                    <RotateCcw className="h-4 w-4 text-violet-600" />
                    Xử lý yêu cầu {activeRma?.rmaCode}
                  </Dialog.Title>
                  <Dialog.Description className="mt-0.5 text-xs text-slate-500">
                    Đơn hàng <strong className="font-mono">{activeRma?.orderCode}</strong> · Khách:{" "}
                    <strong>{activeRma?.customerName}</strong>
                  </Dialog.Description>
                </div>
                <Dialog.Close className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-[#0F172A]">
                  <X className="h-4 w-4" />
                </Dialog.Close>
              </div>

              {activeRma && (
                <form onSubmit={(e) => void saveRmaUpdate(e)} className="mt-4 space-y-3.5 text-xs">
                  <div className="flex items-center gap-3 rounded-xl bg-[#F8FAFC] p-3">
                    <ProductImage
                      src={activeRma.product.imageUrl}
                      alt={activeRma.product.name}
                      categoryCode={activeRma.product.categoryCode}
                      className="h-11 w-11 shrink-0 rounded-lg border border-slate-200 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold text-[#0F172A]">{activeRma.product.name}</p>
                      <p className="text-[11px] text-slate-500">
                        SKU: <span className="font-mono">{activeRma.product.sku}</span> · SL yêu cầu:{" "}
                        <strong className="font-mono">×{activeRma.quantity}</strong> · Tồn hiện tại:{" "}
                        <strong className="font-mono">{activeRma.product.stock}</strong>
                      </p>
                    </div>
                  </div>

                  {activeRma.customerNote && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <p className="font-bold text-slate-600">Ghi chú từ khách hàng</p>
                      <p className="mt-1 text-[#0F172A]">{activeRma.customerNote}</p>
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block font-semibold text-slate-600">
                      Cập nhật trạng thái xử lý
                    </label>
                    <select
                      value={rmaNextStatus}
                      onChange={(e) => setRmaNextStatus(e.target.value as ReturnStatusKey)}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-semibold outline-none focus:border-[#E11D48]"
                    >
                      {(isAdmin
                        ? (["PENDING", "INSPECTING", "APPROVED", "COMPLETED", "REJECTED"] as ReturnStatusKey[])
                        : Array.from(
                            new Set<ReturnStatusKey>([
                              activeRma.status,
                              ...(RETURN_ALLOWED_TRANSITIONS[activeRma.status] ?? []),
                            ]),
                          )
                      ).map((st) => (
                        <option key={st} value={st}>
                          {RETURN_STATUS_META[st].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {(rmaNextStatus === "APPROVED" || rmaNextStatus === "COMPLETED") && (
                    <label
                      className={`flex items-start gap-2.5 rounded-xl border p-3 ${
                        activeRma.restocked
                          ? "border-emerald-200 bg-emerald-50/70 opacity-80"
                          : "cursor-pointer border-slate-200 bg-[#F8FAFC] hover:border-emerald-300"
                      }`}
                    >
                      <input
                        type="checkbox"
                        disabled={activeRma.restocked}
                        checked={activeRma.restocked || rmaRestock}
                        onChange={(e) => setRmaRestock(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-emerald-600"
                      />
                      <span>
                        <strong className="block text-[#0F172A]">
                          {activeRma.restocked
                            ? `Đã hoàn kho +${activeRma.quantity} (${activeRma.product.sku})`
                            : `Cộng lại tồn kho (+${activeRma.quantity}) cho ${activeRma.product.sku}`}
                        </strong>
                        <span className="text-[11px] text-slate-500">
                          Chỉ tick khi linh kiện thu hồi còn nguyên vẹn / đạt chuẩn nhập lại kho.
                        </span>
                      </span>
                    </label>
                  )}

                  <div>
                    <label className="mb-1 block font-semibold text-slate-600">
                      Ghi chú phản hồi cho khách hàng (staffNote)
                    </label>
                    <textarea
                      rows={3}
                      value={rmaStaffNote}
                      onChange={(e) => setRmaStaffNote(e.target.value)}
                      placeholder="Nhập kết quả kiểm tra kỹ thuật, lịch hoàn tiền hoặc lý do từ chối..."
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 outline-none focus:border-[#E11D48] focus:bg-white"
                    />
                  </div>

                  {activeRma.resolvedByName && (
                    <p className="text-[11px] text-slate-500">
                      Cập nhật gần nhất bởi <strong>{activeRma.resolvedByName}</strong>
                      {activeRma.resolvedAt
                        ? ` lúc ${new Date(activeRma.resolvedAt).toLocaleString("vi-VN")}`
                        : ""}
                    </p>
                  )}

                  <div className="flex justify-end gap-2 pt-2">
                    <Dialog.Close className="h-9 rounded-xl border border-slate-200 px-4 font-semibold text-slate-700 hover:bg-slate-50">
                      Đóng
                    </Dialog.Close>
                    <button
                      type="submit"
                      disabled={rmaSaving}
                      className="h-9 rounded-xl bg-[#E11D48] px-4 font-bold text-white hover:bg-[#BE123C] disabled:opacity-50"
                    >
                      {rmaSaving ? "Đang lưu..." : "Lưu cập nhật RMA"}
                    </button>
                  </div>
                </form>
              )}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>

        {/* Admin-Only Delete Product Dialog */}
        <Dialog.Root open={Boolean(deletingProd)} onOpenChange={(o) => !o && setDeletingProd(null)}>
          <Dialog.Portal>
            <Dialog.Overlay className="no-print fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-xs" />
            <Dialog.Content className="no-print fixed top-1/2 left-1/2 z-[80] w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-5 shadow-2xl outline-none">
              <Dialog.Title className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
                <Trash2 className="h-5 w-5 text-[#E11D48]" />
                Xóa sản phẩm {deletingProd?.sku}
              </Dialog.Title>
              <Dialog.Description className="mt-2 text-xs leading-relaxed text-slate-600">
                Nếu sản phẩm chưa phát sinh đơn hàng/cấu hình PC tham chiếu, hệ thống sẽ{" "}
                <b>xóa vĩnh viễn</b>. Ngược lại, để bảo vệ toàn vẹn CSDL MySQL, sản phẩm sẽ được{" "}
                <b>chuyển sang Tạm ẩn (Soft Delete)</b> an toàn.
              </Dialog.Description>
              <div className="mt-4 flex justify-end gap-2">
                <Dialog.Close className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                  Hủy
                </Dialog.Close>
                <button
                  type="button"
                  disabled={deleteBusy}
                  onClick={() => void confirmDeleteProduct()}
                  className="h-9 rounded-lg bg-[#E11D48] px-4 text-xs font-bold text-white hover:bg-[#BE123C] disabled:opacity-50"
                >
                  {deleteBusy ? "Đang xử lý..." : "Xác nhận xóa"}
                </button>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    </Tooltip.Provider>
  );
}
