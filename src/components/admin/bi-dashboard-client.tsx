"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { EChartsOption } from "echarts";
import {
  AlertTriangle,
  BarChart3,
  Copy,
  Database,
  Mail,
  Megaphone,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  TrendingUp,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { UserManagementPanel } from "@/components/admin/user-management-panel";
import type { GeoProvincePoint } from "@/components/admin/vietnam-geo-map";
import { formatVnd } from "@/lib/security";

// Bắt buộc dynamic(..., { ssr: false }) cho Apache ECharts & Leaflet
const DynamicECharts = dynamic(() => import("@/components/admin/echarts-box"), {
  ssr: false,
  loading: () => <div className="h-[320px] animate-pulse rounded-xl bg-slate-100" />,
});

const DynamicVietnamMap = dynamic(() => import("@/components/admin/vietnam-geo-map"), {
  ssr: false,
  loading: () => <div className="h-[320px] animate-pulse rounded-xl bg-slate-100" />,
});

interface OverviewData {
  kpis: {
    totalRevenue: number;
    netProfit: number;
    netMarginPct: number;
    validOrders: number;
    cancelledOrders: number;
    buildConversionPct: number;
    buildStarts: number;
    purchases: number;
    securityAlertCount: number;
    lockedUsers: number;
    pendingReturns?: number;
    completedReturns?: number;
    totalRefunded?: number;
    returnRatePct?: number;
  };
}

interface NetworkData {
  nodes: Array<{ id: string; name: string; sku: string; category: string; count: number }>;
  links: Array<{ source: string; target: string; value: number }>;
}

interface ProfitData {
  categories: Array<{
    categoryCode: string;
    categoryName: string;
    revenue: number;
    cost: number;
    profit: number;
    marginPct: number;
    units: number;
  }>;
}

interface FunnelData {
  funnel: Array<{ step: string; count: number }>;
  utmPerformance: Array<{ utmSource: string; views: number; builds: number; purchases: number; conversionPct: number }>;
  devices: Array<{ name: string; value: number }>;
}

interface TimeseriesGeoData {
  timeseries: Array<{ period: string; revenue: number; orders: number }>;
  geo: GeoProvincePoint[];
}

interface SecurityData {
  metrics: {
    failedPayments: number;
    totalPayments: number;
    paymentFailRatePct: number;
    vnpayChecksumErrors: number;
    failedLoginAccountsCount: number;
    cancelledSpikes: Array<{ utmSource: string; count: number }>;
    suspiciousClickFraudIps: Array<{ ipAddress: string; maxPerMinute: number }>;
  };
  lockedAccounts: Array<{ id: string; email: string; fullName: string; failedLoginAttempts: number; lockedUntil: string | null }>;
  auditLogs: Array<{ id: string; action: string; role: string | null; email: string | null; ipAddress: string | null; status: string; details: string | null; createdAt: string }>;
}

interface DataSummaryData {
  tableCounts: Array<{ table: string; description: string; count: number }>;
  dateRange: { from: string | null; to: string | null };
  orderStatusDistribution: Array<{ status: string; count: number; pct: number }>;
  utmDistribution: Array<{ utmSource: string; count: number; pct: number }>;
  categoryDistribution: Array<{ code: string; name: string; count: number; pct: number }>;
}

interface CampaignRow {
  id: string;
  slug: string;
  name: string;
  utmCampaign: string;
  discountBadge: string;
  endAt: string;
}

interface VoucherRow {
  id: string;
  code: string;
  discountType: string;
  discountValue: number;
  minOrderAmount: number;
  usageLimit: number;
  usedCount: number;
}

interface EmailLogRow {
  id: string;
  toEmail: string;
  emailType: string;
  subject: string;
  status: string;
  sentAt: string;
}

interface RemarketingSegmentRow {
  segment: "OFFICE" | "GAMING" | "WORKSTATION";
  label: string;
  headline: string;
  buildCount: number;
  userCount: number;
  sampleBuilds: string[];
}

const STEP_LABELS: Record<string, string> = {
  page_view: "Xem trang",
  product_view: "Xem SP",
  build_pc_start: "Mở Build PC",
  add_to_cart: "Thêm giỏ",
  begin_checkout: "Vào Checkout",
  purchase: "Mua hàng",
};

function parseBiTab(raw: string | null): "bi" | "users" | "marketing" | "summary" {
  if (raw === "users" || raw === "marketing" || raw === "summary") return raw;
  return "bi";
}

function renderAuditDetailsWithOrderLink(text: string | null) {
  if (!text) return null;
  const match = text.match(/TFO-[A-Z0-9-]+/i);
  if (!match) return text;
  const code = match[0].toUpperCase();
  const idx = text.indexOf(match[0]);
  return (
    <>
      {text.slice(0, idx)}
      <Link
        href={`/admin/operations?tab=orders&q=${encodeURIComponent(code)}`}
        className="font-bold text-[#E11D48] underline-offset-2 hover:underline tabular-nums"
      >
        {code}
      </Link>
      {text.slice(idx + match[0].length)}
    </>
  );
}

export function BiDashboardClient({
  adminName,
  currentAdminId,
}: {
  adminName: string;
  currentAdminId: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const tab = parseBiTab(tabParam);
  const [days, setDays] = useState("180");
  const [category, setCategory] = useState("ALL");
  const [utm, setUtm] = useState("ALL");
  const [loading, setLoading] = useState(false);

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [network, setNetwork] = useState<NetworkData | null>(null);
  const [profit, setProfit] = useState<ProfitData | null>(null);
  const [funnel, setFunnel] = useState<FunnelData | null>(null);
  const [tsGeo, setTsGeo] = useState<TimeseriesGeoData | null>(null);
  const [security, setSecurity] = useState<SecurityData | null>(null);
  const [summary, setSummary] = useState<DataSummaryData | null>(null);

  const [campaigns, setCampaigns] = useState<CampaignRow[]>([]);
  const [vouchers, setVouchers] = useState<VoucherRow[]>([]);
  const [emailLogs, setEmailLogs] = useState<EmailLogRow[]>([]);
  const [remarketingSegments, setRemarketingSegments] = useState<RemarketingSegmentRow[]>([]);
  const [remarketingVoucher, setRemarketingVoucher] = useState("");
  const [sendingSegment, setSendingSegment] = useState<string | null>(null);
  const [scanningCart, setScanningCart] = useState(false);

  // UTM Link Builder
  const [utmBuilderSlug, setUtmBuilderSlug] = useState("back-to-school-gaming-2026");
  const [utmBuilderSource, setUtmBuilderSource] = useState("tiktok");
  const [utmBuilderMedium, setUtmBuilderMedium] = useState("short_video");
  const [utmBuilderCampaign, setUtmBuilderCampaign] = useState("build_pc_viral");

  // New Voucher Form
  const [vCode, setVCode] = useState("");
  const [vValue, setVValue] = useState("10");

  const loadBiData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = `days=${encodeURIComponent(days)}&category=${encodeURIComponent(category)}&utm=${encodeURIComponent(utm)}`;
      const [ov, nw, pf, fn, tg, sc, sm] = await Promise.all([
        fetch(`/api/admin/bi/overview?${qs}`, { credentials: "include" }),
        fetch(`/api/admin/bi/network?${qs}`, { credentials: "include" }),
        fetch(`/api/admin/bi/profit?${qs}`, { credentials: "include" }),
        fetch(`/api/admin/bi/funnel?${qs}`, { credentials: "include" }),
        fetch(`/api/admin/bi/timeseries-geo?${qs}`, { credentials: "include" }),
        fetch(`/api/admin/bi/security`, { credentials: "include" }),
        fetch(`/api/admin/bi/data-summary`, { credentials: "include" }),
      ]);
      if (ov.ok) setOverview(((await ov.json()) as { data: OverviewData }).data);
      if (nw.ok) setNetwork(((await nw.json()) as { data: NetworkData }).data);
      if (pf.ok) setProfit(((await pf.json()) as { data: ProfitData }).data);
      if (fn.ok) setFunnel(((await fn.json()) as { data: FunnelData }).data);
      if (tg.ok) setTsGeo(((await tg.json()) as { data: TimeseriesGeoData }).data);
      if (sc.ok) setSecurity(((await sc.json()) as { data: SecurityData }).data);
      if (sm.ok) setSummary(((await sm.json()) as { data: DataSummaryData }).data);
    } finally {
      setLoading(false);
    }
  }, [days, category, utm]);

  const loadManagementData = useCallback(async () => {
    const [cRes, vRes, rRes] = await Promise.all([
      fetch("/api/admin/campaigns", { credentials: "include" }),
      fetch("/api/admin/vouchers", { credentials: "include" }),
      fetch("/api/admin/marketing/segment-remarketing", { credentials: "include" }),
    ]);
    if (cRes.ok) {
      const j = (await cRes.json()) as { data?: { campaigns: CampaignRow[]; emailLogs: EmailLogRow[] } };
      if (j.data) {
        setCampaigns(j.data.campaigns);
        setEmailLogs(j.data.emailLogs);
        if (j.data.campaigns[0]) setUtmBuilderSlug(j.data.campaigns[0].slug);
      }
    }
    if (vRes.ok) {
      const j = (await vRes.json()) as { data?: { vouchers: VoucherRow[] } };
      if (j.data) setVouchers(j.data.vouchers);
    }
    if (rRes.ok) {
      const j = (await rRes.json()) as {
        data?: { segments: RemarketingSegmentRow[]; defaultVoucherCode: string };
      };
      if (j.data) {
        setRemarketingSegments(j.data.segments);
        setRemarketingVoucher((prev) => prev || j.data!.defaultVoucherCode);
      }
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadBiData();
      void loadManagementData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadBiData, loadManagementData]);

  // Chart 1: Time-series Revenue & Orders
  const timeseriesOption = useMemo<EChartsOption>(() => {
    const rows = tsGeo?.timeseries ?? [];
    return {
      tooltip: { trigger: "axis" },
      legend: { data: ["Doanh thu (₫)", "Số đơn"], bottom: 0, textStyle: { fontSize: 11 } },
      grid: { left: 60, right: 48, top: 24, bottom: 48 },
      xAxis: { type: "category", data: rows.map((r) => r.period), axisLabel: { fontSize: 10 } },
      yAxis: [
        { type: "value", name: "VNĐ", axisLabel: { fontSize: 10, formatter: (v: number) => `${Math.round(v / 1_000_000)}M` } },
        { type: "value", name: "Đơn", axisLabel: { fontSize: 10 } },
      ],
      series: [
        {
          name: "Doanh thu (₫)",
          type: "line",
          smooth: true,
          areaStyle: { color: "rgba(225, 29, 72, 0.14)" },
          itemStyle: { color: "#e11d48" },
          data: rows.map((r) => Math.round(r.revenue)),
        },
        {
          name: "Số đơn",
          type: "bar",
          yAxisIndex: 1,
          itemStyle: { color: "#0f172a", borderRadius: [4, 4, 0, 0] },
          barMaxWidth: 22,
          data: rows.map((r) => r.orders),
        },
      ],
    };
  }, [tsGeo]);

  // Chart 2: Funnel & UTM (nhãn bên phải tránh tràn ở mũi nhọn đáy)
  const funnelOption = useMemo<EChartsOption>(() => {
    const rows = funnel?.funnel ?? [];
    return {
      tooltip: { trigger: "item", formatter: "{b}: {c} lượt" },
      series: [
        {
          type: "funnel",
          left: "4%",
          width: "58%",
          top: 16,
          bottom: 16,
          sort: "none",
          minSize: "14%",
          label: {
            show: true,
            position: "right",
            fontSize: 11,
            fontWeight: 600,
            color: "#0F172A",
            formatter: "{b}: {c}",
          },
          labelLine: {
            show: true,
            length: 14,
            lineStyle: { color: "#94A3B8", width: 1 },
          },
          data: rows.map((r, idx) => ({
            name: STEP_LABELS[r.step] ?? r.step,
            value: r.count,
            itemStyle: {
              color: ["#0f172a", "#1e293b", "#be123c", "#e11d48", "#f59e0b", "#10b981"][idx] ?? "#475569",
            },
          })),
        },
      ],
    };
  }, [funnel]);

  // Chart 3: Network Graph (Co-purchased Pairs)
  const networkOption = useMemo<EChartsOption>(() => {
    const nodes = network?.nodes ?? [];
    const links = network?.links ?? [];
    const palette = ["#e11d48", "#0f172a", "#10b981", "#f59e0b", "#2563eb", "#7c3aed", "#0891b2"];
    const cats = Array.from(new Set(nodes.map((n) => n.category)));
    return {
      tooltip: {
        formatter: (p: unknown) => {
          const item = p as {
            dataType?: string;
            data?: { source?: string; target?: string; value?: number; name?: string; sku?: string; category?: string };
          };
          if (item.dataType === "edge" && item.data) {
            return `<strong>Mua kèm ${item.data.value} lần</strong><br/>${item.data.source}<br/>↔ ${item.data.target}`;
          }
          return `<strong>${item.data?.name ?? ""}</strong>${item.data?.sku ? `<br/>SKU: <b>${item.data.sku}</b>` : ""}`;
        },
      },
      legend: { data: cats, bottom: 0, textStyle: { fontSize: 9 }, type: "scroll" },
      series: [
        {
          type: "graph",
          layout: "force",
          roam: true,
          draggable: true,
          categories: cats.map((c, idx) => ({ name: c, itemStyle: { color: palette[idx % palette.length] } })),
          force: { repulsion: 200, edgeLength: [55, 130] },
          label: { show: true, position: "right", fontSize: 9, color: "#0f172a" },
          data: nodes.map((n) => ({
            name: n.name,
            sku: n.sku,
            category: n.category,
            symbolSize: Math.min(34, Math.max(12, Math.round(n.count / 4))),
          })),
          links: links.map((l) => ({
            source: l.source,
            target: l.target,
            value: l.value,
            lineStyle: { width: Math.min(6, Math.max(1, Math.round(l.value / 10))), opacity: 0.65, curveness: 0.1 },
          })),
        },
      ],
    };
  }, [network]);

  // Chart 4: Profit Margin by Category (Cross-filter click -> category!)
  const profitOption = useMemo<EChartsOption>(() => {
    const rows = profit?.categories ?? [];
    return {
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
      legend: { data: ["Lợi nhuận (₫)", "Biên LN (%)"], bottom: 0, textStyle: { fontSize: 11 } },
      grid: { left: 55, right: 45, top: 20, bottom: 52 },
      xAxis: { type: "category", data: rows.map((r) => r.categoryCode), axisLabel: { fontSize: 10, rotate: 20 } },
      yAxis: [
        { type: "value", axisLabel: { fontSize: 10, formatter: (v: number) => `${Math.round(v / 1_000_000)}M` } },
        { type: "value", max: 40, axisLabel: { fontSize: 10, formatter: "{value}%" } },
      ],
      series: [
        {
          name: "Lợi nhuận (₫)",
          type: "bar",
          itemStyle: { color: "#10b981", borderRadius: [4, 4, 0, 0] },
          data: rows.map((r) => Math.round(r.profit)),
        },
        {
          name: "Biên LN (%)",
          type: "line",
          yAxisIndex: 1,
          itemStyle: { color: "#e11d48" },
          data: rows.map((r) => r.marginPct),
        },
      ],
    };
  }, [profit]);

  // Chart 5: UTM Conversion Bar
  const utmOption = useMemo<EChartsOption>(() => {
    const rows = funnel?.utmPerformance ?? [];
    return {
      tooltip: { trigger: "axis" },
      grid: { left: 50, right: 20, top: 18, bottom: 32 },
      xAxis: { type: "category", data: rows.map((r) => r.utmSource), axisLabel: { fontSize: 10 } },
      yAxis: { type: "value", axisLabel: { fontSize: 10 } },
      series: [
        { name: "Đơn mua", type: "bar", itemStyle: { color: "#e11d48", borderRadius: [4, 4, 0, 0] }, data: rows.map((r) => r.purchases) },
        { name: "Build PC", type: "bar", itemStyle: { color: "#0f172a", borderRadius: [4, 4, 0, 0] }, data: rows.map((r) => r.builds) },
      ],
    };
  }, [funnel]);

  async function handleAbandonedCartScan() {
    setScanningCart(true);
    try {
      const res = await fetch("/api/cron/abandoned-cart", { method: "POST", credentials: "include" });
      const json = (await res.json()) as {
        success: boolean;
        data?: { sentCount: number; voucherCode: string };
      };
      if (res.ok && json.success && json.data) {
        toast.success(`Đã quét & gửi ${json.data.sentCount} email nhắc giỏ hàng (mã ${json.data.voucherCode})!`);
        void loadManagementData();
        void loadBiData();
      } else {
        toast.error("Quét Abandoned Cart thất bại.");
      }
    } finally {
      setScanningCart(false);
    }
  }

  async function handleSegmentRemarketing(segment: "ALL" | "OFFICE" | "GAMING" | "WORKSTATION") {
    setSendingSegment(segment);
    try {
      const res = await fetch("/api/admin/marketing/segment-remarketing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          segment,
          voucherCode: remarketingVoucher.trim().toUpperCase() || undefined,
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: { sentCount: number; voucherCode: string; segment: string };
        error?: { message?: string };
      };
      if (res.ok && json.success && json.data) {
        toast.success(
          `Đã gửi ${json.data.sentCount} email remarketing nhóm ${json.data.segment} (mã ${json.data.voucherCode})!`,
        );
        void loadManagementData();
        void loadBiData();
      } else {
        toast.error(json.error?.message ?? "Gửi remarketing thất bại.");
      }
    } finally {
      setSendingSegment(null);
    }
  }

  async function handleCreateVoucher(e: React.FormEvent) {
    e.preventDefault();
    if (!vCode.trim()) return;
    const res = await fetch("/api/admin/vouchers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        code: vCode.trim().toUpperCase(),
        discountType: "PERCENT",
        discountValue: Number(vValue) || 10,
        minOrderAmount: 2_000_000,
        maxDiscount: 1_000_000,
        usageLimit: 50,
      }),
    });
    if (res.ok) {
      toast.success(`Đã tạo mã Voucher ${vCode.toUpperCase()}!`);
      setVCode("");
      void loadManagementData();
    } else {
      toast.error("Không thể tạo Voucher.");
    }
  }

  const builtUtmLink =
    typeof window !== "undefined"
      ? `${window.location.origin}/campaign/${utmBuilderSlug}?utm_source=${utmBuilderSource}&utm_medium=${utmBuilderMedium}&utm_campaign=${utmBuilderCampaign}`
      : `/campaign/${utmBuilderSlug}?utm_source=${utmBuilderSource}&utm_medium=${utmBuilderMedium}&utm_campaign=${utmBuilderCampaign}`;

  return (
    <div className="space-y-5">
      {/* Header (BI Global Filter Bar chỉ hiển thị ở tab BI) */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-4 ring-1 ring-slate-200/80">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#E11D48]">
            {tab === "users" ? (
              <>
                <Users className="h-3.5 w-3.5" /> Quản trị Tài khoản · ADMIN ONLY
              </>
            ) : tab === "marketing" ? (
              <>
                <Megaphone className="h-3.5 w-3.5" /> Tiếp thị &amp; Tự động hóa · ADMIN ONLY
              </>
            ) : tab === "summary" ? (
              <>
                <Database className="h-3.5 w-3.5" /> Thống kê CSDL · ADMIN ONLY
              </>
            ) : (
              <>
                <BarChart3 className="h-3.5 w-3.5" /> Executive BI Dashboard · ADMIN ONLY
              </>
            )}
          </p>
          <h1 className="text-xl font-extrabold text-[#0F172A]">
            {tab === "users"
              ? "Quản lý Tài khoản & Phân quyền 3 Role"
              : tab === "marketing"
                ? "Chiến dịch UTM, Voucher & Email Cron"
                : tab === "summary"
                  ? "Data Summary (20 bảng vật lý MySQL)"
                  : `Trung tâm Phân tích Kinh doanh — ${adminName}`}
          </h1>
        </div>

        {tab === "bi" && (
          <div className="flex flex-wrap items-center gap-2">
            <select value={days} onChange={(e) => setDays(e.target.value)} aria-label="Khoảng thời gian" className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold">
              <option value="30">30 ngày gần nhất</option>
              <option value="90">90 ngày gần nhất</option>
              <option value="180">6 tháng gần nhất</option>
              <option value="9999">Toàn thời gian</option>
            </select>
            <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Lọc danh mục" className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold">
              <option value="ALL">Tất cả danh mục</option>
              {["CPU", "MAINBOARD", "RAM", "VGA", "SSD", "PSU", "CASE", "COOLER", "MONITOR", "KEYBOARD", "MOUSE"].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select value={utm} onChange={(e) => setUtm(e.target.value)} aria-label="Lọc nguồn UTM" className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold">
              <option value="ALL">Tất cả UTM</option>
              {["facebook", "tiktok", "google", "youtube", "direct"].map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void loadBiData()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#E11D48] px-3.5 text-xs font-bold text-white transition-all hover:bg-[#BE123C] active:scale-95"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Làm mới
            </button>
          </div>
        )}
      </div>

      {/* Navigation Tabs (chỉ hiện trên mobile/tablet nhỏ — Desktop điều hướng bằng Sidebar trái) */}
      <div className="flex flex-wrap gap-2 lg:hidden">
        {[
          { id: "bi" as const, label: "Tổng quan BI (5 biểu đồ)", icon: TrendingUp },
          { id: "users" as const, label: "Quản lý User / Role", icon: Users },
          { id: "marketing" as const, label: "UTM / Voucher / Email Cron", icon: Megaphone },
          { id: "summary" as const, label: "Data Summary (20 bảng)", icon: Database },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                router.replace(
                  t.id === "bi" ? "/admin/dashboard" : `/admin/dashboard?tab=${t.id}`,
                  { scroll: false },
                );
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                active
                  ? "bg-[#E11D48] text-white shadow-sm"
                  : "border border-[#E2E8F0] bg-white text-[#475569] hover:border-rose-300"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* === TAB 1: BI DASHBOARD (4 TIERS) === */}
      {tab === "bi" && (
        <div className="space-y-5">
          {/* Hàng 1: 4 Thẻ KPI lớn (SaaS icon chip + hover lift) */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-start justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
              <div>
                <p className="text-xs font-semibold text-[#475569]">Tổng doanh thu hợp lệ</p>
                <p className="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-[#0F172A]">
                  {formatVnd(overview?.kpis.totalRevenue ?? 0)}
                </p>
                <p className="mt-1.5 text-[11.5px] font-medium text-emerald-700">
                  {overview?.kpis.validOrders ?? 0} đơn hoàn tất/xử lý · {overview?.kpis.cancelledOrders ?? 0} hủy
                </p>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-200">
                <BarChart3 className="h-5 w-5" />
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
              <div>
                <p className="text-xs font-semibold text-[#475569]">Biên lợi nhuận ròng</p>
                <p className="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-emerald-700">
                  {overview?.kpis.netMarginPct ?? 0}%
                </p>
                <p className="mt-1.5 font-mono text-[11.5px] text-[#475569]">
                  Lãi gộp: {formatVnd(overview?.kpis.netProfit ?? 0)}
                </p>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                <TrendingUp className="h-5 w-5" />
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
              <div>
                <p className="text-xs font-semibold text-[#475569]">Tỷ lệ chuyển đổi Build PC</p>
                <p className="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-[#E11D48]">
                  {overview?.kpis.buildConversionPct ?? 0}%
                </p>
                <p className="mt-1.5 text-[11.5px] text-[#475569]">
                  {overview?.kpis.purchases ?? 0} mua / {overview?.kpis.buildStarts ?? 0} mở Build PC
                </p>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700 ring-1 ring-violet-200">
                <Megaphone className="h-5 w-5" />
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/60 p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
              <div>
                <p className="text-xs font-semibold text-rose-800">Cảnh báo an toàn vận hành</p>
                <p className="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-[#E11D48]">
                  {overview?.kpis.securityAlertCount ?? 0}
                </p>
                <p className="mt-1.5 text-[11.5px] text-rose-700">
                  {overview?.kpis.lockedUsers ?? 0} TK khóa brute-force · {security?.metrics.suspiciousClickFraudIps.length ?? 0} IP click ảo
                </p>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700 ring-1 ring-rose-200">
                <ShieldAlert className="h-5 w-5" />
              </span>
            </div>
          </div>

          {/* Thanh chỉ số Hậu mãi / Hoàn trả (RMA) */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white px-5 py-3 text-xs shadow-2xs">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#0F172A]">
                <RotateCcw className="h-4 w-4 text-violet-600" />
                Chỉ số Hậu mãi (RMA):
              </span>
              <span className="text-[#475569]">
                Tỷ lệ hoàn trả:{" "}
                <strong className="font-mono text-[#0F172A] tabular-nums">
                  {overview?.kpis.returnRatePct ?? 0}%
                </strong>
              </span>
              <span className="text-[#475569]">
                Tổng hoàn tiền:{" "}
                <strong className="font-mono text-[#E11D48] tabular-nums">
                  {formatVnd(overview?.kpis.totalRefunded ?? 0)}
                </strong>
              </span>
              <span className="text-[#475569]">
                Đơn RMA hoàn tất:{" "}
                <strong className="font-mono text-emerald-700 tabular-nums">
                  {overview?.kpis.completedReturns ?? 0}
                </strong>
              </span>
              <span className="text-[#475569]">
                Chờ duyệt:{" "}
                <strong className="font-mono text-amber-700 tabular-nums">
                  {overview?.kpis.pendingReturns ?? 0}
                </strong>
              </span>
            </div>
            <Link
              href="/admin/operations?tab=returns"
              className="rounded-lg bg-violet-50 px-3 py-1.5 text-[11px] font-bold text-violet-700 ring-1 ring-violet-200 transition-colors hover:bg-violet-100"
            >
              Mở xử lý RMA →
            </Link>
          </div>

          {/* Hàng 2: Time-series & Funnel */}
          <div className="grid gap-5 lg:grid-cols-12">
            <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs lg:col-span-7">
              <h2 className="text-sm font-extrabold text-[#0F172A]">
                Xu hướng Doanh thu &amp; Số lượng đơn hàng
              </h2>
              <p className="text-[11px] text-[#475569]">Chuỗi thời gian 3–6 tháng theo bộ lọc toàn cục</p>
              <div className="mt-2">
                <DynamicECharts option={timeseriesOption} height={300} />
              </div>
            </section>
            <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs lg:col-span-5">
              <h2 className="text-sm font-extrabold text-[#0F172A]">
                Phễu chuyển đổi (Funnel) Build PC
              </h2>
              <p className="text-[11px] text-[#475569]">
                Từ page_view → build_pc_start → add_to_cart → purchase
              </p>
              <div className="mt-2">
                <DynamicECharts option={funnelOption} height={300} />
              </div>
            </section>
          </div>

          {/* Hàng 3: Network Co-purchase & Profit Margin */}
          <div className="grid gap-5 lg:grid-cols-12">
            <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs lg:col-span-6">
              <h2 className="text-sm font-extrabold text-[#0F172A]">
                Network Diagram — Top 20 cặp linh kiện mua kèm
              </h2>
              <p className="text-[11px] text-[#475569]">
                Rê/kéo node để khám phá liên kết CPU–Mainboard–RAM–VGA–PSU
              </p>
              <div className="mt-2">
                <DynamicECharts option={networkOption} height={330} />
              </div>
            </section>
            <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs lg:col-span-6">
              <h2 className="text-sm font-extrabold text-[#0F172A]">
                Biên lợi nhuận theo danh mục (Bấm cột để lọc chéo)
              </h2>
              <p className="text-[11px] text-[#475569]">
                Tính từ <code className="font-mono">(unit_price - cost_price_snapshot) * qty</code>
              </p>
              <div className="mt-2">
                <DynamicECharts
                  option={profitOption}
                  height={330}
                  onChartClick={(p) => {
                    if (p.name) {
                      setCategory((prev) => (prev === p.name ? "ALL" : p.name!));
                      toast.info(`Cross-filter danh mục: ${p.name}`);
                    }
                  }}
                />
              </div>
            </section>
          </div>

          {/* Hàng 4: Vietnam Geo-map & Security Ops */}
          <div className="grid gap-5 lg:grid-cols-12">
            <section className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs lg:col-span-6">
              <div>
                <h2 className="text-sm font-extrabold text-[#0F172A]">
                  Bản đồ mật độ đơn hàng Việt Nam (Leaflet Geo-map)
                </h2>
                <p className="text-[11px] text-[#475569]">
                  Phân bố thực tế theo tỉnh/thành &amp; tọa độ giao hàng
                </p>
              </div>
              <DynamicVietnamMap points={tsGeo?.geo ?? []} />
              <div>
                <h3 className="text-xs font-extrabold text-[#0F172A]">
                  Hiệu quả chuyển đổi theo nguồn UTM (Bấm để lọc chéo)
                </h3>
                <DynamicECharts
                  option={utmOption}
                  height={200}
                  onChartClick={(p) => {
                    if (p.name) {
                      setUtm((prev) => (prev === p.name ? "ALL" : p.name!));
                      toast.info(`Cross-filter UTM: ${p.name}`);
                    }
                  }}
                />
              </div>
            </section>

            <section className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs lg:col-span-6">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-5 w-5 text-[#E11D48]" />
                <div>
                  <h2 className="text-sm font-extrabold text-[#0F172A]">
                    Giám sát An toàn Vận hành &amp; Phát hiện Bất thường
                  </h2>
                  <p className="text-[11px] text-[#475569]">
                    Lỗi chữ ký VNPay, TK đăng nhập sai ≥5, đơn hủy bất thường &amp; IP click ảo &gt;20/phút
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                  <p className="text-[10px] text-amber-800">Lỗi thanh toán</p>
                  <p className="font-mono text-lg font-extrabold text-amber-900">
                    {security?.metrics.paymentFailRatePct ?? 0}%
                  </p>
                </div>
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-3">
                  <p className="text-[10px] text-rose-800">Lỗi chữ ký VNPay</p>
                  <p className="font-mono text-lg font-extrabold text-[#E11D48]">
                    {security?.metrics.vnpayChecksumErrors ?? 0}
                  </p>
                </div>
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-3">
                  <p className="text-[10px] text-rose-800">IP nghi click ảo</p>
                  <p className="font-mono text-lg font-extrabold text-[#E11D48]">
                    {security?.metrics.suspiciousClickFraudIps.length ?? 0}
                  </p>
                </div>
              </div>

              {security?.metrics.suspiciousClickFraudIps.length ? (
                <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-3 text-[11px] text-rose-900">
                  <strong className="inline-flex items-center gap-1">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Phát hiện IP gửi &gt;20 page_view/phút:
                  </strong>{" "}
                  {security.metrics.suspiciousClickFraudIps
                    .map((ip) => `${ip.ipAddress} (${ip.maxPerMinute}/phút)`)
                    .join(", ")}
                </div>
              ) : null}

              <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-100">
                <table className="w-full text-left text-[11px]">
                  <thead className="sticky top-0 bg-slate-50 text-[10px] uppercase text-[#475569]">
                    <tr>
                      <th className="px-3 py-2">Hành động</th>
                      <th className="px-3 py-2">Chi tiết</th>
                      <th className="px-3 py-2">Mức</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(security?.auditLogs ?? []).slice(0, 12).map((log) => (
                      <tr key={log.id}>
                        <td className="px-3 py-2 font-mono font-bold text-[#0F172A]">{log.action}</td>
                        <td className="px-3 py-2 text-[#475569]">
                          {renderAuditDetailsWithOrderLink(log.details)}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                              log.status === "FAILURE"
                                ? "bg-rose-100 text-[#E11D48]"
                                : log.status === "WARNING"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* === TAB 2: USERS / ROLE === */}
      {tab === "users" && (
        <UserManagementPanel
          currentAdminId={currentAdminId}
          onMutated={() => void loadBiData()}
        />
      )}

      {/* === TAB 3: MARKETING / UTM / EMAIL CRON === */}
      {tab === "marketing" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-6">
            {/* UTM Link Builder */}
            <section className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <h2 className="text-sm font-extrabold text-[#0F172A]">Công cụ tạo link UTM nhanh</h2>
              <div className="grid gap-2 sm:grid-cols-2">
                <select value={utmBuilderSlug} onChange={(e) => setUtmBuilderSlug(e.target.value)} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs">
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.slug}>{c.name}</option>
                  ))}
                </select>
                <select value={utmBuilderSource} onChange={(e) => setUtmBuilderSource(e.target.value)} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs">
                  {["tiktok", "facebook", "youtube", "google"].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <input value={utmBuilderMedium} onChange={(e) => setUtmBuilderMedium(e.target.value)} placeholder="utm_medium" className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs" />
                <input value={utmBuilderCampaign} onChange={(e) => setUtmBuilderCampaign(e.target.value)} placeholder="utm_campaign" className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs" />
              </div>
              <div className="flex items-center gap-2 rounded-lg bg-[#F8FAFC] p-2 border border-slate-200">
                <input readOnly value={builtUtmLink} className="flex-1 bg-transparent font-mono text-[10px] text-[#0F172A]" />
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(builtUtmLink);
                    toast.success("Đã sao chép link UTM!");
                  }}
                  className="rounded-lg bg-[#E11D48] px-2.5 py-1 text-[10px] font-bold text-white transition-all hover:bg-[#BE123C]"
                >
                  <Copy className="h-3 w-3" />
                </button>
              </div>
            </section>

            {/* Voucher Creator */}
            <section className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <h2 className="text-sm font-extrabold text-[#0F172A]">Quản lý Voucher</h2>
              <form onSubmit={handleCreateVoucher} className="flex gap-2">
                <input required value={vCode} onChange={(e) => setVCode(e.target.value)} placeholder="Mã mới (vd: SALE15)" className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 font-mono text-xs uppercase" />
                <input type="number" value={vValue} onChange={(e) => setVValue(e.target.value)} className="w-20 rounded-lg border border-slate-200 px-2 py-1.5 font-mono text-xs" />
                <button type="submit" className="rounded-lg bg-[#E11D48] px-3 py-1.5 text-xs font-bold text-white">Tạo (%)</button>
              </form>
              <div className="space-y-1.5 text-xs">
                {vouchers.map((v) => (
                  <div key={v.id} className="flex items-center justify-between rounded-lg border border-slate-100 bg-[#F8FAFC] px-3 py-2">
                    <span className="font-mono font-bold text-[#E11D48]">{v.code}</span>
                    <span>
                      {v.discountType === "PERCENT" ? `${v.discountValue}%` : formatVnd(v.discountValue)} · Dùng {v.usedCount}/{v.usageLimit}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="space-y-5 lg:col-span-6">
            {/* Segment Remarketing */}
            <section className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#0F172A]">
                    <Send className="h-4 w-4 text-[#E11D48]" />
                    Remarketing theo nhóm cấu hình (OFFICE / GAMING / WORKSTATION)
                  </h2>
                  <p className="mt-0.5 text-[11px] text-[#475569]">
                    Gửi email React Email cá nhân hóa từ <code className="font-mono text-[10px]">cau_hinh_pc.segment</code> kèm mã ưu đãi
                  </p>
                </div>
                <button
                  type="button"
                  disabled={sendingSegment !== null}
                  onClick={() => void handleSegmentRemarketing("ALL")}
                  className="rounded-lg bg-[#0F172A] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {sendingSegment === "ALL" ? "Đang gửi..." : "Gửi tất cả nhóm"}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-[11px] font-semibold text-[#475569]" htmlFor="remarketing-voucher">
                  Mã ưu đãi đính kèm:
                </label>
                <input
                  id="remarketing-voucher"
                  value={remarketingVoucher}
                  onChange={(e) => setRemarketingVoucher(e.target.value.toUpperCase())}
                  placeholder="COMEBACK300"
                  className="w-40 rounded-lg border border-slate-200 px-2.5 py-1 font-mono text-xs uppercase text-[#0F172A]"
                />
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                {remarketingSegments.map((seg) => (
                  <div
                    key={seg.segment}
                    className="flex flex-col justify-between gap-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3"
                  >
                    <div>
                      <span
                        className={`inline-block rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                          seg.segment === "GAMING"
                            ? "bg-rose-100 text-[#E11D48]"
                            : seg.segment === "WORKSTATION"
                              ? "bg-indigo-100 text-indigo-700"
                              : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {seg.segment}
                      </span>
                      <p className="mt-1 text-xs font-bold text-[#0F172A]">{seg.label}</p>
                      <p className="mt-0.5 text-[11px] text-[#475569]">
                        <strong className="font-mono text-[#0F172A]">{seg.userCount}</strong> khách ·{" "}
                        <strong className="font-mono text-[#0F172A]">{seg.buildCount}</strong> cấu hình
                      </p>
                      {seg.sampleBuilds[0] ? (
                        <p className="mt-1 line-clamp-1 text-[10px] text-slate-500">
                          VD: {seg.sampleBuilds[0]}
                        </p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      disabled={sendingSegment !== null || seg.userCount === 0}
                      onClick={() => void handleSegmentRemarketing(seg.segment)}
                      className="w-full rounded-lg bg-[#E11D48] px-2.5 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-[#BE123C] disabled:opacity-40"
                    >
                      {sendingSegment === seg.segment ? "Đang gửi..." : "Gửi chiến dịch"}
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#0F172A]">
                  <Mail className="h-4 w-4 text-[#E11D48]" />
                  Email Marketing &amp; Abandoned Cart Cron
                </h2>
                <button
                  type="button"
                  disabled={scanningCart}
                  onClick={() => void handleAbandonedCartScan()}
                  className="rounded-lg bg-[#E11D48] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#BE123C] disabled:opacity-50"
                >
                  {scanningCart ? "Đang quét..." : "Chạy quét Abandoned Cart ngay"}
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto rounded-xl border border-slate-100">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-slate-50 text-[10px] uppercase text-[#475569]">
                    <tr>
                      <th className="px-3 py-2">Người nhận</th>
                      <th className="px-3 py-2">Loại</th>
                      <th className="px-3 py-2">TT</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {emailLogs.map((e) => (
                      <tr key={e.id}>
                        <td className="px-3 py-2 font-mono">{e.toEmail}</td>
                        <td className="px-3 py-2">{e.emailType}</td>
                        <td className="px-3 py-2">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[9px] font-bold">
                            {e.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* === TAB 4: DATA SUMMARY (20 TABLES) === */}
      {tab === "summary" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-[#0F172A]">
                Thống kê mô tả toàn bộ 20 bảng vật lý MySQL (18 nhóm thực thể)
              </h2>
              {summary?.dateRange.from && summary?.dateRange.to && (
                <span className="font-mono text-xs text-[#475569]">
                  Khoảng dữ liệu: {new Date(summary.dateRange.from).toLocaleDateString("vi-VN")} →{" "}
                  {new Date(summary.dateRange.to).toLocaleDateString("vi-VN")}
                </span>
              )}
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[10px] uppercase text-[#475569]">
                  <tr>
                    <th className="px-3 py-2">Tên bảng MySQL</th>
                    <th className="px-3 py-2">Vai trò nghiệp vụ</th>
                    <th className="px-3 py-2 text-right">Số bản ghi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(summary?.tableCounts ?? []).map((row) => (
                    <tr key={row.table}>
                      <td className="px-3 py-2 font-mono font-bold text-[#0F172A]">{row.table}</td>
                      <td className="px-3 py-2 text-[#475569]">{row.description}</td>
                      <td className="px-3 py-2 text-right font-mono font-extrabold text-[#E11D48]">
                        {row.count}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
              <h3 className="text-xs font-extrabold uppercase text-[#0F172A]">Phân bố Trạng thái Đơn</h3>
              <ul className="mt-3 space-y-1.5 text-xs">
                {(summary?.orderStatusDistribution ?? []).map((s) => (
                  <li key={s.status} className="flex justify-between">
                    <span className="font-mono font-semibold">{s.status}</span>
                    <span className="font-mono">{s.count} ({s.pct}%)</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
              <h3 className="text-xs font-extrabold uppercase text-[#0F172A]">Phân bố Nguồn UTM</h3>
              <ul className="mt-3 space-y-1.5 text-xs">
                {(summary?.utmDistribution ?? []).map((u) => (
                  <li key={u.utmSource} className="flex justify-between">
                    <span className="font-mono font-semibold">{u.utmSource}</span>
                    <span className="font-mono">{u.count} ({u.pct}%)</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
              <h3 className="text-xs font-extrabold uppercase text-[#0F172A]">Phân bố Danh mục SP</h3>
              <ul className="mt-3 space-y-1.5 text-xs max-h-48 overflow-y-auto">
                {(summary?.categoryDistribution ?? []).map((c) => (
                  <li key={c.code} className="flex justify-between">
                    <span className="font-mono font-semibold">{c.code}</span>
                    <span className="font-mono">{c.count} ({c.pct}%)</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
