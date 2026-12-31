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
import type {
  MarketBasketNode,
  MarketBasketEdge,
  MarketBasketPair,
} from "@/lib/market-basket";
interface AnalyticsResponse {
  filters: {
    range: string;
    category: string;
    utmSource: string;
    severity: string;
  };
    kpis: {
    totalRevenue: number;
    totalCost: number;
    revenueDeltaPct: number | null;
    grossProfit: number;
    profitMarginPct: number;
    profitDeltaPct: number | null;
    orderCount: number;
    unitsSold: number;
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
    revenueSharePct: number;
  }>;
    marketBasket: {
    totalOrderCount: number;
    basketOrderCount: number;
    singleProductOrderCount: number;
    multiProductOrderPct: number;
    uniqueProductCount: number;
    totalPairCount: number;
    nodes: MarketBasketNode[];
    edges: MarketBasketEdge[];
    topPairs: MarketBasketPair[];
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
  estimatedMarginPct: number;
  hasSales: boolean;
  hasRevenue: boolean;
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
   if (delta === null) {
    return (
      <span
        title="Không thể tính tăng trưởng do kỳ trước bằng 0"
        className="rounded-md bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-slate-400"
      >
        N/A
      </span>
    );
  }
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
    setDrilldownSkus([]);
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

    const maxEdgeCount = Math.max(
      1,
      ...edges.map((e) => e.count),
    );

    const maxNodeOrders = Math.max(
      1,
      ...nodes.map((n) => n.orderCount),
    );

    const categoryIndex = new Map<string, number>();

    const categories = Array.from(
      new Set(nodes.map((n) => n.category)),
    ).map((cat, idx) => {
      categoryIndex.set(cat, idx);

      return {
        name: cat,
        itemStyle: {
          color: CATEGORY_COLORS[cat] || "#38bdf8",
        },
      };
    });

    const nodeLookup = new Map(
      nodes.map((n) => [n.id, n]),
    );

    return {
      backgroundColor: "transparent",

      animationDurationUpdate: 500,

      tooltip: {
        trigger: "item",
        renderMode: "richText",
        confine: true,
        backgroundColor: "#020617",
        borderColor: "#334155",
        padding: 12,

        textStyle: {
          color: "#f8fafc",
          fontSize: 12,
          lineHeight: 22,
        },

        formatter: (params: unknown) => {
          const p = params as {
            dataType?: string;
            data?: {
              id?: string;
              source?: string;
              target?: string;
              value?: number;
              supportPct?: number;
              confidenceAB?: number;
              confidenceBA?: number;
              lift?: number;
            };
          };

          if (p.dataType === "edge" && p.data) {
            const source = nodeLookup.get(
              p.data.source || "",
            );

            const target = nodeLookup.get(
              p.data.target || "",
            );

            return [
              "CẶP LINH KIỆN MUA KÈM",
              `A: ${source?.sku || p.data.source}`,
              `B: ${target?.sku || p.data.target}`,
              "",
              `Số đơn mua cùng: ${p.data.value}`,
              `Support: ${p.data.supportPct}%`,
              `Confidence A → B: ${p.data.confidenceAB}%`,
              `Confidence B → A: ${p.data.confidenceBA}%`,
              `Lift: ${p.data.lift}`,
            ].join("\n");
          }

          const node = nodeLookup.get(
            p.data?.id || "",
          );

          if (!node) return "";

          return [
            `Danh mục: ${node.category}`,
            `SKU: ${node.sku}`,
            node.name,
            `Xuất hiện trong: ${node.orderCount} đơn`,
          ].join("\n");
        },
      },

      legend: {
        type: "scroll",
        data: categories.map((c) => c.name),
        bottom: 8,
        left: "center",
        itemWidth: 12,
        itemHeight: 12,
        itemGap: 14,

        textStyle: {
          color: "#94a3b8",
          fontSize: 11,
        },

        pageTextStyle: {
          color: "#94a3b8",
        },

        pageIconColor: "#22d3ee",
        pageIconInactiveColor: "#475569",
      },

      series: [
        {
          type: "graph",
          layout: "force",

          left: 30,
          right: 30,
          top: 25,
          bottom: 65,

          roam: true,
          draggable: true,

          scaleLimit: {
            min: 0.5,
            max: 3,
          },

          force: {
            repulsion: 350,
            gravity: 0.12,
            edgeLength: [90, 180],
            friction: 0.6,
            layoutAnimation: true,
          },

          label: {
            show: false,
          },

          emphasis: {
            focus: "adjacency",

            label: {
              show: true,
              color: "#f8fafc",
              fontSize: 11,
              position: "top",
            },

            lineStyle: {
              opacity: 1,
            },
          },

          categories,

          data: nodes.map((n) => ({
            id: n.id,
            name: n.sku,
            category: categoryIndex.get(n.category) ?? 0,

            symbolSize:
              18 + (n.orderCount / maxNodeOrders) * 26,

            value: n.orderCount,

            itemStyle: {
              borderColor: "#0f172a",
              borderWidth: 2,
            },
          })),

          links: edges.map((e) => ({
            source: e.source,
            target: e.target,
            value: e.count,

            supportPct: e.supportPct,
            confidenceAB: e.confidenceAB,
            confidenceBA: e.confidenceBA,
            lift: e.lift,

            lineStyle: {
              width: 1 + (e.count / maxEdgeCount) * 4,
              curveness: 0.12,
              opacity: 0.45,
              color: "#38bdf8",
            },
          })),
        },
      ],
    };
  }, [data]);



  
  // ==================== 2. Category Financial Performance ====================
  const categoryOption = useMemo<EChartsOption>(() => {
    if (!data) return {};

    const rows = data.categoryPerformance;

    return {
      backgroundColor: "transparent",
            color: [
        "#06b6d4",
        "#64748b",
        "#10b981",
        "#fbbf24",
      ],

      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        renderMode: "richText",
        confine: true,
        backgroundColor: "#020617",
        borderColor: "#334155",
        padding: 12,

        textStyle: {
          color: "#f8fafc",
          fontSize: 12,
          lineHeight: 22,
        },

        formatter: (params: unknown) => {
          const arr = Array.isArray(params) ? params : [];

          const idx =
            (arr[0] as { dataIndex?: number } | undefined)
              ?.dataIndex ?? 0;

          const row = rows[idx];

          if (!row) return "";

          return [
            `DANH MỤC: ${row.category}`,
            "",
            `Doanh thu: ${formatVnd(row.revenue)}`,
            `Giá vốn: ${formatVnd(row.cost)}`,
            `Lợi nhuận gộp: ${formatVnd(row.profit)}`,
            `Biên lợi nhuận: ${row.marginPct.toFixed(2)}%`,
            `Tỷ trọng doanh thu: ${row.revenueSharePct.toFixed(2)}%`,
            "",
            `Số đơn hàng: ${row.orderCount}`,
            `Số lượng sản phẩm: ${row.unitsSold}`,
            `AOV: ${formatVnd(row.aov)}`,
            "",
            "Bấm vào cột để lọc danh mục",
          ].join("\n");
        },
      },

      legend: {
        type: "scroll",
        bottom: 5,
        left: "center",
        data: [
          "Doanh thu",
          "Giá vốn",
          "Lợi nhuận gộp",
          "Biên lợi nhuận",
        ],
        textStyle: {
          color: "#94a3b8",
          fontSize: 11,
        },
      },

      grid: {
        left: 65,
        right: 65,
        top: 45,
        bottom: 70,
      },

      xAxis: {
        type: "category",
        data: rows.map((r) => r.category),

        axisLabel: {
          color: "#cbd5e1",
          fontSize: 11,
          interval: 0,
          rotate: 25,
        },

        axisLine: {
          lineStyle: { color: "#334155" },
        },
      },

      yAxis: [
        {
          type: "value",
          name: "Triệu đồng",
          nameTextStyle: {
            color: "#94a3b8",
            fontSize: 11,
          },
          axisLabel: {
            color: "#94a3b8",
            fontSize: 11,
          },
          splitLine: {
            lineStyle: { color: "#1e293b" },
          },
        },
        {
          type: "value",
          name: "Biên lợi nhuận (%)",
          nameTextStyle: {
            color: "#fbbf24",
            fontSize: 11,
          },
          axisLabel: {
            color: "#fbbf24",
            fontSize: 11,
            formatter: "{value}%",
          },
          splitLine: { show: false },
        },
      ],

      series: [
        {
          name: "Doanh thu",
          type: "bar",
          barMaxWidth: 32,

          data: rows.map((r) => ({
            value: r.revenue / 1_000_000,
            itemStyle: {
              color: "#06b6d4",
              opacity:
                category === "ALL" || category === r.category
                  ? 1
                  : 0.25,
            },
          })),
        },
        {
          name: "Giá vốn",
          type: "bar",
          barMaxWidth: 32,

          data: rows.map((r) => ({
            value: r.cost / 1_000_000,
            itemStyle: {
              color: "#64748b",
              opacity:
                category === "ALL" || category === r.category
                  ? 1
                  : 0.25,
            },
          })),
        },
        {
          name: "Lợi nhuận gộp",
          type: "bar",
          barMaxWidth: 32,

          data: rows.map((r) => ({
            value: r.profit / 1_000_000,
            itemStyle: {
              color: r.profit >= 0 ? "#10b981" : "#f43f5e",
              opacity:
                category === "ALL" || category === r.category
                  ? 1
                  : 0.25,
            },
          })),
        },
        {
          name: "Biên lợi nhuận",
          type: "line",
          yAxisIndex: 1,
          smooth: false,
          symbol: "circle",
          symbolSize: 8,

          itemStyle: {
            color: "#fbbf24",
          },

          lineStyle: {
            width: 3,
            color: "#fbbf24",
          },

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
      renderMode: "richText",
      confine: true,
      backgroundColor: "#020617",
      borderColor: "#1e293b",
      textStyle: {
        color: "#f8fafc",
        fontSize: 12,
      },
      formatter: (params: unknown) => {
        const p = params as { dataIndex?: number };
        const index = p.dataIndex ?? 0;
        const row = rows[index];

        if (!row) return "";

        const previousCount =
          index === 0
            ? row.count
            : rows[index - 1].count;

        const dropOffCount = Math.max(
          0,
          previousCount - row.count,
        );

        const dropOffPct =
          previousCount > 0
            ? (dropOffCount / previousCount) * 100
            : 0;

        return [
          row.label,
          `Số phiên: ${row.count.toLocaleString("vi-VN")}`,
          `Chuyển đổi tổng thể: ${row.overallConversionPct.toFixed(2)}%`,
          `Chuyển đổi từng bước: ${row.stepConversionPct.toFixed(2)}%`,
          `Số phiên rời bỏ: ${dropOffCount}`,
          `Tỷ lệ rời bỏ: ${dropOffPct.toFixed(2)}%`,
        ].join("\n");
      },
    },

    color: [
      "#22d3ee",
      "#38bdf8",
      "#818cf8",
      "#c084fc",
      "#10b981",
    ],

    series: [
      {
        name: "Phễu Build PC",
        type: "funnel",
        left: "5%",
        top: 16,
        bottom: 16,
        width: "90%",
        min: 0,
        max: Math.max(rows[0]?.count ?? 0, 1),
        minSize: "35%",
        maxSize: "100%",
        sort: "none",
        gap: 6,

        label: {
          show: true,
          position: "inside",
          color: "#020617",
          fontWeight: "bold",
          fontSize: 12,

          formatter: (params: unknown) => {
            const p = params as { dataIndex?: number };
            const row = rows[p.dataIndex ?? 0];

            if (!row) return "";

            return (
              `${row.label}\n` +
              `${row.count} phiên (${row.overallConversionPct.toFixed(1)}%)`
            );
          },
        },

        itemStyle: {
          borderColor: "#020617",
          borderWidth: 1,
        },

        data: rows.map((r) => ({
          name: r.label,
          value: r.count,
        })),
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
              100% MySQL Real-time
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
                                    <div className="space-y-1 font-mono text-[11px] text-slate-400">
                    <p>
                      {data.kpis.orderCount} đơn • {data.kpis.unitsSold} sản phẩm
                    </p>
                    <p>
                      AOV: {formatVnd(data.kpis.aov)}
                    </p>
                  </div>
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
                      {formatVnd(data.kpis.grossProfit)}
                    </p>
                    <DeltaBadge delta={data.kpis.profitDeltaPct} />
                  </div>
                                    <div className="space-y-1 font-mono text-[11px]">
                    <p className="text-slate-400">
                      Tổng giá vốn: {formatVnd(data.kpis.totalCost)}
                    </p>
                    <p className="text-amber-300">
                      Biên lợi nhuận gộp: {data.kpis.profitMarginPct.toFixed(2)}%
                    </p>
                  </div>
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
                    className="h-[420px] w-full"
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

    <p className="text-xs text-slate-400">
      Phân tích hành trình theo phiên truy cập duy nhất
    </p>
  </CardHeader>

  <CardContent className="space-y-4">
    {(data.funnel[0]?.count ?? 0) > 0 ? (
      <>
        <EChartsBox
          option={funnelOption}
          className="h-[360px] w-full"
        />

        <div className="overflow-x-auto rounded-lg border border-slate-800">
          <Table>
            <TableHeader>
              <TableRow className="border-slate-800">
                <TableHead className="text-slate-400">
                  Giai đoạn
                </TableHead>
                <TableHead className="text-right text-slate-400">
                  Số phiên
                </TableHead>
                <TableHead className="text-right text-slate-400">
                  Chuyển đổi bước
                </TableHead>
                <TableHead className="text-right text-slate-400">
                  Rời bỏ
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {data.funnel.map((step, index) => {
                const previousCount =
                  index === 0
                    ? step.count
                    : data.funnel[index - 1].count;

                const dropOffCount = Math.max(
                  0,
                  previousCount - step.count,
                );

                return (
                  <TableRow
                    key={step.step}
                    className="border-slate-800"
                  >
                    <TableCell className="text-xs text-slate-200">
                      {step.label}
                    </TableCell>

                    <TableCell className="text-right font-medium text-slate-100">
                      {step.count}
                    </TableCell>

                    <TableCell className="text-right text-emerald-400">
                      {step.stepConversionPct.toFixed(2)}%
                    </TableCell>

                    <TableCell className="text-right text-rose-400">
                      {dropOffCount}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </>
    ) : (
      <div className="flex h-[360px] flex-col items-center justify-center gap-3 text-center">
        <Activity className="h-10 w-10 text-slate-600" />

        <p className="font-medium text-slate-300">
          Chưa có dữ liệu chuyển đổi Build PC
        </p>

        <p className="max-w-xs text-xs text-slate-500">
          Không tìm thấy phiên bắt đầu Build PC trong
          khoảng thời gian và nguồn UTM đã chọn.
        </p>
      </div>
    )}

    <div className="space-y-1 rounded-lg border border-slate-800 bg-slate-950/40 p-3 text-xs leading-relaxed text-slate-400">
      <p>
        • Mỗi phiên chỉ được tính một lần tại mỗi giai đoạn.
      </p>
      <p>
        • Các sự kiện phải diễn ra theo đúng trình tự.
      </p>
      <p>
        • Áp dụng bộ lọc thời gian và nguồn UTM,
        không áp dụng bộ lọc danh mục.
      </p>
      <p>
        • Ghi nhận mua hàng không đồng nghĩa với
        thanh toán thành công.
      </p>
    </div>
  </CardContent>
</Card>
</div>

            {/* 4. Row 2: Market Basket Graph + Time-series UTM */}

            {/* Category Financial Analysis Table */}
            <Card className="min-w-0 border-slate-800 bg-slate-900/80">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base text-slate-100">
                  <BarChart3 className="h-4 w-4 text-emerald-400" />
                  Bảng phân tích tài chính theo danh mục
                </CardTitle>

                <p className="text-xs text-slate-400">
                  So sánh hiệu quả kinh doanh của từng nhóm linh kiện.
                </p>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="overflow-x-auto rounded-xl border border-slate-800">
                  <Table>
                    <TableHeader className="bg-slate-950">
                      <TableRow className="border-slate-800">
                        <TableHead>Danh mục</TableHead>
                        <TableHead className="text-right">
                          Doanh thu
                        </TableHead>
                        <TableHead className="text-right">
                          Giá vốn
                        </TableHead>
                        <TableHead className="text-right">
                          Lợi nhuận gộp
                        </TableHead>
                        <TableHead className="text-right">
                          Biên lợi nhuận
                        </TableHead>
                        <TableHead className="text-right">
                          Tỷ trọng DT
                        </TableHead>
                        <TableHead className="text-right">
                          Số đơn
                        </TableHead>
                        <TableHead className="text-right">
                          SL sản phẩm
                        </TableHead>
                        <TableHead>Chi tiết</TableHead>
                      </TableRow>
                    </TableHeader>

                    <TableBody>
                      {[...data.categoryPerformance]
                        .sort((a, b) => b.revenue - a.revenue)
                        .map((row) => (
                          <TableRow
                            key={row.category}
                            className={`border-slate-800 ${
                              category === row.category
                                ? "bg-cyan-500/10"
                                : "hover:bg-slate-800/40"
                            }`}
                          >
                            <TableCell>
                              <button
                                type="button"
                                onClick={() =>
                                  setCategory((prev) =>
                                    prev === row.category
                                      ? "ALL"
                                      : row.category,
                                  )
                                }
                                className="font-semibold hover:underline"
                                style={{
                                  color:
                                    CATEGORY_COLORS[row.category] ||
                                    "#cbd5e1",
                                }}
                              >
                                {row.category}
                              </button>
                            </TableCell>

                            <TableCell className="text-right font-mono text-cyan-400">
                              {formatVnd(row.revenue)}
                            </TableCell>

                            <TableCell className="text-right font-mono text-slate-300">
                              {formatVnd(row.cost)}
                            </TableCell>

                            <TableCell
                              className={`text-right font-mono font-semibold ${
                                row.profit >= 0
                                  ? "text-emerald-400"
                                  : "text-rose-400"
                              }`}
                            >
                              {formatVnd(row.profit)}
                            </TableCell>

                            <TableCell
                              className={`text-right font-mono ${
                                row.marginPct < 0
                                  ? "text-rose-400"
                                  : "text-amber-300"
                              }`}
                            >
                              {row.revenue > 0
                                ? `${row.marginPct.toFixed(2)}%`
                                : "N/A"}
                            </TableCell>

                            <TableCell className="text-right font-mono text-purple-300">
                              {row.revenueSharePct.toFixed(2)}%
                            </TableCell>

                            <TableCell className="text-right font-mono">
                              {row.orderCount}
                            </TableCell>

                            <TableCell className="text-right font-mono">
                              {row.unitsSold}
                            </TableCell>

                            <TableCell>
                              <Button
                                type="button"
                                size="xs"
                                variant="outline"
                                onClick={() =>
                                  void openDrilldown(row.category)
                                }
                                className="gap-1 border-slate-700 bg-slate-950 text-xs"
                              >
                                <ZoomIn className="h-3.5 w-3.5" />
                                SKU
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                </div>

                <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3 text-xs leading-relaxed text-slate-400">
                  <p>
                    • Doanh thu và giá vốn được tính theo đơn giá
                    tại thời điểm đặt hàng, không sử dụng giá hiện tại.
                  </p>
                  <p>
                    • Lợi nhuận gộp = Doanh thu - Giá vốn.
                  </p>
                  <p>
                    • Biên lợi nhuận = Lợi nhuận gộp / Doanh thu × 100%.
                  </p>
                  <p>
                    • Phạm vi phân tích gồm các đơn hàng có sản phẩm
                    và chưa bị hủy, không đồng nghĩa với doanh thu
                    đã thu tiền.
                  </p>
                  <p>
                    • Bảng hiển thị tất cả danh mục trong khoảng
                    thời gian và nguồn UTM đã chọn.
                    Bấm tên danh mục để Cross-filter.
                  </p>
                </div>
              </CardContent>
            </Card>


            <div className="grid gap-6 lg:grid-cols-12">
              
              <Card className="min-w-0 border-slate-800 bg-slate-900/80 lg:col-span-12">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base text-slate-100">
                    <Network className="h-4 w-4 text-cyan-400" />
                    Mạng lưới Market Basket — Linh kiện mua kèm
                  </CardTitle>

                  <p className="text-xs text-slate-400">
                    Phân tích các cặp linh kiện xuất hiện trong cùng đơn hàng.
                  </p>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {[
                      {
                        label: "Tổng đơn phân tích",
                        value: data.marketBasket.totalOrderCount,
                        color: "text-cyan-400",
                      },
                      {
                        label: "Đơn đa món",
                        value: data.marketBasket.basketOrderCount,
                        color: "text-emerald-400",
                      },
                      {
                        label: "Tỷ lệ đơn đa món",
                        value: `${data.marketBasket.multiProductOrderPct}%`,
                        color: "text-purple-400",
                      },
                      {
                        label: "Số cặp linh kiện",
                        value: data.marketBasket.totalPairCount,
                        color: "text-amber-400",
                      },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="rounded-xl border border-slate-800 bg-slate-950/60 p-4"
                      >
                        <p className="text-xs text-slate-400">
                          {item.label}
                        </p>
                        <p
                          className={`mt-2 font-mono text-2xl font-bold ${item.color}`}
                        >
                          {item.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  {data.marketBasket.edges.length > 0 ? (
                    <>
                      <div className="rounded-xl border border-slate-800 bg-slate-950/40">
                        <EChartsBox
                          option={networkOption}
                          className="h-[500px] w-full"
                        />
                      </div>

                      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-400">
                        <span>
                          Node: {data.marketBasket.nodes.length}
                        </span>
                        <span>
                          Liên kết: {data.marketBasket.edges.length}
                        </span>
                        <span>
                          Sản phẩm trong tập dữ liệu:{" "}
                          {data.marketBasket.uniqueProductCount}
                        </span>
                      </div>

                      <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3 text-xs leading-relaxed text-slate-400">
                        <p>
                          • Kích thước node thể hiện số đơn chứa linh kiện.
                        </p>
                        <p>
                          • Độ dày liên kết thể hiện số đơn chứa đồng thời hai linh kiện.
                        </p>
                        <p>
                          • Rê chuột để xem Support, Confidence và Lift.
                        </p>
                        <p>
                          • Cuộn chuột để thu phóng, kéo thả để di chuyển node.
                        </p>
                      </div>
                    </>
                  ) : (
                    <div className="flex h-64 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-slate-700 text-slate-400">
                      <Network className="h-9 w-9 text-slate-600" />
                      <p className="text-sm">
                        Không có cặp linh kiện phù hợp với bộ lọc.
                      </p>
                    </div>
                  )}

                  <p className="text-[11px] leading-relaxed text-slate-500">
                    Phạm vi phân tích: đơn hàng có sản phẩm và chưa bị hủy.
                    Support được tính trên toàn bộ đơn thuộc khoảng thời gian
                    và nguồn UTM đã chọn. Bộ lọc danh mục chỉ giới hạn các
                    cặp linh kiện hiển thị.
                  </p>
                </CardContent>
              </Card>

              {/* Market Basket - Top Product Pairs */}
              <Card className="min-w-0 border-slate-800 bg-slate-900/80 lg:col-span-12">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base text-slate-100">
                    <BarChart3 className="h-4 w-4 text-cyan-400" />
                    Xếp hạng các cặp linh kiện mua kèm
                  </CardTitle>

                  <p className="text-xs text-slate-400">
                    Hiển thị {data.marketBasket.topPairs.length}/
                    {data.marketBasket.totalPairCount} cặp linh kiện,
                    sắp xếp theo số đơn mua cùng giảm dần.
                  </p>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="max-h-[480px] overflow-auto rounded-xl border border-slate-800">
                    <Table>
                      <TableHeader className="sticky top-0 z-10 bg-slate-950">
                        <TableRow className="border-slate-800">
                          <TableHead className="text-xs text-slate-400">
                            Hạng
                          </TableHead>
                          <TableHead className="text-xs text-slate-400">
                            Linh kiện A
                          </TableHead>
                          <TableHead className="text-xs text-slate-400">
                            Linh kiện B
                          </TableHead>
                          <TableHead className="whitespace-nowrap text-right text-xs text-slate-400">
                            Số đơn
                          </TableHead>
                          <TableHead className="text-right text-xs text-slate-400">
                            Support
                          </TableHead>
                          <TableHead className="whitespace-nowrap text-right text-xs text-slate-400">
                            Confidence A → B
                          </TableHead>
                          <TableHead className="whitespace-nowrap text-right text-xs text-slate-400">
                            Confidence B → A
                          </TableHead>
                          <TableHead className="text-right text-xs text-slate-400">
                            Lift
                          </TableHead>
                        </TableRow>
                      </TableHeader>

                      <TableBody>
                        {data.marketBasket.topPairs.length === 0 ? (
                          <TableRow className="border-slate-800">
                            <TableCell
                              colSpan={8}
                              className="py-10 text-center text-sm text-slate-400"
                            >
                              Không có cặp linh kiện phù hợp.
                            </TableCell>
                          </TableRow>
                        ) : (
                          data.marketBasket.topPairs.map((pair, index) => (
                            <TableRow
                              key={`${pair.source}-${pair.target}`}
                              className="border-slate-800 hover:bg-slate-800/40"
                            >
                              <TableCell className="font-mono text-slate-400">
                                {index + 1}
                              </TableCell>

                              <TableCell className="min-w-[180px] whitespace-normal">
                                <p className="text-xs font-semibold text-slate-100">
                                  {pair.productA.name}
                                </p>
                                <p className="mt-1 font-mono text-[11px] text-slate-400">
                                  {pair.productA.sku}
                                </p>
                                <span
                                  className="text-[11px]"
                                  style={{
                                    color:
                                      CATEGORY_COLORS[pair.productA.category] ||
                                      "#94a3b8",
                                  }}
                                >
                                  {pair.productA.category}
                                </span>
                              </TableCell>

                              <TableCell className="min-w-[180px] whitespace-normal">
                                <p className="text-xs font-semibold text-slate-100">
                                  {pair.productB.name}
                                </p>
                                <p className="mt-1 font-mono text-[11px] text-slate-400">
                                  {pair.productB.sku}
                                </p>
                                <span
                                  className="text-[11px]"
                                  style={{
                                    color:
                                      CATEGORY_COLORS[pair.productB.category] ||
                                      "#94a3b8",
                                  }}
                                >
                                  {pair.productB.category}
                                </span>
                              </TableCell>

                              <TableCell className="text-right font-mono font-bold text-cyan-400">
                                {pair.count}
                              </TableCell>

                              <TableCell className="text-right font-mono text-slate-200">
                                {pair.supportPct.toFixed(2)}%
                              </TableCell>

                              <TableCell className="text-right font-mono text-purple-300">
                                {pair.confidenceAB.toFixed(2)}%
                              </TableCell>

                              <TableCell className="text-right font-mono text-purple-300">
                                {pair.confidenceBA.toFixed(2)}%
                              </TableCell>

                              <TableCell
                                className={`text-right font-mono font-bold ${
                                  pair.lift > 1
                                    ? "text-emerald-400"
                                    : pair.lift < 1
                                      ? "text-amber-400"
                                      : "text-slate-300"
                                }`}
                              >
                                {pair.lift.toFixed(4)}
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>

                  <div className="grid gap-3 text-xs text-slate-400 md:grid-cols-3">
                    <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
                      <p className="mb-1 font-semibold text-cyan-400">
                        Support
                      </p>
                      Tỷ lệ đơn hàng chứa đồng thời cả hai linh kiện
                      trên tổng số đơn được phân tích.
                    </div>

                    <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
                      <p className="mb-1 font-semibold text-purple-400">
                        Confidence
                      </p>
                      Tỷ lệ đơn chứa B trong các đơn chứa A,
                      hoặc ngược lại.
                    </div>

                    <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
                      <p className="mb-1 font-semibold text-emerald-400">
                        Lift
                      </p>
                      Lớn hơn 1: liên hệ dương.
                      Bằng 1: độc lập theo tần suất quan sát.
                      Nhỏ hơn 1: liên hệ âm.
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-500">
                    Các chỉ số phản ánh mối liên hệ trong dữ liệu
                    lịch sử, không khẳng định quan hệ nhân quả.
                    Cần xem xét số đơn mua cùng trước khi đề xuất
                    chương trình bán kèm.
                  </p>
                </CardContent>
              </Card>



              <Card className="min-w-0 border-slate-800 bg-slate-900/80 lg:col-span-12">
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
        onOpenChange={(open) =>
          !open && setDrilldownCategory(null)
        }
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto border-slate-800 bg-slate-950 text-slate-100 sm:max-w-6xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-cyan-400">
              <ZoomIn className="h-5 w-5" />
              Chi tiết hiệu quả kinh doanh theo SKU — {drilldownCategory}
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
            <div className="min-w-0 space-y-4">

              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {[
                  {
                    label: "Tổng SKU",
                    value: drilldownSkus.length,
                    color: "text-cyan-400",
                  },
                  {
                    label: "SKU có bán",
                    value: drilldownSkus.filter(
                      (sku) => sku.hasSales,
                    ).length,
                    color: "text-emerald-400",
                  },
                  {
                    label: "Tổng doanh thu",
                    value: formatVnd(
                      drilldownSkus.reduce(
                        (sum, sku) => sum + sku.revenue,
                        0,
                      ),
                    ),
                    color: "text-cyan-400",
                  },
                  {
                    label: "Tổng lợi nhuận gộp",
                    value: formatVnd(
                      drilldownSkus.reduce(
                        (sum, sku) => sum + sku.profit,
                        0,
                      ),
                    ),
                    color:
                      drilldownSkus.reduce(
                        (sum, sku) => sum + sku.profit,
                        0,
                      ) >= 0
                        ? "text-emerald-400"
                        : "text-rose-400",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-slate-800 bg-slate-900/70 p-3"
                  >
                    <p className="text-xs text-slate-400">
                      {item.label}
                    </p>
                    <p
                      className={`mt-2 break-words font-mono text-lg font-bold ${item.color}`}
                    >
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="max-h-[50vh] overflow-auto rounded-xl border border-slate-800">
                <Table>
                  <TableHeader className="sticky top-0 z-10 bg-slate-900">
                    <TableRow className="border-slate-800">
                      <TableHead>SKU / Sản phẩm</TableHead>
                      <TableHead className="text-right">
                        Tồn kho
                      </TableHead>
                      <TableHead className="text-right">
                        SL bán
                      </TableHead>
                      <TableHead className="text-right">
                        Doanh thu
                      </TableHead>
                      <TableHead className="text-right">
                        Giá vốn
                      </TableHead>
                      <TableHead className="text-right">
                        Lợi nhuận gộp
                      </TableHead>
                      <TableHead className="text-right">
                        Biên thực tế
                      </TableHead>
                      <TableHead className="text-right">
                        Biên dự kiến
                      </TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody className="text-xs">
                    {drilldownSkus.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={8}
                          className="py-10 text-center text-slate-400"
                        >
                          Không có dữ liệu sản phẩm.
                        </TableCell>
                      </TableRow>
                    ) : (
                      drilldownSkus.map((sku) => (
                        <TableRow
                          key={sku.id}
                          className="border-slate-800 hover:bg-slate-800/40"
                        >
                          <TableCell className="min-w-[200px] whitespace-normal">
                            <Link
                              href={`/products/${sku.slug}`}
                              className="font-semibold text-slate-100 hover:text-cyan-300"
                            >
                              {sku.name}
                            </Link>

                            <p className="mt-1 font-mono text-[11px] text-slate-400">
                              {sku.sku} • {sku.brand}
                            </p>

                            {!sku.hasSales && (
                              <span className="mt-1 inline-block text-[11px] text-slate-500">
                                Chưa phát sinh bán hàng
                              </span>
                            )}
                          </TableCell>

                          <TableCell className="text-right font-mono text-slate-200">
                            {sku.stockQty}
                          </TableCell>

                          <TableCell className="text-right font-mono font-bold text-cyan-300">
                            {sku.unitsSold}
                          </TableCell>

                          <TableCell className="text-right font-mono text-cyan-400">
                            {formatVnd(sku.revenue)}
                          </TableCell>

                          <TableCell className="text-right font-mono text-slate-300">
                            {formatVnd(sku.cost)}
                          </TableCell>

                          <TableCell
                            className={`text-right font-mono font-semibold ${
                              sku.profit >= 0
                                ? "text-emerald-400"
                                : "text-rose-400"
                            }`}
                          >
                            {formatVnd(sku.profit)}
                          </TableCell>

                          <TableCell
                            className={`text-right font-mono font-bold ${
                              !sku.hasRevenue
                                ? "text-slate-500"
                                : sku.marginPct < 0
                                  ? "text-rose-400"
                                  : "text-amber-300"
                            }`}
                          >
                            {sku.hasRevenue
                              ? `${sku.marginPct.toFixed(2)}%`
                              : "N/A"}
                          </TableCell>

                          <TableCell className="text-right font-mono text-purple-300">
                            {sku.salePrice > 0
                              ? `${sku.estimatedMarginPct.toFixed(2)}%`
                              : "N/A"}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 text-xs leading-relaxed text-slate-400">
                <p>
                  • Biên thực tế: tính từ doanh thu và giá vốn
                  tại thời điểm đặt hàng.
                </p>
                <p>
                  • Biên dự kiến: tính từ giá bán và giá vốn
                  hiện tại của sản phẩm.
                </p>
                <p>
                  • N/A: không có doanh thu dương để xác định
                  biên lợi nhuận.
                </p>
                <p>
                  • Số liệu không bao gồm đơn hàng đã hủy.
                  Tồn kho là số lượng hiện tại.
                </p>
              </div>

            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

