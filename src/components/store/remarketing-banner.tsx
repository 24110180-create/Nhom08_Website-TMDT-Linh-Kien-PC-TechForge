"use client";

import React, { useSyncExternalStore } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Briefcase, Cpu, Gamepad2, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { readPreferredSegment } from "@/components/providers/app-providers";

type Segment = "GAMING" | "WORKSTATION" | "OFFICE";

const SEGMENT_CONFIG: Record<
  Segment,
  {
    badge: string;
    title: string;
    subtitle: string;
    ctaLabel: string;
    ctaHref: string;
    accentClass: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  GAMING: {
    badge: "Gợi ý theo phiên Gaming của bạn",
    title: "Chiến mượt AAA & eSports 144Hz với RTX 40 Series",
    subtitle:
      "Hệ thống nhận thấy bạn đang quan tâm cấu hình Gaming. Khám phá combo RTX 4060 / 4070 SUPER & CPU 3D V-Cache tối ưu FPS.",
    ctaLabel: "Build Gaming PC ngay",
    ctaHref: "/build-pc?segment=GAMING",
    accentClass: "from-cyan-500/20 via-slate-900 to-indigo-500/20 border-cyan-500/40",
    icon: Gamepad2,
  },
  WORKSTATION: {
    badge: "Gợi ý theo phiên Workstation của bạn",
    title: "Tăng tốc Render 3D, Dựng phim 4K & AI Local",
    subtitle:
      "Dành riêng cho nhu cầu đồ họa chuyên sâu: Core i7 / Ryzen 7, RAM 64GB DDR5 và GPU 16GB VRAM kèm nguồn ATX 3.0 dư tải.",
    ctaLabel: "Tối ưu Workstation PC",
    ctaHref: "/build-pc?segment=WORKSTATION",
    accentClass: "from-purple-500/20 via-slate-900 to-cyan-500/20 border-purple-500/40",
    icon: Cpu,
  },
  OFFICE: {
    badge: "Gợi ý theo phiên Office & Học tập",
    title: "Cấu hình Văn phòng & Lập trình bền bỉ, siêu tiết kiệm",
    subtitle:
      "Khởi động tức thì với SSD NVMe PCIe 4.0, đa nhiệm mượt mà và tối ưu chi phí dưới 15 triệu đồng.",
    ctaLabel: "Xem cấu hình Office",
    ctaHref: "/build-pc?segment=OFFICE",
    accentClass: "from-emerald-500/20 via-slate-900 to-cyan-500/15 border-emerald-500/40",
    icon: Briefcase,
  },
};

function subscribeNoop() {
  return () => {};
}

export function RemarketingBanner() {
  const savedSegment = useSyncExternalStore(
    subscribeNoop,
    readPreferredSegment,
    () => null,
  );
  const segment: Segment = savedSegment ?? "GAMING";
  const personalized = savedSegment !== null;

  const cfg = SEGMENT_CONFIG[segment];
  const Icon = cfg.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`relative overflow-hidden rounded-2xl border bg-gradient-to-r p-5 sm:p-6 ${cfg.accentClass}`}
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="gap-1 border border-cyan-400/40 bg-slate-950/70 text-cyan-300">
              <Sparkles className="h-3 w-3" />
              {personalized ? cfg.badge : "Remarketing Thông minh • Cá nhân hóa"}
            </Badge>
            <Badge variant="outline" className="border-slate-700 font-mono text-[11px] text-slate-300">
              Segment: {segment}
            </Badge>
            <Badge className="border border-emerald-500/40 bg-emerald-500/15 font-mono text-[11px] text-emerald-300">
              Voucher: {segment === "WORKSTATION" ? "TF-WORK15" : segment === "OFFICE" ? "TF-OFFICE5" : "TF-GAMING10"}
            </Badge>
          </div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-50 sm:text-xl">
            <Icon className="h-5 w-5 text-cyan-400 shrink-0" />
            {cfg.title}
          </h2>
          <p className="max-w-2xl text-sm text-slate-300">{cfg.subtitle}</p>
        </div>

        <div className="flex shrink-0 flex-col gap-2 sm:items-end">
          <Link href={cfg.ctaHref}>
            <Button className="w-full gap-1.5 bg-cyan-500 font-semibold text-slate-950 hover:bg-cyan-400 sm:w-auto">
              {cfg.ctaLabel}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link
            href={`/products?category=VGA`}
            className="text-xs text-slate-400 hover:text-cyan-300"
          >
            Xem thêm linh kiện nâng cấp →
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
