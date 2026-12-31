"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  FileDown,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Share2,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Trash2,
  Wand2,
  XCircle,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import {
  savePreferredSegment,
  useAuth,
  useCart,
} from "@/components/providers/app-providers";
import { checkPcCompatibility, type CategorySlot, type PcBuildComponentInput, type PcComponentSpec } from "@/lib/compatibility";
import { formatVnd } from "@/lib/format";
import { trackEvent } from "@/lib/tracker";

export interface StudioProduct {
  id: string;
  sku: string;
  name: string;
  slug: string;
  brand: string;
  imageUrl: string | null;
  salePrice: number;
  stockQty: number;
  ratingAvg: number;
  categoryCode: CategorySlot;
  spec: PcComponentSpec | null;
}

export interface StudioSelection {
  slotRole: CategorySlot;
  quantity: number;
  product: StudioProduct;
}

interface BuildPcStudioProps {
  products: StudioProduct[];
  initialSelections?: StudioSelection[];
  initialBuildName?: string;
  initialSegment?: "GAMING" | "WORKSTATION" | "OFFICE";
}

const SLOTS_META: Array<{
  slot: CategorySlot;
  label: string;
  hint: string;
}> = [
  { slot: "CPU", label: "Vi xử lý (CPU)", hint: "Bộ não hệ thống, quyết định Socket" },
  { slot: "MAINBOARD", label: "Bo mạch chủ (Mainboard)", hint: "Khớp Socket & chuẩn RAM DDR4/DDR5" },
  { slot: "RAM", label: "Bộ nhớ (RAM)", hint: "DDR4 / DDR5, số khe và dung lượng" },
  { slot: "VGA", label: "Card màn hình (VGA)", hint: "Quyết định hiệu năng Gaming & Đồ họa" },
  { slot: "SSD", label: "Ổ cứng SSD NVMe", hint: "Tốc độ khởi động & lưu trữ dữ liệu" },
  { slot: "PSU", label: "Nguồn máy tính (PSU)", hint: "Khuyến nghị ≥ 1.25× tổng TDP" },
  { slot: "CASE", label: "Vỏ máy tính (Case)", hint: "Form Factor & chiều dài VGA tối đa" },
  { slot: "COOLER", label: "Tản nhiệt (Cooler)", hint: "Tản khí hoặc tản nước AIO" },
];

const FORM_FACTOR_RANK: Record<string, number> = {
  ITX: 1,
  "MINI-ITX": 1,
  MATX: 2,
  "MICRO-ATX": 2,
  ATX: 3,
  EATX: 4,
  "E-ATX": 4,
};

function norm(val?: string | null): string {
  return (val ?? "").trim().toUpperCase();
}

