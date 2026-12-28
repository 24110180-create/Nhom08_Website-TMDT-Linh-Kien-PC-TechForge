"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  FileCode2,
  Filter,
  GitBranch,
  Layers,
  Lock,
  Network,
  RotateCcw,
  Server,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";

type ViewTab = "blueprint" | "spec";
type GraphMode = "network" | "sankey" | "chord";

const RANGES = ["7d", "30d", "90d", "180d"] as const;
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
] as const;
const UTM_LIST = [
  { key: "ALL", label: "Tất cả UTM" },
  { key: "seo_organic", label: "seo_organic" },
  { key: "user_share", label: "user_share" },
  { key: "social_ads", label: "social_ads" },
  { key: "email_remarketing", label: "email_remarketing" },
  { key: "direct", label: "direct" },
] as const;

const KPI_SLOTS = [
  {
    code: "KPI-01",
    title: "Tổng Doanh Thu",
    field: "kpis.totalRevenue",
    placeholder: "---.---.--- ₫",
    delta: "+--.-% vs kỳ trước",
    source: "Order (status <> CANCELLED)",
    accent: "text-cyan-400 border-cyan-500/30 bg-cyan-500/10",
    bars: [35, 48, 42, 65, 58, 78, 92],
  },
  {
    code: "KPI-02",
    title: "Lợi Nhuận Gộp & Biên %",
    field: "kpis.netProfit / profitMarginPct",
    placeholder: "---.---.--- ₫ (--.-%)",
    delta: "salePrice − costPrice",
    source: "OrderItem × Product",
    accent: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
    bars: [40, 44, 52, 50, 68, 72, 84],
  },
  {
    code: "KPI-03",
    title: "Chuyển Đổi Build PC",
    field: "kpis.buildConversionPct",
    placeholder: "--.-%",
    delta: "purchase / build_pc_start",
    source: "EventLog Funnel",
    accent: "text-violet-400 border-violet-500/30 bg-violet-500/10",
    bars: [95, 76, 58, 42, 31, 26, 22],
  },
  {
    code: "KPI-04",
    title: "Cảnh Báo An Toàn",
    field: "kpis.securityAlertCount",
    placeholder: "-- sự kiện",
    delta: "CRIT / HIGH / MED",
    source: "SecurityLog + Anomaly",
    accent: "text-amber-400 border-amber-500/30 bg-amber-500/10",
    bars: [18, 25, 14, 42, 28, 36, 20],
  },
];

const FUNNEL_BLUEPRINT = [
  { step: "build_pc_start", label: "Bắt đầu Build PC", width: "100%", pct: "100%" },
  { step: "build_pc_complete", label: "Hoàn tất 8 slot", width: "78%", pct: "78%" },
  { step: "add_to_cart", label: "Thêm vào giỏ hàng", width: "60%", pct: "60%" },
  { step: "begin_checkout", label: "Bắt đầu Checkout", width: "44%", pct: "44%" },
  { step: "purchase", label: "Thanh toán thành công", width: "31%", pct: "31%" },
];

const CATEGORY_BARS = [
  { code: "VGA", h: 92, m: "14%" },
  { code: "CPU", h: 74, m: "12%" },
  { code: "MAIN", h: 58, m: "16%" },
  { code: "RAM", h: 42, m: "21%" },
  { code: "SSD", h: 38, m: "19%" },
  { code: "PSU", h: 34, m: "24%" },
  { code: "CASE", h: 28, m: "27%" },
  { code: "COOL", h: 22, m: "29%" },
];

