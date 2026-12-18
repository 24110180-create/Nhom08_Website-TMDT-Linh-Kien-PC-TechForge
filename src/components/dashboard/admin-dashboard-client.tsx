"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  DollarSign,
  Filter,
  Loader2,
  Network,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  ZoomIn,
} from "lucide-react";
import { toast } from "sonner";
import {
  EChartsBox,
  type EChartsClickParams,
  type EChartsOption,
} from "@/components/dashboard/echarts-box";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatVnd } from "@/lib/format";

interface AnalyticsResponse {
  filters: {
    range: string;
    category: string;
    utmSource: string;
    severity: string;
  };
  kpis: {
    totalRevenue: number;
    revenueDeltaPct: number | null;
    netProfit: number;
    profitMarginPct: number;
    profitDeltaPct: number | null;
    orderCount: number;
    aov: number;
    buildConversionPct: number;
    conversionDeltaPct: number;
    buildOrderSharePct: number;
    securityAlertCount: number;
    securityDeltaPct: number | null;
  };
  categoryPerformance: Array<{
    category: string;
    revenue: number;
    cost: number;
    profit: number;
    marginPct: number;
    orderCount: number;
    unitsSold: number;
    aov: number;
  }>;
  marketBasket: {
    basketOrderCount: number;
    nodes: Array<{
      id: string;
      sku: string;
      name: string;
      category: string;
      orderCount: number;
    }>;
    edges: Array<{
      source: string;
      target: string;
      count: number;
      supportPct: number;
    }>;
  };
  funnel: Array<{
    step: string;
    label: string;
    count: number;
    overallConversionPct: number;
    stepConversionPct: number;
  }>;
  timeSeries: {
    granularity: "day" | "month";
    buckets: string[];
    series: Array<{
      utmSource: string;
      points: Array<{
        revenue: number;
        profit: number;
        orders: number;
        aov: number;
      }>;
    }>;
  };
  security: {
    distribution: Array<{
      eventType: string;
      count: number;
      criticalCount: number;
      highCount: number;
    }>;
    paymentIntegrity: {
      totalPayments: number;
      failedPayments: number;
      paymentErrorRatePct: number;
      invalidChecksumEvents: number;
      checksumErrorRatePct: number;
    };
    logs: Array<{
      id: string;
      eventType: string;
      severity: string;
      ipAddress: string | null;
      userAgent: string | null;
      userEmail: string | null;
      details: unknown;
      createdAt: string;
    }>;
  };
}

interface DrilldownSku {
  id: string;
  sku: string;
  name: string;
  slug: string;
  brand: string;
  stockQty: number;
  salePrice: number;
  costPrice: number;
  unitsSold: number;
  orderCount: number;
  revenue: number;
  cost: number;
  profit: number;
  marginPct: number;
}

const CATEGORIES = [
  "ALL",
  "CPU",
  "MAINBOARD",
  "RAM",
  "VGA",
  "SSD",
  "PSU",
  "CASE",
  "COOLER",
];

const UTM_LIST = [
  { value: "ALL", label: "Tất cả kênh UTM" },
  { value: "seo_organic", label: "seo_organic" },
  { value: "user_share", label: "user_share" },
  { value: "direct", label: "direct" },
  { value: "social_ads", label: "social_ads" },
  { value: "email_remarketing", label: "email_remarketing" },
];

const CATEGORY_COLORS: Record<string, string> = {
  CPU: "#22d3ee",
  MAINBOARD: "#818cf8",
  RAM: "#34d399",
  VGA: "#c084fc",
  SSD: "#38bdf8",
  PSU: "#fbbf24",
  CASE: "#60a5fa",
  COOLER: "#f472b6",
};

const UTM_COLORS: Record<string, string> = {
  seo_organic: "#22d3ee",
  user_share: "#34d399",
  direct: "#818cf8",
  social_ads: "#f472b6",
  email_remarketing: "#fbbf24",
};