export function BuildPcStudio({
  products,
  initialSelections = [],
  initialBuildName = "Cấu hình TechForge PC",
  initialSegment,
}: BuildPcStudioProps) {
  const { addItems } = useCart();
  const { user } = useAuth();

  const [buildName, setBuildName] = useState(initialBuildName);
  const [selectedMap, setSelectedMap] = useState<Partial<Record<CategorySlot, StudioSelection>>>(
    () => {
      const map: Partial<Record<CategorySlot, StudioSelection>> = {};
      for (const sel of initialSelections) {
        map[sel.slotRole] = sel;
      }
      return map;
    },
  );

  // Picker modal state
  const [pickerSlot, setPickerSlot] = useState<CategorySlot | null>(null);
  const [pickerQuery, setPickerQuery] = useState("");
  const [onlyCompatible, setOnlyCompatible] = useState(true);

  // Auto-build dialog state
  const [autoModalOpen, setAutoModalOpen] = useState(false);
  const [autoBudget, setAutoBudget] = useState(25_000_000);
  const [autoSegment, setAutoSegment] = useState<"GAMING" | "WORKSTATION" | "OFFICE">(
    initialSegment ?? "GAMING",
  );
  const [autoPsuPriority, setAutoPsuPriority] = useState(false);
  const [autoLoading, setAutoLoading] = useState(false);

  // AI Advisor drawer state
  const [aiOpen, setAiOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState(
    "Tầm 22 triệu làm đồ họa và chơi Valorant, ưu tiên nguồn dư tải",
  );
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResponse, setAiResponse] = useState<{
    modeLabel: string;
    reasoning: string;
    totalPrice: number;
    targetSegment: string;
    notes: string[];
    items: StudioSelection[];
  } | null>(null);

  // Share & Quotation states
  const [shareLoading, setShareLoading] = useState(false);
  const [shareResult, setShareResult] = useState<{
    shareCode: string;
    shareUrl: string;
  } | null>(null);

  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteResult, setQuoteResult] = useState<{
    verifyCode: string;
    verifyUrl: string;
    docHashSha256: string;
    filename: string;
  } | null>(null);

  const selectedList = useMemo(
    () =>
      SLOTS_META.map((m) => selectedMap[m.slot]).filter(
        (x): x is StudioSelection => Boolean(x),
      ),
    [selectedMap],
  );

  const compatibility = useMemo(() => {
    const inputs: PcBuildComponentInput[] = selectedList.map((item) => ({
      slotRole: item.slotRole,
      quantity: item.quantity,
      name: item.product.name,
      salePrice: item.product.salePrice,
      spec: item.product.spec,
    }));
    return checkPcCompatibility(inputs);
  }, [selectedList]);

  const totalPrice = useMemo(
    () =>
      selectedList.reduce(
        (sum, item) => sum + item.product.salePrice * item.quantity,
        0,
      ),
    [selectedList],
  );

  useEffect(() => {
    if (selectedList.length > 0) {
      savePreferredSegment(compatibility.targetSegment);
    }
  }, [compatibility.targetSegment, selectedList.length]);

  const selectedPsuWatt = selectedMap.PSU?.product.spec?.psuWattage ?? 0;
  const psuBarMax = Math.max(
    selectedPsuWatt,
    compatibility.recommendedPsuWatt,
    400,
  );
  const usagePct = Math.min(
    100,
    Math.round((compatibility.estimatedSystemWatt / psuBarMax) * 100),
  );
  const recommendedPct = Math.min(
    100,
    Math.round((compatibility.recommendedPsuWatt / psuBarMax) * 100),
  );

  const selectProductForSlot = (
  slot: CategorySlot,
  product: StudioProduct,
) => {
  if (selectedList.length === 0) {
    trackEvent("build_pc_start", {
      metadata: {
        source: "manual",
        firstSlot: slot,
      },
    });
  }

  const nextMap = {
    ...selectedMap,
    [slot]: {
      slotRole: slot,
      quantity: 1,
      product,
    },
  };

  const nextList = SLOTS_META.map(
    (m) => nextMap[m.slot],
  ).filter(
    (x): x is StudioSelection => Boolean(x),
  );

  const nextCompatibility = checkPcCompatibility(
    nextList.map((item) => ({
      slotRole: item.slotRole,
      quantity: item.quantity,
      name: item.product.name,
      salePrice: item.product.salePrice,
      spec: item.product.spec,
    })),
  );

  const wasComplete =
    selectedList.length === SLOTS_META.length &&
    compatibility.isCompatible;

  const isComplete =
    nextList.length === SLOTS_META.length &&
    nextCompatibility.isCompatible;

  if (isComplete && !wasComplete) {
    trackEvent("build_pc_complete", {
      metadata: {
        source: "manual",
        targetSegment: nextCompatibility.targetSegment,
        itemCount: nextList.length,
      },
    });
  }

  setSelectedMap(nextMap);
  setPickerSlot(null);
  setPickerQuery("");
  toast.success(`Đã chọn ${slot}: ${product.name}`);
};

  const removeSlot = (slot: CategorySlot) => {
    setSelectedMap((prev) => {
      const next = { ...prev };
      delete next[slot];
      return next;
    });
  };

  const updateSlotQty = (slot: CategorySlot, qty: number) => {
    setSelectedMap((prev) => {
      const cur = prev[slot];
      if (!cur) return prev;
      return {
        ...prev,
        [slot]: { ...cur, quantity: Math.max(1, Math.min(4, qty)) },
      };
    });
  };

  const pickerCandidates = useMemo(() => {
    if (!pickerSlot) return [];
    const qLower = pickerQuery.trim().toLowerCase();
    const cpuSocket = norm(selectedMap.CPU?.product.spec?.socket);
    const mbSocket = norm(selectedMap.MAINBOARD?.product.spec?.socket);
    const mbRamType = norm(selectedMap.MAINBOARD?.product.spec?.ramType);
    const mbFormRank =
      FORM_FACTOR_RANK[norm(selectedMap.MAINBOARD?.product.spec?.formFactor)] ?? 0;
    const vgaLen = selectedMap.VGA?.product.spec?.vgaLengthMm ?? 0;
    const caseMaxVga = selectedMap.CASE?.product.spec?.caseMaxVgaMm ?? 999;
    const caseFormRank =
      FORM_FACTOR_RANK[norm(selectedMap.CASE?.product.spec?.formFactor)] ?? 99;

    return products
      .filter((p) => p.categoryCode === pickerSlot)
      .filter((p) => {
        if (!qLower) return true;
        return `${p.name} ${p.brand} ${p.sku}`.toLowerCase().includes(qLower);
      })
      .map((p) => {
        let isCompat = true;
        let reason = "";

        if (pickerSlot === "CPU" && mbSocket && norm(p.spec?.socket) !== mbSocket) {
          isCompat = false;
          reason = `Cần socket ${mbSocket}`;
        } else if (
          pickerSlot === "MAINBOARD" &&
          cpuSocket &&
          norm(p.spec?.socket) !== cpuSocket
        ) {
          isCompat = false;
          reason = `Cần socket ${cpuSocket}`;
        } else if (
          pickerSlot === "MAINBOARD" &&
          selectedMap.CASE &&
          (FORM_FACTOR_RANK[norm(p.spec?.formFactor)] ?? 2) > caseFormRank
        ) {
          isCompat = false;
          reason = `Quá cỡ Case`;
        } else if (
          pickerSlot === "RAM" &&
          mbRamType &&
          norm(p.spec?.ramType) !== mbRamType
        ) {
          isCompat = false;
          reason = `Mainboard dùng ${mbRamType}`;
        } else if (
          pickerSlot === "VGA" &&
          selectedMap.CASE &&
          (p.spec?.vgaLengthMm ?? 0) > caseMaxVga
        ) {
          isCompat = false;
          reason = `Dài hơn Case (${caseMaxVga}mm)`;
        } else if (
          pickerSlot === "CASE" &&
          ((selectedMap.VGA && (p.spec?.caseMaxVgaMm ?? 999) < vgaLen) ||
            (selectedMap.MAINBOARD &&
              (FORM_FACTOR_RANK[norm(p.spec?.formFactor)] ?? 3) < mbFormRank))
        ) {
          isCompat = false;
          reason = `Không đủ cỡ VGA/Main`;
        } else if (
          pickerSlot === "PSU" &&
          (p.spec?.psuWattage ?? 0) < compatibility.recommendedPsuWatt
        ) {
          isCompat = false;
          reason = `Thấp hơn ${compatibility.recommendedPsuWatt}W`;
        }

        return { product: p, isCompat, reason };
      })
      .filter((entry) => (!onlyCompatible ? true : entry.isCompat));
  }, [pickerSlot, pickerQuery, onlyCompatible, products, selectedMap, compatibility.recommendedPsuWatt]);

  const applyBuiltItems = (builtItems: StudioSelection[], newSegment?: string) => {
    const next: Partial<Record<CategorySlot, StudioSelection>> = {};
    for (const item of builtItems) {
      next[item.slotRole] = item;
    }
    setSelectedMap(next);
    if (newSegment) {
      setBuildName(`TechForge ${newSegment} Build`);
    }
  };

  const handleAutoBuild = async () => {
    setAutoLoading(true);
    trackEvent("build_pc_start", {
  metadata: { source: "auto_budget" },
});
    try {
      const res = await fetch("/api/build-pc/auto", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          budget: autoBudget,
          segment: autoSegment,
          priorities: autoPsuPriority ? ["psu_headroom"] : [],
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: {
          items: StudioSelection[];
          targetSegment: string;
          notes: string[];
        };
      };
      if (!json.success || !json.data) {
        toast.error(json.error || "Không thể gợi ý cấu hình.");
        return;
      }
      applyBuiltItems(json.data.items, json.data.targetSegment);
      trackEvent("build_pc_complete", {
        metadata: { source: "auto_budget", targetSegment: json.data.targetSegment },
      });
      setAutoModalOpen(false);
      toast.success(
        `Đã tự động lắp cấu hình ${json.data.targetSegment} tương thích 100%!`,
      );
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setAutoLoading(false);
    }
  };

  const handleAskAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    try {
      const res = await fetch("/api/ai-advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: aiPrompt }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: {
          modeLabel: string;
          intent: { reasoning: string };
          build: {
            items: StudioSelection[];
            totalPrice: number;
            targetSegment: string;
            notes: string[];
          };
        };
      };

      if (!json.success || !json.data) {
        toast.error(json.error || "Không thể phân tích yêu cầu.");
        return;
      }

      setAiResponse({
        modeLabel: json.data.modeLabel,
        reasoning: json.data.intent.reasoning,
        totalPrice: json.data.build.totalPrice,
        targetSegment: json.data.build.targetSegment,
        notes: json.data.build.notes,
        items: json.data.build.items,
      });
    } catch {
      toast.error("Không thể kết nối AI Advisor.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleShareBuild = async () => {
    if (selectedList.length === 0) {
      toast.error("Vui lòng chọn ít nhất 1 linh kiện trước khi chia sẻ.");
      return;
    }
    setShareLoading(true);
    try {
      const res = await fetch("/api/build-pc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          buildName,
          items: selectedList.map((s) => ({
            productId: s.product.id,
            slotRole: s.slotRole,
            quantity: s.quantity,
          })),
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: { build: { shareCode: string }; shareUrl: string };
      };
      if (!json.success || !json.data) {
        toast.error(json.error || "Không thể lưu cấu hình.");
        return;
      }
      setShareResult({
        shareCode: json.data.build.shareCode,
        shareUrl: json.data.shareUrl,
      });
      trackEvent("build_pc_share", {
        metadata: { shareCode: json.data.build.shareCode, segment: compatibility.targetSegment },
      });
      toast.success(`Đã tạo link chia sẻ ${json.data.build.shareCode}!`);
    } catch {
      toast.error("Lỗi khi chia sẻ cấu hình.");
    } finally {
      setShareLoading(false);
    }
  };

  const handleExportQuotationPdf = async () => {
    if (selectedList.length === 0) {
      toast.error("Vui lòng chọn linh kiện trước khi xuất báo giá PDF.");
      return;
    }
    setQuoteLoading(true);
    try {
      const res = await fetch("/api/build-pc/quotation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          buildName,
          customerName: user?.fullName || "Khách hàng TechForge PC",
          customerEmail: user?.email || "",
          items: selectedList.map((s) => ({
            productId: s.product.id,
            slotRole: s.slotRole,
            quantity: s.quantity,
          })),
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: {
          verifyCode: string;
          verifyUrl: string;
          docHashSha256: string;
          filename: string;
          pdfBase64: string;
        };
      };
      if (!json.success || !json.data) {
        toast.error(json.error || "Xuất báo giá PDF thất bại.");
        return;
      }

      // Trigger browser PDF download
      const binary = atob(json.data.pdfBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = json.data.filename;
      a.click();
      URL.revokeObjectURL(url);

      setQuoteResult({
        verifyCode: json.data.verifyCode,
        verifyUrl: json.data.verifyUrl,
        docHashSha256: json.data.docHashSha256,
        filename: json.data.filename,
      });
      toast.success(`Đã xuất PDF ký số (${json.data.verifyCode})!`);
    } catch {
      toast.error("Lỗi xuất báo giá PDF.");
    } finally {
      setQuoteLoading(false);
    }
  };

  const handleAddAllToCart = () => {
    if (selectedList.length === 0) {
      toast.error("Cấu hình hiện đang trống.");
      return;
    }
    addItems(
      selectedList.map((s) => ({
        quantity: s.quantity,
        item: {
          productId: s.product.id,
          sku: s.product.sku,
          slug: s.product.slug,
          name: s.product.name,
          brand: s.product.brand,
          categoryCode: s.product.categoryCode,
          imageUrl: s.product.imageUrl,
          salePrice: s.product.salePrice,
          stockQty: s.product.stockQty,
        },
      })),
    );
    toast.success(`Đã thêm cả bộ (${selectedList.length} hạng mục) vào giỏ hàng!`);
    trackEvent("add_to_cart", {
      metadata: { source: "build_pc_studio", itemCount: selectedList.length },
    });
  };

  return (
    <div className="space-y-6">
      {/* Studio Header Bar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="border border-cyan-500/40 bg-cyan-500/15 font-mono text-xs text-cyan-300">
              BUILD PC STUDIO
            </Badge>
            <Badge
              className={`font-mono text-xs ${
                compatibility.targetSegment === "WORKSTATION"
                  ? "border-purple-500/40 bg-purple-500/15 text-purple-300"
                  : compatibility.targetSegment === "GAMING"
                    ? "border-cyan-500/40 bg-cyan-500/15 text-cyan-300"
                    : "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
              }`}
            >
              Phân khúc: {compatibility.targetSegment}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <Input
              value={buildName}
              onChange={(e) => setBuildName(e.target.value)}
              className="h-9 max-w-sm border-slate-800 bg-slate-950 font-semibold text-slate-100"
              aria-label="Tên cấu hình PC"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => setAutoModalOpen(true)}
            className="gap-1.5 bg-cyan-500 font-semibold text-slate-950 hover:bg-cyan-400"
          >
            <Wand2 className="h-4 w-4" />
            Gợi ý tự động theo ngân sách
          </Button>
          <Button
            variant="outline"
            onClick={() => setAiOpen(true)}
            className="gap-1.5 border-purple-500/40 bg-purple-500/10 text-purple-300 hover:bg-purple-500/20"
          >
            <Bot className="h-4 w-4" />
            Trợ lý AI Build PC
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setSelectedMap({});
              toast.info("Đã làm mới toàn bộ 8 khe linh kiện.");
            }}
            className="gap-1.5 border-slate-700 bg-slate-950 text-slate-300"
          >
            <RotateCcw className="h-4 w-4" />
            Làm mới
          </Button>
        </div>
      </div>

      {/* Main 8 Slots + Sticky Summary */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* 8 Slots */}
        <div className="space-y-3 lg:col-span-8">
          {SLOTS_META.map((meta, index) => {
            const selected = selectedMap[meta.slot];
            return (
              <motion.div
                key={meta.slot}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.02 }}
              >
                <Card
                  className={`border transition ${
                    selected
                      ? "border-cyan-500/35 bg-slate-900/80"
                      : "border-slate-800/80 bg-slate-900/50 hover:border-slate-700"
                  }`}
                >
                  <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-14 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
                        {selected ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={
                              selected.product.imageUrl ||
                              `/images/products/${meta.slot.toLowerCase()}.jpg`
                            }
                            alt={selected.product.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="font-mono text-xs font-bold text-slate-500">
                            {meta.slot}
                          </span>
                        )}
                      </div>

                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-cyan-400">
                            {meta.slot}
                          </span>
                          <span className="text-xs text-slate-400">
                            {meta.label}
                          </span>
                        </div>

                        {selected ? (
                          <>
                            <p className="text-sm font-semibold text-slate-100">
                              {selected.product.name}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-400">
                              <span>{selected.product.sku}</span>
                              {selected.product.spec?.socket && (
                                <Badge variant="outline" className="border-slate-700 text-[10px]">
                                  {selected.product.spec.socket}
                                </Badge>
                              )}
                              {selected.product.spec?.ramType && (
                                <Badge variant="outline" className="border-slate-700 text-[10px]">
                                  {selected.product.spec.ramType}
                                </Badge>
                              )}
                              {selected.product.spec?.tdpWatt && (
                                <Badge variant="outline" className="border-slate-700 text-[10px]">
                                  TDP {selected.product.spec.tdpWatt}W
                                </Badge>
                              )}
                              {selected.product.spec?.psuWattage && (
                                <Badge variant="outline" className="border-slate-700 text-[10px]">
                                  {selected.product.spec.psuWattage}W
                                </Badge>
                              )}
                            </div>
                          </>
                        ) : (
                          <p className="text-xs text-slate-500">{meta.hint}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {selected && (
                        <>
                          {(meta.slot === "RAM" || meta.slot === "SSD") && (
                            <div className="flex items-center rounded-lg border border-slate-800 bg-slate-950">
                              <button
                                type="button"
                                onClick={() =>
                                  updateSlotQty(meta.slot, selected.quantity - 1)
                                }
                                className="px-2 py-1 text-xs text-slate-300"
                              >
                                −
                              </button>
                              <span className="px-2 font-mono text-xs">
                                {selected.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateSlotQty(meta.slot, selected.quantity + 1)
                                }
                                className="px-2 py-1 text-xs text-slate-300"
                              >
                                +
                              </button>
                            </div>
                          )}
                          <span className="min-w-28 text-right font-mono text-sm font-bold text-emerald-400">
                            {formatVnd(selected.product.salePrice * selected.quantity)}
                          </span>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => removeSlot(meta.slot)}
                            className="h-8 w-8 text-slate-500 hover:text-rose-400"
                            aria-label={`Bỏ chọn ${meta.slot}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </>
                      )}

                      <Button
                        size="sm"
                        variant={selected ? "outline" : "default"}
                        onClick={() => {
                          setPickerSlot(meta.slot);
                          setPickerQuery("");
                        }}
                        className={
                          selected
                            ? "border-slate-700 bg-slate-950 text-slate-200 hover:border-cyan-500/50"
                            : "gap-1 bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-500 hover:text-slate-950"
                        }
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {selected ? "Đổi" : "Chọn"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {/* Sticky Compatibility & Actions Panel */}
        <div className="lg:col-span-4">
          <Card className="sticky top-24 border-cyan-500/30 bg-slate-900/85">
            <CardContent className="space-y-5 p-5">
              {/* Total & Segment */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-400">
                    Tổng chi phí dự kiến ({selectedList.length}/8 slot)
                  </p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-cyan-400">
                    {formatVnd(totalPrice)}
                  </p>
                </div>
                <Badge
                  className={
                    compatibility.isCompatible
                      ? "gap-1 border border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      : "gap-1 border border-rose-500/40 bg-rose-500/15 text-rose-300"
                  }
                >
                  {compatibility.isCompatible ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5" />
                  )}
                  {compatibility.isCompatible ? "Tương thích" : "Có xung đột"}
                </Badge>
              </div>

              <Separator className="bg-slate-800" />

              {/* PSU Wattage Progress */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1 font-medium text-slate-300">
                    <Zap className="h-3.5 w-3.5 text-amber-400" />
                    Công suất hệ thống / Nguồn
                  </span>
                  <span className="font-mono text-cyan-300">
                    {compatibility.estimatedSystemWatt}W /{" "}
                    {selectedPsuWatt > 0 ? `${selectedPsuWatt}W` : "Chưa chọn PSU"}
                  </span>
                </div>

                <div className="relative h-3 w-full overflow-hidden rounded-full bg-slate-950 border border-slate-800">
                  <div
                    className={`h-full transition-all duration-300 ${
                      selectedPsuWatt > 0 &&
                      selectedPsuWatt < compatibility.recommendedPsuWatt
                        ? "bg-rose-500"
                        : "bg-gradient-to-r from-cyan-500 to-emerald-400"
                    }`}
                    style={{ width: `${usagePct}%` }}
                  />
                  <div
                    title={`Mức PSU khuyên dùng tối thiểu: ${compatibility.recommendedPsuWatt}W`}
                    className="absolute top-0 h-full w-0.5 bg-amber-400"
                    style={{ left: `${recommendedPct}%` }}
                  />
                </div>

                <div className="flex justify-between font-mono text-[11px] text-slate-400">
                  <span>Khuyên dùng ≥ {compatibility.recommendedPsuWatt}W (1.25×)</span>
                  <span>RAM: {compatibility.totalRamGb}GB</span>
                </div>
              </div>

              {/* Errors & Warnings */}
              {compatibility.errors.length > 0 && (
                <div className="space-y-2 rounded-xl border border-rose-500/40 bg-rose-950/35 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-rose-300">
                    <XCircle className="h-4 w-4" />
                    Lỗi không tương thích ({compatibility.errors.length})
                  </p>
                  <ul className="space-y-1 text-xs text-rose-200">
                    {compatibility.errors.map((err) => (
                      <li key={err.code}>• {err.message}</li>
                    ))}
                  </ul>
                </div>
              )}

              {compatibility.warnings.length > 0 && (
                <div className="space-y-1.5 rounded-xl border border-amber-500/35 bg-amber-950/25 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                    <AlertTriangle className="h-4 w-4" />
                    Lưu ý cấu hình
                  </p>
                  <ul className="space-y-1 text-xs text-amber-200/90">
                    {compatibility.warnings.map((w) => (
                      <li key={w.code}>• {w.message}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Action Buttons */}
              <div className="space-y-2.5 pt-1">
                <Button
                  size="lg"
                  onClick={handleAddAllToCart}
                  disabled={selectedList.length === 0}
                  className="w-full gap-2 bg-cyan-500 font-bold text-slate-950 hover:bg-cyan-400"
                >
                  <ShoppingCart className="h-4 w-4" />
                  Thêm cả bộ vào giỏ hàng
                </Button>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    disabled={shareLoading || selectedList.length === 0}
                    onClick={handleShareBuild}
                    className="gap-1.5 border-slate-700 bg-slate-950 text-xs text-slate-200 hover:border-cyan-500/50"
                  >
                    {shareLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Share2 className="h-3.5 w-3.5 text-cyan-400" />
                    )}
                    Chia sẻ cấu hình
                  </Button>

                  <Button
                    variant="outline"
                    disabled={quoteLoading || selectedList.length === 0}
                    onClick={handleExportQuotationPdf}
                    className="gap-1.5 border-emerald-500/40 bg-emerald-500/10 text-xs text-emerald-300 hover:bg-emerald-500/20"
                  >
                    {quoteLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <FileDown className="h-3.5 w-3.5" />
                    )}
                    Xuất PDF ký số
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Component Picker Dialog */}
      <Dialog
        open={Boolean(pickerSlot)}
        onOpenChange={(open) => !open && setPickerSlot(null)}
      >
        <DialogContent className="max-h-[85vh] overflow-hidden border-slate-800 bg-slate-950 text-slate-100 sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-cyan-400">
              <Cpu className="h-5 w-5" />
              Chọn linh kiện: {pickerSlot}
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Lọc và chọn linh kiện tương thích từ kho TechForge PC.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={pickerQuery}
                onChange={(e) => setPickerQuery(e.target.value)}
                placeholder="Tìm theo tên hoặc hãng..."
                className="border-slate-800 bg-slate-900 pl-9"
              />
            </div>

            <button
              type="button"
              onClick={() => setOnlyCompatible((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                onlyCompatible
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                  : "border-slate-700 bg-slate-900 text-slate-400"
              }`}
            >
              <Check className="h-3.5 w-3.5" />
              Chỉ hiện tương thích
            </button>
          </div>

          <div className="max-h-[54vh] space-y-2 overflow-y-auto pr-1">
            {pickerCandidates.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-400">
                Không có linh kiện phù hợp. Thử tắt lọc &quot;Chỉ hiện tương thích&quot; để xem tất cả.
              </p>
            ) : (
              pickerCandidates.map(({ product, isCompat, reason }) => (
                <div
                  key={product.id}
                  className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/75 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={
                        product.imageUrl ||
                        `/images/products/${product.categoryCode.toLowerCase()}.jpg`
                      }
                      alt={product.name}
                      className="h-12 w-16 shrink-0 rounded-lg border border-slate-800 object-cover"
                    />
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-slate-100">
                        {product.name}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-400">
                        <span>{product.brand}</span>
                        {product.spec?.socket && <span>• {product.spec.socket}</span>}
                        {product.spec?.ramType && <span>• {product.spec.ramType}</span>}
                        {product.spec?.tdpWatt && <span>• TDP {product.spec.tdpWatt}W</span>}
                        {product.spec?.psuWattage && <span>• {product.spec.psuWattage}W</span>}
                        {product.spec?.vgaLengthMm && <span>• {product.spec.vgaLengthMm}mm</span>}
                        {product.spec?.caseMaxVgaMm && <span>• Max VGA {product.spec.caseMaxVgaMm}mm</span>}
                        {!isCompat && (
                          <Badge className="bg-rose-500/15 text-[10px] text-rose-300 border border-rose-500/30">
                            {reason}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <span className="font-mono text-sm font-bold text-cyan-400">
                      {formatVnd(product.salePrice)}
                    </span>
                    <Button
                      size="sm"
                      onClick={() =>
                        pickerSlot && selectProductForSlot(pickerSlot, product)
                      }
                      className="bg-cyan-500 font-semibold text-slate-950 hover:bg-cyan-400"
                    >
                      Chọn
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Auto-Build by Budget Dialog */}
      <Dialog open={autoModalOpen} onOpenChange={setAutoModalOpen}>
        <DialogContent className="border-slate-800 bg-slate-950 text-slate-100 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-cyan-400">
              <Wand2 className="h-5 w-5" />
              Gợi ý Build PC theo ngân sách
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Thuật toán tự động chọn tổ hợp linh kiện có thật trong kho và tương thích 100%.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <Label>Ngân sách mục tiêu</Label>
                <span className="font-mono font-bold text-cyan-400">
                  {formatVnd(autoBudget)}
                </span>
              </div>
              <Slider
                min={10_000_000}
                max={80_000_000}
                step={1_000_000}
                value={[autoBudget]}
                onValueChange={(v) => {
                  if (Array.isArray(v) && typeof v[0] === "number") {
                    setAutoBudget(v[0]);
                  }
                }}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Phân khúc mục tiêu</Label>
              <Select
                value={autoSegment}
                onValueChange={(v) =>
                  v && setAutoSegment(v as "GAMING" | "WORKSTATION" | "OFFICE")
                }
              >
                <SelectTrigger className="w-full border-slate-800 bg-slate-900">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-slate-800 bg-slate-950 text-slate-100">
                  <SelectItem value="GAMING">GAMING (Ưu tiên GPU/FPS)</SelectItem>
                  <SelectItem value="WORKSTATION">WORKSTATION (Render / AI / RAM cao)</SelectItem>
                  <SelectItem value="OFFICE">OFFICE (Văn phòng / Học tập tối ưu)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-800 bg-slate-900/70 p-3 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={autoPsuPriority}
                onChange={(e) => setAutoPsuPriority(e.target.checked)}
                className="accent-cyan-500"
              />
              Ưu tiên nguồn dư tải ≥ 1.45× tổng TDP để nâng cấp về sau
            </label>

            <Button
              disabled={autoLoading}
              onClick={handleAutoBuild}
              className="w-full gap-2 bg-cyan-500 font-bold text-slate-950 hover:bg-cyan-400"
            >
              {autoLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {autoLoading ? "Đang tối ưu cấu hình..." : "Lắp cấu hình tự động"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Share Result Dialog */}
      <Dialog
        open={Boolean(shareResult)}
        onOpenChange={(open) => !open && setShareResult(null)}
      >
        <DialogContent className="border-slate-800 bg-slate-950 text-slate-100 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-cyan-400">
              <Share2 className="h-5 w-5" />
              Link chia sẻ cấu hình PC
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Mã cấu hình: <strong className="font-mono text-slate-200">{shareResult?.shareCode}</strong>
            </DialogDescription>
          </DialogHeader>
          {shareResult && (
            <div className="space-y-3">
              <div className="flex gap-2">
                <Input
                  readOnly
                  value={shareResult.shareUrl}
                  className="border-slate-800 bg-slate-900 font-mono text-xs"
                />
                <Button
                  onClick={() => {
                    void navigator.clipboard.writeText(shareResult.shareUrl);
                    toast.success("Đã sao chép liên kết!");
                  }}
                  className="gap-1.5 bg-cyan-500 font-semibold text-slate-950"
                >
                  <Copy className="h-4 w-4" />
                  Copy
                </Button>
              </div>
              <Link
                href={`/build-pc/${shareResult.shareCode}`}
                className="inline-block text-xs text-cyan-400 hover:underline"
              >
                Mở trang xem cấu hình vừa lưu →
              </Link>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Quotation Signed Result Dialog */}
      <Dialog
        open={Boolean(quoteResult)}
        onOpenChange={(open) => !open && setQuoteResult(null)}
      >
        <DialogContent className="border-slate-800 bg-slate-950 text-slate-100 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-400">
              <ShieldCheck className="h-5 w-5" />
              Đã xuất báo giá PDF ký số RSA/SHA-256
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Tệp <strong>{quoteResult?.filename}</strong> đã được tải về máy kèm mã QR xác thực.
            </DialogDescription>
          </DialogHeader>
          {quoteResult && (
            <div className="space-y-3 text-xs">
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 font-mono space-y-1.5">
                <p>
                  <span className="text-slate-400">Verify Code:</span>{" "}
                  <strong className="text-emerald-300">{quoteResult.verifyCode}</strong>
                </p>
                <p className="break-all">
                  <span className="text-slate-400">SHA-256:</span>{" "}
                  <span className="text-slate-200">{quoteResult.docHashSha256}</span>
                </p>
              </div>
              <Link
                href={`/verify-quote?code=${encodeURIComponent(quoteResult.verifyCode)}`}
                className="block"
              >
                <Button className="w-full gap-2 bg-emerald-500 font-semibold text-slate-950 hover:bg-emerald-400">
                  <ShieldCheck className="h-4 w-4" />
                  Kiểm tra xác thực trên /verify-quote
                </Button>
              </Link>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Floating AI Advisor Button & Drawer */}
      <Sheet open={aiOpen} onOpenChange={setAiOpen}>
        <SheetTrigger
          render={
            <Button
              size="lg"
              className="fixed bottom-5 right-5 z-30 gap-2 rounded-full border border-purple-400/50 bg-slate-950/90 px-5 text-purple-200 shadow-[0_0_28px_rgba(168,85,247,0.35)] backdrop-blur hover:bg-purple-600 hover:text-white"
            />
          }
        >
          <Bot className="h-5 w-5 text-purple-400" />
          AI Tư vấn PC
        </SheetTrigger>
        <SheetContent
          side="right"
          className="w-full border-slate-800 bg-slate-950 text-slate-100 sm:max-w-md"
        >
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2 text-purple-300">
              <Bot className="h-5 w-5" />
              Trợ lý AI Build PC
            </SheetTitle>
            <SheetDescription className="text-slate-400">
              Mô tả ngân sách và nhu cầu bằng tiếng Việt tự nhiên. AI chỉ đề xuất linh kiện thật có trong MySQL và đã qua kiểm tra tương thích.
            </SheetDescription>
          </SheetHeader>

          <div className="mt-5 flex flex-col gap-4 overflow-y-auto pr-1">
            <div className="flex flex-wrap gap-1.5">
              {[
                "Tầm 22 triệu làm đồ họa và chơi Valorant, ưu tiên nguồn dư tải",
                "Khoảng 15 triệu văn phòng và lập trình nhẹ",
                "38 triệu dựng phim 4K và AI workstation 64GB RAM",
              ].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setAiPrompt(sample)}
                  className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-left text-[11px] text-slate-300 hover:border-purple-500/40"
                >
                  {sample}
                </button>
              ))}
            </div>

            <form onSubmit={handleAskAi} className="space-y-2.5">
              <Label htmlFor="ai-prompt">Yêu cầu của bạn</Label>
              <textarea
                id="ai-prompt"
                rows={3}
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm text-slate-100 focus:border-purple-500 focus:outline-none"
                placeholder="VD: Tầm 25 triệu chơi game AAA 2K..."
              />
              <Button
                type="submit"
                disabled={aiLoading}
                className="w-full gap-2 bg-purple-600 font-semibold text-white hover:bg-purple-500"
              >
                {aiLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {aiLoading ? "Đang phân tích..." : "Phân tích & Gợi ý cấu hình"}
              </Button>
            </form>

            {aiResponse && (
              <div className="space-y-3 rounded-2xl border border-purple-500/35 bg-slate-900/80 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge className="border border-purple-500/40 bg-purple-500/15 text-[11px] text-purple-200">
                    {aiResponse.modeLabel}
                  </Badge>
                  <Badge className="font-mono text-[11px] bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                    {aiResponse.targetSegment}
                  </Badge>
                </div>

                <p className="text-xs leading-relaxed text-slate-300">
                  {aiResponse.reasoning}
                </p>

                {aiResponse.notes.map((n, idx) => (
                  <p key={idx} className="text-[11px] text-emerald-300">
                    • {n}
                  </p>
                ))}

                <div className="space-y-1.5 border-t border-slate-800 pt-2.5 text-xs">
                  {aiResponse.items.map((item) => (
                    <div
                      key={item.slotRole}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="truncate text-slate-300">
                        <strong className="font-mono text-cyan-400">
                          {item.slotRole}:
                        </strong>{" "}
                        {item.product.name}
                      </span>
                      <span className="shrink-0 font-mono text-slate-200">
                        {formatVnd(item.product.salePrice)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between border-t border-slate-800 pt-2.5">
                  <span className="text-xs text-slate-400">Tổng cấu hình</span>
                  <span className="font-mono text-base font-bold text-emerald-400">
                    {formatVnd(aiResponse.totalPrice)}
                  </span>
                </div>

                <Button
                  onClick={() => {
                    trackEvent("build_pc_start", {
  metadata: { source: "ai_advisor" },
});

applyBuiltItems(aiResponse.items, aiResponse.targetSegment);

trackEvent("build_pc_complete", {
  metadata: {
    source: "ai_advisor",
    targetSegment: aiResponse.targetSegment,
  },
});
                    setAiOpen(false);
                    toast.success("Đã áp dụng cấu hình AI vào Build PC Studio!");
                  }}
                  className="w-full gap-1.5 bg-emerald-500 font-bold text-slate-950 hover:bg-emerald-400"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Áp dụng cấu hình này
                </Button>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