const SECURITY_ROWS_BLUEPRINT = [
  {
    time: "YYYY-MM-DD HH:mm",
    type: "INVALID_PAYMENT_CHECKSUM",
    severity: "CRITICAL",
    ip: "xxx.xxx.xxx.xxx",
    note: "Slot log: Sai vnp_SecureHash khi callback VNPay",
  },
  {
    time: "YYYY-MM-DD HH:mm",
    type: "UNAUTHORIZED_RBAC_ACCESS",
    severity: "HIGH",
    ip: "xxx.xxx.xxx.xxx",
    note: "Slot log: Role CUSTOMER truy cập /api/analytics",
  },
  {
    time: "YYYY-MM-DD HH:mm",
    type: "RATE_LIMIT_EXCEEDED",
    severity: "HIGH",
    ip: "xxx.xxx.xxx.xxx",
    note: "Slot log: Spam login / click ảo vượt ngưỡng",
  },
  {
    time: "YYYY-MM-DD HH:mm",
    type: "ABNORMAL_CANCELLATION",
    severity: "MEDIUM",
    ip: "Order Monitor",
    note: "Slot log: Tỷ lệ đơn CANCELLED tăng đột biến theo phiên/UTM",
  },
];

const CHECKLIST_ITEMS = [
  "Dữ liệu đầu vào (SV3 seed trong prisma/seed/): tối thiểu 50–100 sản phẩm và 200–500 bản ghi giao dịch theo chuỗi thời gian 3–6 tháng + EventLog + SecurityLog.",
  "Bảo mật RBAC (SV1): bảo vệ /admin/dashboard & /api/analytics/* chỉ cho ADMIN (trả 401/403 và ghi UNAUTHORIZED_RBAC_ACCESS vào SecurityLog).",
  "4 KPI Cards động: Doanh thu, Lợi nhuận gộp & Biên %, Tỷ lệ chuyển đổi Build PC, Số cảnh báo an toàn (có % so sánh với kỳ trước).",
  "Biểu đồ 1 (Bắt buộc Đề tài 3): Biểu đồ mạng (Network / Sankey hoặc Chord diagram) thể hiện các cặp linh kiện hay được mua kèm nhau từ OrderItem.",
  "Biểu đồ 2 (Bắt buộc Đề tài 3): Phân tích doanh thu, giá vốn & biên lợi nhuận theo 8 danh mục.",
  "Biểu đồ 3 (Bắt buộc Đề tài 3): Phễu chuyển đổi từ công cụ Build PC (build_pc_start → purchase) theo EventLog.",
  "Biểu đồ 4: Chuỗi thời gian doanh thu / traffic theo 5 kênh UTM (seo_organic, user_share, social_ads, email_remarketing, direct).",
  "Biểu đồ 5 & Bảng: Giám sát an toàn vận hành (lỗi checksum VNPay, đăng nhập sai, đơn hàng hủy CANCELLED bất thường, cảnh báo click ảo).",
  "Tính tương tác bắt buộc: Bộ lọc động + Cross-filtering (click vào danh mục / UTM trên 1 biểu đồ để lọc các biểu đồ khác) + Drill-down xuống từng SKU + Tooltip đa chiều.",
];