function DeltaBadge({
  delta,
  inverseGood = false,
}: {
  delta: number | null;
  inverseGood?: boolean;
}) {
  if (delta === null) return null;
  const positive = delta >= 0;
  const good = inverseGood ? !positive : positive;
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-mono text-[11px] font-semibold ${
        good
          ? "bg-emerald-500/15 text-emerald-300"
          : "bg-rose-500/15 text-rose-300"
      }`}
    >
      {positive ? (
        <ArrowUpRight className="h-3 w-3" />
      ) : (
        <ArrowDownRight className="h-3 w-3" />
      )}
      {positive ? "+" : ""}
      {delta}%
    </span>
  );
}

export function AdminDashboardClient() {
  const [range, setRange] = useState<"7d" | "30d" | "90d" | "180d">("180d");
  const [category, setCategory] = useState("ALL");
  const [utmSource, setUtmSource] = useState("ALL");
  const [severity, setSeverity] = useState("ALL");

  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  // Drill-down dialog state
  const [drilldownCategory, setDrilldownCategory] = useState<string | null>(null);
  const [drilldownSkus, setDrilldownSkus] = useState<DrilldownSku[]>([]);
  const [drilldownLoading, setDrilldownLoading] = useState(false);

  const fetchAnalytics = () => {
    setLoading(true);
    setRefreshTick((t) => t + 1);
  };

  useEffect(() => {
    let cancelled = false;
    const qs = new URLSearchParams({
      range,
      category,
      utmSource,
      severity,
    });
    fetch(`/api/analytics?${qs.toString()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then(
        (json: {
          success: boolean;
          error?: string;
          data?: AnalyticsResponse;
        }) => {
          if (cancelled) return;
          if (!json.success || !json.data) {
            setErrorMsg(json.error || "Không thể tải dữ liệu phân tích.");
          } else {
            setErrorMsg(null);
            setData(json.data);
          }
        },
      )
      .catch(() => {
        if (!cancelled) setErrorMsg("Lỗi kết nối máy chủ phân tích.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [range, category, utmSource, severity, refreshTick]);

  const openDrilldown = async (targetCat: string) => {
    setDrilldownCategory(targetCat);
    setDrilldownLoading(true);
    try {
      const qs = new URLSearchParams({
        category: targetCat,
        range,
        utmSource,
      });
      const res = await fetch(`/api/analytics/drilldown?${qs.toString()}`, {
        cache: "no-store",
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: { skus: DrilldownSku[] };
      };
      if (!json.success || !json.data) {
        toast.error(json.error || "Không thể tải chi tiết danh mục.");
        return;
      }
      setDrilldownSkus(json.data.skus);
    } catch {
      toast.error("Lỗi khi tải chi tiết SKU.");
    } finally {
      setDrilldownLoading(false);
    }
  };

  const resetFilters = () => {
    setRange("180d");
    setCategory("ALL");
    setUtmSource("ALL");
    setSeverity("ALL");
  };

  // ==================== 1. Market Basket Network Graph Option ====================
  const networkOption = useMemo<EChartsOption>(() => {
    if (!data) return {};
    const { nodes, edges } = data.marketBasket;
    const maxEdgeCount = Math.max(1, ...edges.map((e) => e.count));
    const maxNodeOrders = Math.max(1, ...nodes.map((n) => n.orderCount));

    const categoryIndex = new Map<string, number>();
    const categories = Array.from(new Set(nodes.map((n) => n.category))).map(
      (cat, idx) => {
        categoryIndex.set(cat, idx);
        return {
          name: cat,
          itemStyle: { color: CATEGORY_COLORS[cat] || "#38bdf8" },
        };
      },
    );

    const nodeLookup = new Map(nodes.map((n) => [n.id, n]));

    return {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "item",
        backgroundColor: "#020617",
        borderColor: "#1e293b",
        textStyle: { color: "#f8fafc", fontSize: 12 },
        formatter: (params: unknown) => {
          const p = params as {
            dataType?: string;
            data?: {
              id?: string;
              source?: string;
              target?: string;
              value?: number;
              supportPct?: number;
            };
          };
          if (p.dataType === "edge" && p.data) {
            const s = nodeLookup.get(p.data.source || "");
            const t = nodeLookup.get(p.data.target || "");
            return `<div style="max-width:280px;white-space:normal">
              <strong style="color:#22d3ee">Cặp linh kiện mua kèm</strong><br/>
              • ${s?.sku || p.data.source}: ${s?.name || ""}<br/>
              • ${t?.sku || p.data.target}: ${t?.name || ""}<br/>
              <hr style="border-color:#334155;margin:4px 0"/>
              Tần suất đồng xuất hiện: <strong style="color:#34d399">${p.data.value} đơn</strong> (${p.data.supportPct}%)
            </div>`;
          }
          const node = nodeLookup.get(p.data?.id || "");
          if (!node) return "";
          return `<div style="max-width:240px;white-space:normal">
            <strong style="color:${CATEGORY_COLORS[node.category] || "#22d3ee"}">${node.category}</strong> • <code>${node.sku}</code><br/>
            ${node.name}<br/>
            Xuất hiện trong: <strong>${node.orderCount}</strong> đơn hàng
          </div>`;
        },
      },
      legend: {
        data: categories.map((c) => c.name),
        bottom: 0,
        textStyle: { color: "#94a3b8", fontSize: 11 },
      },
      series: [
        {
          type: "graph",
          layout: "circular",
          circular: { rotateLabel: true },
          roam: true,
          emphasis: {
            focus: "adjacency",
            lineStyle: { width: 5 },
          },
          categories,
          data: nodes.map((n) => ({
            id: n.id,
            name: n.sku,
            category: categoryIndex.get(n.category) ?? 0,
            symbolSize: 14 + (n.orderCount / maxNodeOrders) * 26,
            value: n.orderCount,
            label: {
              show: true,
              color: "#cbd5e1",
              fontSize: 10,
              position: "right",
            },
          })),
          links: edges.map((e) => ({
            source: e.source,
            target: e.target,
            value: e.count,
            supportPct: e.supportPct,
            lineStyle: {
              width: 1 + (e.count / maxEdgeCount) * 6,
              curveness: 0.22,
              opacity: 0.55,
              color: "#38bdf8",
            },
          })),
        },
      ],
    };
  }, [data]);

  // ==================== 2. Category Revenue / Cost / Margin (Bar + Line) ====================
  const categoryOption = useMemo<EChartsOption>(() => {
    if (!data) return {};
    const rows = data.categoryPerformance;

    return {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        backgroundColor: "#020617",
        borderColor: "#1e293b",
        textStyle: { color: "#f8fafc", fontSize: 12 },
        formatter: (params: unknown) => {
          const arr = Array.isArray(params) ? params : [];
          const idx = (arr[0] as { dataIndex?: number } | undefined)?.dataIndex ?? 0;
          const row = rows[idx];
          if (!row) return "";
          return `<div>
            <strong style="color:#22d3ee">${row.category}</strong><br/>
            Doanh thu: <strong>${formatVnd(row.revenue)}</strong><br/>
            Giá vốn: <span>${formatVnd(row.cost)}</span><br/>
            Lợi nhuận gộp: <strong style="color:#34d399">${formatVnd(row.profit)}</strong><br/>
            Biên lợi nhuận: <strong style="color:#fbbf24">${row.marginPct}%</strong><br/>
            Số đơn: <strong>${row.orderCount}</strong> • SL bán: <strong>${row.unitsSold}</strong> • AOV: <strong>${formatVnd(row.aov)}</strong><br/>
            <span style="color:#94a3b8;font-size:10px">Click cột để Cross-filter danh mục</span>
          </div>`;
        },
      },
      legend: {
        data: ["Doanh thu (Tr₫)", "Giá vốn (Tr₫)", "Biên lợi nhuận (%)"],
        textStyle: { color: "#94a3b8", fontSize: 11 },
      },
      grid: { left: 52, right: 52, top: 42, bottom: 32 },
      xAxis: {
        type: "category",
        data: rows.map((r) => r.category),
        axisLabel: { color: "#cbd5e1", fontSize: 11 },
        axisLine: { lineStyle: { color: "#334155" } },
      },
      yAxis: [
        {
          type: "value",
          name: "Triệu ₫",
          nameTextStyle: { color: "#64748b", fontSize: 10 },
          axisLabel: { color: "#94a3b8", fontSize: 10 },
          splitLine: { lineStyle: { color: "#1e293b" } },
        },
        {
          type: "value",
          name: "Margin %",
          min: 0,
          max: 40,
          nameTextStyle: { color: "#fbbf24", fontSize: 10 },
          axisLabel: { color: "#fbbf24", fontSize: 10, formatter: "{value}%" },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: "Doanh thu (Tr₫)",
          type: "bar",
          data: rows.map((r) => ({
            value: Number((r.revenue / 1_000_000).toFixed(2)),
            itemStyle: {
              color:
                category === "ALL" || category === r.category
                  ? "#06b6d4"
                  : "rgba(6,182,212,0.22)",
              borderRadius: [4, 4, 0, 0],
            },
          })),
        },
        {
          name: "Giá vốn (Tr₫)",
          type: "bar",
          data: rows.map((r) => ({
            value: Number((r.cost / 1_000_000).toFixed(2)),
            itemStyle: {
              color:
                category === "ALL" || category === r.category
                  ? "#475569"
                  : "rgba(71,85,105,0.22)",
              borderRadius: [4, 4, 0, 0],
            },
          })),
        },
        {
          name: "Biên lợi nhuận (%)",
          type: "line",
          yAxisIndex: 1,
          smooth: true,
          symbolSize: 8,
          itemStyle: { color: "#fbbf24" },
          lineStyle: { width: 3, color: "#fbbf24" },
          data: rows.map((r) => r.marginPct),
        },
      ],
    };
  }, [data, category]);

  // ==================== 3. Conversion Funnel Chart ====================
  const funnelOption = useMemo<EChartsOption>(() => {
    if (!data) return {};
    const rows = data.funnel;

    return {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "item",
        backgroundColor: "#020617",
        borderColor: "#1e293b",
        textStyle: { color: "#f8fafc", fontSize: 12 },
        formatter: (params: unknown) => {
          const p = params as { dataIndex?: number };
          const row = rows[p.dataIndex ?? 0];
          if (!row) return "";
          return `<div>
            <strong style="color:#22d3ee">${row.label}</strong><br/>
            Số sự kiện: <strong>${row.count.toLocaleString("vi-VN")}</strong><br/>
            Tỷ lệ giữ chân so với bước đầu: <strong style="color:#34d399">${row.overallConversionPct}%</strong><br/>
            Tỷ lệ chuyển từ bước trước: <strong style="color:#fbbf24">${row.stepConversionPct}%</strong>
          </div>`;
        },
      },
      color: ["#22d3ee", "#38bdf8", "#818cf8", "#c084fc", "#10b981"],
      series: [
        {
          name: "Phễu Build PC",
          type: "funnel",
          left: "8%",
          top: 16,
          bottom: 16,
          width: "84%",
          minSize: "18%",
          maxSize: "100%",
          sort: "descending",
          gap: 4,
          label: {
            show: true,
            position: "inside",
            color: "#020617",
            fontWeight: "bold",
            fontSize: 11,
            formatter: "{b}: {c}",
          },
          itemStyle: { borderColor: "#020617", borderWidth: 1 },
          data: rows.map((r) => ({ name: r.label, value: r.count })),
        },
      ],
    };
  }, [data]);

  // ==================== 4. Time-series Stacked Bar by UTM Source ====================
  const timeSeriesOption = useMemo<EChartsOption>(() => {
    if (!data) return {};
    const { buckets, series } = data.timeSeries;

    return {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        backgroundColor: "#020617",
        borderColor: "#1e293b",
        textStyle: { color: "#f8fafc", fontSize: 12 },
        formatter: (params: unknown) => {
          const arr = Array.isArray(params) ? params : [];
          if (arr.length === 0) return "";
          const bIdx = (arr[0] as { dataIndex?: number }).dataIndex ?? 0;
          const bucketLabel = buckets[bIdx] || "";
          const lines = series.map((s) => {
            const pt = s.points[bIdx];
            if (!pt || pt.orders === 0) return null;
            return `<div style="display:flex;justify-content:space-between;gap:12px">
              <span style="color:${UTM_COLORS[s.utmSource] || "#cbd5e1"}">● ${s.utmSource}</span>
              <span>${formatVnd(pt.revenue)} (${pt.orders} đơn | Lãi ${formatVnd(pt.profit)} | AOV ${formatVnd(pt.aov)})</span>
            </div>`;
          }).filter(Boolean);
          return `<div>
            <strong style="color:#22d3ee">${bucketLabel}</strong>
            <div style="margin-top:4px">${lines.join("") || "Không có đơn"}</div>
            <span style="color:#94a3b8;font-size:10px">Click cột để Cross-filter UTM</span>
          </div>`;
        },
      },
      legend: {
        data: series.map((s) => s.utmSource),
        textStyle: { color: "#94a3b8", fontSize: 11 },
      },
      grid: { left: 52, right: 18, top: 40, bottom: 32 },
      xAxis: {
        type: "category",
        data: buckets,
        axisLabel: { color: "#cbd5e1", fontSize: 10 },
        axisLine: { lineStyle: { color: "#334155" } },
      },
      yAxis: {
        type: "value",
        name: "Triệu ₫",
        nameTextStyle: { color: "#64748b", fontSize: 10 },
        axisLabel: { color: "#94a3b8", fontSize: 10 },
        splitLine: { lineStyle: { color: "#1e293b" } },
      },
      series: series.map((s) => ({
        name: s.utmSource,
        type: "bar",
        stack: "utm",
        emphasis: { focus: "series" },
        itemStyle: {
          color: UTM_COLORS[s.utmSource] || "#38bdf8",
          opacity:
            utmSource === "ALL" || utmSource === s.utmSource ? 0.95 : 0.25,
        },
        data: s.points.map((pt) => Number((pt.revenue / 1_000_000).toFixed(2))),
      })),
    };
  }, [data, utmSource]);

  // ==================== 5. SecurityLog Distribution Chart ====================
  const securityChartOption = useMemo<EChartsOption>(() => {
    if (!data) return {};
    const dist = data.security.distribution;

    return {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "item",
        backgroundColor: "#020617",
        borderColor: "#1e293b",
        textStyle: { color: "#f8fafc", fontSize: 12 },
        formatter: (params: unknown) => {
          const p = params as { dataIndex?: number };
          const d = dist[p.dataIndex ?? 0];
          if (!d) return "";
          return `<div>
            <strong style="color:#f87171">${d.eventType}</strong><br/>
            Tổng sự kiện: <strong>${d.count}</strong><br/>
            CRITICAL: <strong style="color:#fb7185">${d.criticalCount}</strong> • HIGH: <strong style="color:#fbbf24">${d.highCount}</strong>
          </div>`;
        },
      },
      grid: { left: 170, right: 24, top: 16, bottom: 24 },
      xAxis: {
        type: "value",
        axisLabel: { color: "#94a3b8", fontSize: 10 },
        splitLine: { lineStyle: { color: "#1e293b" } },
      },
      yAxis: {
        type: "category",
        data: dist.map((d) => d.eventType),
        axisLabel: { color: "#cbd5e1", fontSize: 10 },
        axisLine: { lineStyle: { color: "#334155" } },
      },
      series: [
        {
          type: "bar",
          data: dist.map((d) => ({
            value: d.count,
            itemStyle: {
              color:
                d.criticalCount > 0
                  ? "#f43f5e"
                  : d.highCount > 0
                    ? "#f59e0b"
                    : "#38bdf8",
              borderRadius: [0, 4, 4, 0],
            },
          })),
        },
      ],
    };
  }, [data]);

  const handleCategoryChartClick = (params: EChartsClickParams) => {
    if (!params.name) return;
    setCategory((prev) => (prev === params.name ? "ALL" : params.name!));
  };

  const handleTimeSeriesClick = (params: EChartsClickParams) => {
    if (!params.seriesName) return;
    setUtmSource((prev) => (prev === params.seriesName ? "ALL" : params.seriesName!));
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      {/* Header + Admin Links */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Badge className="border border-emerald-500/40 bg-emerald-500/15 font-mono text-xs text-emerald-300">
              ADMIN BI DASHBOARD
            </Badge>
            <Badge variant="outline" className="border-slate-700 font-mono text-[11px] text-slate-400">
              100% PostgreSQL Real-time
            </Badge>
          </div>
          <h1 className="mt-1.5 text-2xl font-bold text-slate-50 sm:text-3xl">
            Phân tích Kinh doanh, Market Basket &amp; An toàn Hệ thống
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/products">
            <Button variant="outline" size="sm" className="border-slate-700 bg-slate-900">
              Xem Storefront
            </Button>
          </Link>
          <Link href="/build-pc">
            <Button variant="outline" size="sm" className="border-slate-700 bg-slate-900">
              Build PC Studio
            </Button>
          </Link>
        </div>
      </div>

      {/* 1. Dynamic Global Filter Bar */}
      <Card className="border-slate-800 bg-slate-900/80">
        <CardContent className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-400">
              <Filter className="h-3.5 w-3.5" />
              Bộ lọc toàn cục
            </span>

            <div className="flex rounded-lg border border-slate-800 bg-slate-950 p-0.5">
              {(["7d", "30d", "90d", "180d"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`rounded-md px-2.5 py-1 font-mono text-xs transition ${
                    range === r
                      ? "bg-cyan-500 font-bold text-slate-950"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <Select value={category} onValueChange={(v) => v && setCategory(v)}>
              <SelectTrigger className="w-40 border-slate-800 bg-slate-950 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-slate-800 bg-slate-950 text-slate-100">
                {CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c === "ALL" ? "Tất cả danh mục" : c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={utmSource} onValueChange={(v) => v && setUtmSource(v)}>
              <SelectTrigger className="w-44 border-slate-800 bg-slate-950 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-slate-800 bg-slate-950 text-slate-100">
                {UTM_LIST.map((u) => (
                  <SelectItem key={u.value} value={u.value}>
                    {u.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(category !== "ALL" || utmSource !== "ALL") && (
              <Badge className="border border-amber-500/40 bg-amber-500/15 font-mono text-[11px] text-amber-300">
                Cross-filter: {category !== "ALL" ? category : ""}{" "}
                {utmSource !== "ALL" ? utmSource : ""}
              </Badge>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={resetFilters}
              className="gap-1.5 border-slate-700 bg-slate-950 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filter
            </Button>
            <Button
              size="sm"
              disabled={loading}
              onClick={() => void fetchAnalytics()}
              className="gap-1.5 bg-cyan-500 text-xs font-bold text-slate-950 hover:bg-cyan-400"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {errorMsg && (
        <Card className="border-rose-500/40 bg-rose-950/30">
          <CardContent className="p-4 text-sm text-rose-200">{errorMsg}</CardContent>
        </Card>
      )}

      {loading && !data ? (
        <div className="flex h-72 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/60">
          <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
        </div>
      ) : (
        data && (
          <>
            {/* 2. 4 KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="border-slate-800 bg-slate-900/80">
                <CardContent className="space-y-2 p-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Tổng Doanh thu ({range})</span>
                    <DollarSign className="h-4 w-4 text-cyan-400" />
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-mono text-2xl font-extrabold text-cyan-400">
                      {formatVnd(data.kpis.totalRevenue)}
                    </p>
                    <DeltaBadge delta={data.kpis.revenueDeltaPct} />
                  </div>
                  <p className="font-mono text-[11px] text-slate-400">
                    {data.kpis.orderCount} đơn hợp lệ • AOV: {formatVnd(data.kpis.aov)}
                  </p>
                </CardContent>
              </Card>

              <Card className="border-slate-800 bg-slate-900/80">
                <CardContent className="space-y-2 p-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Lợi nhuận gộp &amp; Biên lãi</span>
                    <TrendingUp className="h-4 w-4 text-emerald-400" />
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-mono text-2xl font-extrabold text-emerald-400">
                      {formatVnd(data.kpis.netProfit)}
                    </p>
                    <DeltaBadge delta={data.kpis.profitDeltaPct} />
                  </div>
                  <p className="font-mono text-[11px] text-amber-300">
                    Biên lợi nhuận trung bình: {data.kpis.profitMarginPct}%
                  </p>
                </CardContent>
              </Card>

              <Card className="border-slate-800 bg-slate-900/80">
                <CardContent className="space-y-2 p-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Chuyển đổi từ Build PC</span>
                    <Activity className="h-4 w-4 text-purple-400" />
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-mono text-2xl font-extrabold text-purple-300">
                      {data.kpis.buildConversionPct}%
                    </p>
                    <DeltaBadge delta={data.kpis.conversionDeltaPct} />
                  </div>
                  <p className="font-mono text-[11px] text-slate-400">
                    Tỷ lệ đơn gắn PcBuild: {data.kpis.buildOrderSharePct}%
                  </p>
                </CardContent>
              </Card>

              <Card className="border-slate-800 bg-slate-900/80">
                <CardContent className="space-y-2 p-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Cảnh báo An toàn Vận hành</span>
                    <ShieldAlert className="h-4 w-4 text-rose-400" />
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-mono text-2xl font-extrabold text-rose-400">
                      {data.kpis.securityAlertCount}
                    </p>
                    <DeltaBadge delta={data.kpis.securityDeltaPct} inverseGood />
                  </div>
                  <p className="font-mono text-[11px] text-slate-400">
                    Sai checksum VNPay: {data.security.paymentIntegrity.invalidChecksumEvents} sự kiện ({data.security.paymentIntegrity.checksumErrorRatePct}%)
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* 3. Row 1: Category Revenue/Margin (Bar+Line) + Conversion Funnel */}
            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="border-slate-800 bg-slate-900/80 lg:col-span-7">
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="flex items-center gap-2 text-base text-slate-100">
                      <BarChart3 className="h-4 w-4 text-cyan-400" />
                      Doanh thu, Giá vốn &amp; Biên lợi nhuận theo Danh mục
                    </CardTitle>
                    <span className="text-[11px] text-slate-400">
                      Click cột để Cross-filter • Bấm nút dưới để Drill-down SKU
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <EChartsBox
                    option={categoryOption}
                    className="h-[320px] w-full"
                    onChartClick={handleCategoryChartClick}
                  />
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-800 pt-3">
                    <span className="mr-1 inline-flex items-center gap-1 text-[11px] text-slate-400">
                      <ZoomIn className="h-3.5 w-3.5 text-cyan-400" />
                      Drill-down SKU:
                    </span>
                    {data.categoryPerformance.map((c) => (
                      <Button
                        key={c.category}
                        type="button"
                        size="xs"
                        variant="outline"
                        onClick={() => void openDrilldown(c.category)}
                        className="border-slate-700 bg-slate-950 font-mono text-[11px] text-slate-200 hover:border-cyan-500/50 hover:text-cyan-300"
                      >
                        {c.category} ({c.marginPct}%)
                      </Button>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="border-slate-800 bg-slate-900/80 lg:col-span-5">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base text-slate-100">
                    <Activity className="h-4 w-4 text-purple-400" />
                    Phễu chuyển đổi Build PC → Mua hàng
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <EChartsBox option={funnelOption} className="h-[360px] w-full" />
                </CardContent>
              </Card>
            </div>

            {/* 4. Row 2: Market Basket Graph + Time-series UTM */}
            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="border-slate-800 bg-slate-900/80 lg:col-span-6">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="flex items-center gap-2 text-base text-slate-100">
                      <Network className="h-4 w-4 text-cyan-400" />
                      Mạng lưới Market Basket (Linh kiện mua kèm)
                    </CardTitle>
                    <Badge variant="outline" className="border-slate-700 font-mono text-[11px] text-slate-300">
                      {data.marketBasket.basketOrderCount} giỏ đa món
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <EChartsBox option={networkOption} className="h-[360px] w-full" />
                </CardContent>
              </Card>

              <Card className="border-slate-800 bg-slate-900/80 lg:col-span-6">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="flex items-center gap-2 text-base text-slate-100">
                      <TrendingUp className="h-4 w-4 text-emerald-400" />
                      Xu hướng Doanh thu theo Kênh UTM ({data.timeSeries.granularity === "day" ? "Ngày" : "Tháng"})
                    </CardTitle>
                    <span className="text-[11px] text-slate-400">
                      Click cột để lọc UTM
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <EChartsBox
                    option={timeSeriesOption}
                    className="h-[360px] w-full"
                    onChartClick={handleTimeSeriesClick}
                  />
                </CardContent>
              </Card>
            </div>

            {/* 5. Operational Security & Payment Integrity */}
            <Card className="border-slate-800 bg-slate-900/80">
              <CardHeader className="pb-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-base text-slate-100">
                      <ShieldCheck className="h-4 w-4 text-rose-400" />
                      Giám sát An toàn Vận hành &amp; Toàn vẹn Thanh toán VNPay
                    </CardTitle>
                    <p className="mt-1 text-xs text-slate-400">
                      Tổng giao dịch: <strong>{data.security.paymentIntegrity.totalPayments}</strong> •
                      Thất bại: <strong className="text-amber-300">{data.security.paymentIntegrity.failedPayments} ({data.security.paymentIntegrity.paymentErrorRatePct}%)</strong> •
                      Sai checksum VNPay: <strong className="text-rose-400">{data.security.paymentIntegrity.invalidChecksumEvents} ({data.security.paymentIntegrity.checksumErrorRatePct}%)</strong>
                    </p>
                  </div>

                  <Select value={severity} onValueChange={(v) => v && setSeverity(v)}>
                    <SelectTrigger className="w-44 border-slate-800 bg-slate-950 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="border-slate-800 bg-slate-950 text-slate-100">
                      <SelectItem value="ALL">Tất cả mức độ</SelectItem>
                      <SelectItem value="CRITICAL">CRITICAL</SelectItem>
                      <SelectItem value="HIGH">HIGH</SelectItem>
                      <SelectItem value="MEDIUM">MEDIUM</SelectItem>
                      <SelectItem value="LOW">LOW</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>

              <CardContent className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <EChartsBox
                    option={securityChartOption}
                    className="h-[280px] w-full"
                  />
                </div>

                <div className="max-h-[290px] overflow-y-auto rounded-xl border border-slate-800 lg:col-span-7">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-slate-800 bg-slate-950/70">
                        <TableHead className="text-xs text-slate-400">Thời gian</TableHead>
                        <TableHead className="text-xs text-slate-400">Mức độ</TableHead>
                        <TableHead className="text-xs text-slate-400">Loại sự kiện</TableHead>
                        <TableHead className="text-xs text-slate-400">IP / User</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="text-xs">
                      {data.security.logs.map((log) => (
                        <TableRow key={log.id} className="border-slate-800">
                          <TableCell className="whitespace-nowrap font-mono text-[11px] text-slate-400">
                            {new Date(log.createdAt).toLocaleString("vi-VN")}
                          </TableCell>
                          <TableCell>
                            <Badge
                              className={
                                log.severity === "CRITICAL"
                                  ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                                  : log.severity === "HIGH"
                                    ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                                    : log.severity === "MEDIUM"
                                      ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                                      : "bg-slate-800 text-slate-300"
                              }
                            >
                              {log.severity}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-slate-100">
                            {log.eventType}
                          </TableCell>
                          <TableCell className="font-mono text-[11px] text-slate-400">
                            {log.ipAddress || "—"}
                            {log.userEmail ? ` • ${log.userEmail}` : ""}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </>
        )
      )}

      {/* Drill-down Dialog for Category SKUs */}
      <Dialog
        open={Boolean(drilldownCategory)}
        onOpenChange={(open) => !open && setDrilldownCategory(null)}
      >
        <DialogContent className="max-h-[85vh] overflow-hidden border-slate-800 bg-slate-950 text-slate-100 sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-cyan-400">
              <ZoomIn className="h-5 w-5" />
              Chi tiết hiệu quả kinh doanh theo SKU — Danh mục {drilldownCategory}
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Khoảng thời gian: {range} • UTM: {utmSource}
            </DialogDescription>
          </DialogHeader>

          {drilldownLoading ? (
            <div className="flex h-48 items-center justify-center">
              <Loader2 className="h-7 w-7 animate-spin text-cyan-400" />
            </div>
          ) : (
            <div className="max-h-[60vh] overflow-y-auto rounded-xl border border-slate-800">
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-800 bg-slate-900">
                    <TableHead className="text-xs text-slate-400">SKU / Sản phẩm</TableHead>
                    <TableHead className="text-right text-xs text-slate-400">Tồn kho</TableHead>
                    <TableHead className="text-right text-xs text-slate-400">SL bán</TableHead>
                    <TableHead className="text-right text-xs text-slate-400">Doanh thu</TableHead>
                    <TableHead className="text-right text-xs text-slate-400">Lợi nhuận</TableHead>
                    <TableHead className="text-right text-xs text-slate-400">Biên lãi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="text-xs">
                  {drilldownSkus.map((sku) => (
                    <TableRow key={sku.id} className="border-slate-800">
                      <TableCell>
                        <Link
                          href={`/products/${sku.slug}`}
                          className="font-semibold text-slate-100 hover:text-cyan-300"
                        >
                          {sku.name}
                        </Link>
                        <p className="font-mono text-[11px] text-slate-400">
                          {sku.sku} • {sku.brand}
                        </p>
                      </TableCell>
                      <TableCell className="text-right font-mono text-slate-200">
                        {sku.stockQty}
                      </TableCell>
                      <TableCell className="text-right font-mono font-bold text-cyan-300">
                        {sku.unitsSold}
                      </TableCell>
                      <TableCell className="text-right font-mono text-slate-100">
                        {formatVnd(sku.revenue)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-emerald-400">
                        {formatVnd(sku.profit)}
                      </TableCell>
                      <TableCell className="text-right font-mono font-bold text-amber-300">
                        {sku.marginPct}%
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