export function DashboardSkeleton() {
  const [tab, setTab] = useState<ViewTab>("blueprint");
  const [range, setRange] = useState<(typeof RANGES)[number]>("180d");
  const [category, setCategory] = useState<string>("ALL");
  const [utm, setUtm] = useState<string>("ALL");
  const [graphMode, setGraphMode] = useState<GraphMode>("network");
  const [selectedSkuHint, setSelectedSkuHint] = useState<string | null>(null);

  const resetFilters = () => {
    setRange("180d");
    setCategory("ALL");
    setUtm("ALL");
    setSelectedSkuHint(null);
  };

  return (
    <div className="space-y-5">
      {/* Top Executive Command Bar */}
      <header className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl">
        <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                KHUNG BI DASHBOARD · SV3 PHỤ TRÁCH
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-950 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                <Lock className="h-3 w-3 text-amber-400" />
                RBAC: ADMIN ONLY (SV1)
              </span>
              <span className="rounded-md border border-slate-800 bg-slate-950 px-2 py-0.5 font-mono text-[11px] text-cyan-300">
                /admin/dashboard
              </span>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              TechForge Analytics &amp; Security Command Center
            </h1>
            <p className="text-xs text-slate-400">
              Khung giao diện chuẩn Apache ECharts — SV3 nối dữ liệu từ{" "}
              <code className="text-cyan-300">GET /api/analytics</code> &amp;{" "}
              <code className="text-cyan-300">GET /api/analytics/drilldown</code> để kích hoạt biểu đồ thật.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-800 bg-slate-950 p-1">
              <button
                type="button"
                onClick={() => setTab("blueprint")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  tab === "blueprint"
                    ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                Khung Cockpit (5 Biểu đồ)
              </button>
              <button
                type="button"
                onClick={() => setTab("spec")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  tab === "spec"
                    ? "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-500/40"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <FileCode2 className="h-3.5 w-3.5" />
                Checklist PDF &amp; API Spec
              </button>
            </div>
          </div>
        </div>

        {/* Dynamic Filter Strip (Interactive Skeleton) */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
              <Filter className="h-3.5 w-3.5 text-cyan-400" />
              Bộ lọc động:
            </span>

            {/* Range pills */}
            <div className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-0.5">
              {RANGES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`rounded-md px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                    range === r
                      ? "bg-cyan-500 text-slate-950"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            {/* Category filter */}
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Lọc danh mục linh kiện"
              className="rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 focus:border-cyan-500 focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  Danh mục: {c}
                </option>
              ))}
            </select>

            {/* UTM filter */}
            <select
              value={utm}
              onChange={(e) => setUtm(e.target.value)}
              aria-label="Lọc nguồn UTM"
              className="rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 focus:border-cyan-500 focus:outline-none"
            >
              {UTM_LIST.map((u) => (
                <option key={u.key} value={u.key}>
                  UTM: {u.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(category !== "ALL" || utm !== "ALL" || selectedSkuHint) && (
              <span className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 font-mono text-[11px] text-cyan-300">
                Cross-filter active: {category} · {utm}
                {selectedSkuHint ? ` · Drill-down: ${selectedSkuHint}` : ""}
              </span>
            )}
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] text-slate-300 hover:border-slate-500 hover:text-white"
            >
              <RotateCcw className="h-3 w-3" />
              Đặt lại bộ lọc
            </button>
          </div>
        </div>
      </header>

      {tab === "blueprint" ? (
        <>
          {/* 4 KPI Slot Strip */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {KPI_SLOTS.map((kpi) => (
              <div
                key={kpi.code}
                className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70 p-4 transition hover:border-slate-700"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold tracking-wider text-slate-400">
                    {kpi.code} · {kpi.source}
                  </span>
                  <span
                    className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${kpi.accent}`}
                  >
                    SLOT
                  </span>
                </div>
                <p className="mt-2 text-xs font-medium text-slate-300">
                  {kpi.title}
                </p>
                <p className="mt-1 font-mono text-lg font-bold tracking-tight text-white">
                  {kpi.placeholder}
                </p>

                <div className="mt-3 flex items-end justify-between gap-2">
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
                    <ArrowUpRight className="h-3 w-3 text-emerald-400" />
                    {kpi.delta}
                  </span>
                  {/* Mini sparkline wireframe */}
                  <div className="flex h-6 items-end gap-0.5">
                    {kpi.bars.map((h, i) => (
                      <span
                        key={`${kpi.code}-${i}`}
                        style={{ height: `${h}%` }}
                        className="w-1.5 rounded-t bg-slate-700/90"
                      />
                    ))}
                  </div>
                </div>
                <p className="mt-2 border-t border-slate-800/80 pt-1.5 font-mono text-[10px] text-slate-500">
                  Field: {kpi.field}
                </p>
              </div>
            ))}
          </section>

          {/* Row 1: 7/5 Asymmetric Bento — Market Basket Network + Category Profit Margin */}
          <section className="grid gap-5 xl:grid-cols-12">
            {/* Chart 1: Network / Sankey / Chord (7 cols) */}
            <div className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/70 p-5 xl:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Network className="h-4 w-4 text-cyan-400" />
                    <h2 className="text-sm font-bold text-white">
                      1. Mạng lưới Linh kiện hay Mua kèm (Market Basket)
                    </h2>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Yêu cầu Đề tài 3: Network / Sankey / Chord diagram từ{" "}
                    <code className="text-cyan-300">OrderItem</code> (bấm node để Cross-filter).
                  </p>
                </div>

                <div className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-0.5">
                  {(["network", "sankey", "chord"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setGraphMode(m)}
                      className={`rounded-md px-2 py-1 font-mono text-[10px] font-semibold uppercase transition ${
                        graphMode === m
                          ? "bg-cyan-500/20 text-cyan-300"
                          : "text-slate-500 hover:text-slate-200"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* SVG Blueprint Canvas */}
              <div className="relative mt-4 flex-1 rounded-xl border border-dashed border-slate-700/80 bg-slate-950/70 p-4">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="font-mono">
                    ECharts Slot: <strong className="text-cyan-300">series.type = &quot;{graphMode}&quot;</strong>
                  </span>
                  <span className="font-mono text-slate-500">
                    Click node → lọc danh mục
                  </span>
                </div>

                <svg
                  viewBox="0 0 560 220"
                  className="mt-2 h-52 w-full"
                  role="img"
                  aria-label="Khung biểu đồ mạng các cặp linh kiện mua kèm"
                >
                  {/* Weighted edges */}
                  <g stroke="#22d3ee" strokeOpacity="0.28" fill="none">
                    <path d="M120,65 Q210,30 280,95" strokeWidth="5" />
                    <path d="M120,65 Q190,145 275,165" strokeWidth="4" />
                    <path d="M280,95 Q365,50 445,70" strokeWidth="6" />
                    <path d="M280,95 Q365,140 445,160" strokeWidth="4" />
                    <path d="M275,165 Q360,185 445,160" strokeWidth="3.5" />
                    <path d="M120,65 Q280,10 445,70" strokeWidth="2.5" strokeDasharray="4 4" />
                    <path d="M115,160 Q200,130 280,95" strokeWidth="3" />
                  </g>

                  {/* Interactive clickable category nodes */}
                  {[
                    { x: 120, y: 65, label: "CPU", r: 22, fill: "#0891b2" },
                    { x: 280, y: 95, label: "MAIN", r: 25, fill: "#0284c7" },
                    { x: 275, y: 165, label: "RAM", r: 20, fill: "#7c3aed" },
                    { x: 445, y: 70, label: "VGA", r: 26, fill: "#059669" },
                    { x: 445, y: 160, label: "PSU", r: 21, fill: "#d97706" },
                    { x: 115, y: 160, label: "SSD", r: 18, fill: "#4f46e5" },
                  ].map((node) => {
                    const active =
                      category === node.label ||
                      (category === "MAINBOARD" && node.label === "MAIN");
                    return (
                      <g
                        key={node.label}
                        className="cursor-pointer"
                        onClick={() =>
                          setCategory(
                            node.label === "MAIN" ? "MAINBOARD" : node.label,
                          )
                        }
                      >
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={node.r + (active ? 4 : 0)}
                          fill={node.fill}
                          fillOpacity={active ? 0.9 : 0.25}
                          stroke={active ? "#ffffff" : node.fill}
                          strokeWidth={active ? 2 : 1.5}
                        />
                        <text
                          x={node.x}
                          y={node.y + 4}
                          textAnchor="middle"
                          className="fill-slate-100 font-mono text-[10px] font-bold"
                        >
                          {node.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span>Độ dày cạnh = tần suất xuất hiện cùng 1 Order (supportPct)</span>
                  <span className="font-mono text-cyan-400">marketBasket.nodes / edges</span>
                </div>
              </div>
            </div>

            {/* Chart 2: Category Revenue & Profit Margin Combo (5 cols) */}
            <div className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/70 p-5 xl:col-span-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-emerald-400" />
                    <h2 className="text-sm font-bold text-white">
                      2. Biên Lợi Nhuận theo Danh mục
                    </h2>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Bar (Doanh thu &amp; Lợi nhuận) + Line (Biên %); click cột để Drill-down SKU.
                  </p>
                </div>
                <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                  Drill-down
                </span>
              </div>

              <div className="mt-4 flex flex-1 flex-col justify-between rounded-xl border border-dashed border-slate-700/80 bg-slate-950/70 p-4">
                <div className="flex items-center justify-between font-mono text-[11px] text-slate-400">
                  <span>categoryPerformance[]</span>
                  <span className="text-emerald-400">Click cột bất kỳ để thử</span>
                </div>

                <div className="my-4 flex h-44 items-end justify-between gap-2 border-b border-slate-800 px-1 pb-2">
                  {CATEGORY_BARS.map((bar) => {
                    const mappedCat =
                      bar.code === "MAIN"
                        ? "MAINBOARD"
                        : bar.code === "COOL"
                          ? "COOLER"
                          : bar.code;
                    const active = category === mappedCat;
                    return (
                      <button
                        key={bar.code}
                        type="button"
                        onClick={() => {
                          setCategory(mappedCat);
                          setSelectedSkuHint(`${mappedCat} (Top SKUs)`);
                        }}
                        className="group flex flex-1 flex-col items-center gap-1.5"
                        title={`Click để thử Cross-filter & Drill-down ${mappedCat}`}
                      >
                        <span className="font-mono text-[9px] text-emerald-400">
                          {bar.m}
                        </span>
                        <div className="flex h-32 w-full items-end justify-center">
                          <div
                            style={{ height: `${bar.h}%` }}
                            className={`w-full max-w-[24px] rounded-t-md transition ${
                              active
                                ? "bg-emerald-400 ring-2 ring-white/60"
                                : "bg-cyan-500/40 group-hover:bg-cyan-400/70"
                            }`}
                          />
                        </div>
                        <span className="font-mono text-[10px] text-slate-300">
                          {bar.code}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Cột: Doanh thu VND</span>
                  <span className="font-mono text-emerald-300">
                    GET /api/analytics/drilldown
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Row 2: 5/7 Asymmetric Bento — Build PC Funnel + UTM Time Series */}
          <section className="grid gap-5 xl:grid-cols-12">
            {/* Chart 3: Build PC Conversion Funnel (5 cols) */}
            <div className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/70 p-5 xl:col-span-5">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-violet-400" />
                <h2 className="text-sm font-bold text-white">
                  3. Phễu Chuyển Đổi Build PC
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                Yêu cầu Đề tài 3: Tỷ lệ rơi từng bước từ <code className="text-violet-300">EventLog</code>.
              </p>

              <div className="mt-4 flex-1 space-y-2.5 rounded-xl border border-dashed border-slate-700/80 bg-slate-950/70 p-4">
                {FUNNEL_BLUEPRINT.map((row, idx) => (
                  <div key={row.step} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-200">
                        {idx + 1}. {row.label}
                      </span>
                      <span className="font-mono text-[11px] text-violet-300">
                        {row.pct} · <code className="text-slate-500">{row.step}</code>
                      </span>
                    </div>
                    <div className="h-5 w-full overflow-hidden rounded-md bg-slate-900">
                      <div
                        style={{ width: row.width }}
                        className="h-full rounded-md bg-gradient-to-r from-violet-600/80 to-cyan-500/70"
                      />
                    </div>
                  </div>
                ))}
                <p className="pt-2 font-mono text-[10px] text-slate-500">
                  ECharts Slot: series.type = &quot;funnel&quot; · Nguồn: EventLog (3–6 tháng)
                </p>
              </div>
            </div>

            {/* Chart 4: UTM Time-Series (7 cols) */}
            <div className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/70 p-5 xl:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <GitBranch className="h-4 w-4 text-sky-400" />
                    <h2 className="text-sm font-bold text-white">
                      4. Chuỗi Thời Gian Doanh Thu &amp; Đơn hàng theo Kênh UTM
                    </h2>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400">
                    So sánh hiệu quả 5 kênh traffic theo ngày/tháng (200–500 đơn trong 3–6 tháng).
                  </p>
                </div>
                <span className="rounded border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 font-mono text-[10px] text-sky-300">
                  Range: {range}
                </span>
              </div>

              <div className="mt-4 flex flex-1 flex-col justify-between rounded-xl border border-dashed border-slate-700/80 bg-slate-950/70 p-4">
                <div className="flex flex-wrap gap-2">
                  {[
                    { name: "seo_organic", color: "bg-cyan-400" },
                    { name: "user_share", color: "bg-emerald-400" },
                    { name: "social_ads", color: "bg-violet-400" },
                    { name: "email_remarketing", color: "bg-amber-400" },
                    { name: "direct", color: "bg-slate-400" },
                  ].map((s) => (
                    <button
                      key={s.name}
                      type="button"
                      onClick={() => setUtm(utm === s.name ? "ALL" : s.name)}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] transition ${
                        utm === s.name
                          ? "border-white/50 bg-slate-800 text-white"
                          : "border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      <span className={`h-2 w-2 rounded-full ${s.color}`} />
                      {s.name}
                    </button>
                  ))}
                </div>

                {/* SVG Multi-line Time-Series Blueprint */}
                <svg
                  viewBox="0 0 600 160"
                  className="my-2 h-40 w-full"
                  role="img"
                  aria-label="Khung biểu đồ chuỗi thời gian theo UTM"
                >
                  <g stroke="#1e293b" strokeWidth="1">
                    <line x1="0" y1="35" x2="600" y2="35" />
                    <line x1="0" y1="75" x2="600" y2="75" />
                    <line x1="0" y1="115" x2="600" y2="115" />
                    <line x1="0" y1="145" x2="600" y2="145" />
                  </g>
                  <polyline
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth="2.5"
                    points="15,120 110,98 205,105 300,68 395,78 490,42 585,28"
                  />
                  <polyline
                    fill="none"
                    stroke="#34d399"
                    strokeWidth="2.5"
                    points="15,132 110,115 205,94 300,88 395,60 490,64 585,46"
                  />
                  <polyline
                    fill="none"
                    stroke="#a78bfa"
                    strokeWidth="2"
                    strokeDasharray="5 4"
                    points="15,138 110,126 205,118 300,104 395,96 490,82 585,74"
                  />
                </svg>

                <div className="flex items-center justify-between font-mono text-[10px] text-slate-500">
                  <span>Trục X: T07 → T12 (buckets[])</span>
                  <span>Click badge UTM phía trên để test Cross-filter</span>
                </div>
              </div>
            </div>
          </section>

          {/* Row 3: Full Width Security Ops & Anomaly Monitor */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-rose-400" />
                  <h2 className="text-sm font-bold text-white">
                    5. Trung Tâm Giám Sát An Toàn Vận Hành &amp; Bất Thường (Security Ops)
                  </h2>
                </div>
                <p className="mt-0.5 text-xs text-slate-400">
                  Theo dõi tỷ lệ lỗi thanh toán VNPay, log đăng nhập sai, truy cập RBAC trái phép,
                  đơn hủy <code className="text-rose-300">CANCELLED</code> bất thường &amp; cảnh báo click ảo.
                </p>
              </div>
              <span className="rounded border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 font-mono text-[10px] text-rose-300">
                Nguồn: SecurityLog + Order + EventLog
              </span>
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-12">
              {/* Left: Severity & Anomaly summary chart slot (4 cols) */}
              <div className="space-y-2.5 rounded-xl border border-dashed border-slate-700/80 bg-slate-950/70 p-4 lg:col-span-4">
                <p className="font-mono text-[11px] font-semibold text-slate-300">
                  Biểu đồ phân bố Cảnh báo &amp; Bất thường
                </p>
                {[
                  { label: "CRITICAL (Sai Checksum VNPay)", color: "bg-rose-500", w: "25%" },
                  { label: "HIGH (RBAC 403 / Rate Limit / Click ảo)", color: "bg-amber-500", w: "45%" },
                  { label: "MEDIUM (Login Failed / Đơn hủy bất thường)", color: "bg-yellow-500", w: "60%" },
                  { label: "LOW (Validation Error / Zod)", color: "bg-sky-500", w: "35%" },
                ].map((sev) => (
                  <div key={sev.label} className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-300">
                      <span>{sev.label}</span>
                      <span className="font-mono text-slate-500">--</span>
                    </div>
                    <div className="h-2 w-full rounded bg-slate-900">
                      <div className={`h-full rounded ${sev.color}/75`} style={{ width: sev.w }} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Right: SecurityLog table blueprint (8 cols) */}
              <div className="overflow-x-auto rounded-xl border border-dashed border-slate-700/80 bg-slate-950/70 p-4 lg:col-span-8">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 font-mono text-[11px] text-slate-400">
                      <th className="py-2 pr-3">Thời gian</th>
                      <th className="py-2 pr-3">Loại sự kiện</th>
                      <th className="py-2 pr-3">Mức độ</th>
                      <th className="py-2 pr-3">IP / Nguồn</th>
                      <th className="py-2">Mô tả slot dữ liệu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 text-slate-300">
                    {SECURITY_ROWS_BLUEPRINT.map((row) => (
                      <tr key={row.type}>
                        <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-500">
                          {row.time}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-[11px] text-cyan-300">
                          {row.type}
                        </td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                              row.severity === "CRITICAL"
                                ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                                : row.severity === "HIGH"
                                  ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                                  : "border-yellow-500/40 bg-yellow-500/15 text-yellow-300"
                            }`}
                          >
                            {row.severity}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-400">
                          {row.ip}
                        </td>
                        <td className="py-2.5 text-slate-400">{row.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </>
      ) : (
        /* Spec & Checklist Tab */
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 lg:col-span-7">
            <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              Checklist yêu cầu bắt buộc (khớp PDF Đề tài 3)
            </h2>
            <ul className="space-y-2.5">
              {CHECKLIST_ITEMS.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5 text-xs leading-relaxed text-slate-200"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
              <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-cyan-300">
                <Server className="h-4 w-4" />
                API &amp; File SV3 cần hoàn thiện
              </h2>
              <div className="mt-3 space-y-2.5 text-xs">
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
                  <code className="font-mono text-cyan-300">
                    GET /api/analytics?range=180d&amp;category=ALL&amp;utmSource=ALL
                  </code>
                  <p className="mt-1 text-slate-400">
                    Trả KPIs, <code>categoryPerformance</code>, <code>marketBasket</code>,{" "}
                    <code>funnel</code>, <code>timeSeries</code>, <code>securityLogs</code>.
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
                  <code className="font-mono text-cyan-300">
                    GET /api/analytics/drilldown?category=VGA&amp;range=180d
                  </code>
                  <p className="mt-1 text-slate-400">
                    Trả chi tiết từng SKU bán ra khi bấm cột danh mục.
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
                  <code className="font-mono text-emerald-300">prisma/seed/seed.ts</code>
                  <p className="mt-1 text-slate-400">
                    Sinh 50–100 sản phẩm + 200–500 giao dịch trong 3–6 tháng + EventLog + SecurityLog.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5 text-xs leading-relaxed text-amber-200/90">
              <div className="flex items-center gap-2 font-bold text-amber-300">
                <AlertTriangle className="h-4 w-4" />
                Lưu ý khi thay thế khung này bằng biểu đồ thật
              </div>
              <p className="mt-2">
                File hiện tại là{" "}
                <code className="text-white">src/components/dashboard/dashboard-skeleton.tsx</code>{" "}
                được gọi từ{" "}
                <code className="text-white">src/app/admin/dashboard/page.tsx</code>. Khi SV3 tạo{" "}
                <code>echarts-box.tsx</code> và nối API thật, giữ nguyên bố cục 4 KPI + 5 biểu đồ
                này để giao diện sạch và chuyên nghiệp.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  href="/admin/products"
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-medium text-slate-200 hover:border-cyan-500/40"
                >
                  Sang khung Quản lý SP →
                </Link>
                <Link
                  href="/admin/orders"
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-medium text-slate-200 hover:border-cyan-500/40"
                >
                  Sang khung Quản lý Đơn →
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
