import {
  Box,
  Cpu,
  Fan,
  HardDrive,
  Keyboard,
  LayoutGrid,
  MemoryStick,
  Monitor,
  Mouse,
  Package,
  Zap,
} from "lucide-react";
import type { CategoryCode } from "@/generated/prisma/client";

export interface CategoryVisual {
  code: CategoryCode;
  subtitle: string;
  defaultCount: number;
  iconBg: string;
  iconText: string;
  ring: string;
  topAccent: string;
  hoverBg: string;
  countBadge: string;
  group: "CORE_PC" | "PERIPHERAL";
}

export const CATEGORY_VISUALS: Record<CategoryCode, CategoryVisual> = {
  CPU: {
    code: "CPU",
    subtitle: "Intel Gen 14 · Ultra · Ryzen",
    defaultCount: 8,
    iconBg: "bg-blue-50",
    iconText: "text-blue-600",
    ring: "ring-blue-200/80",
    topAccent: "border-t-blue-500",
    hoverBg: "hover:bg-blue-50/70 hover:border-l-blue-500",
    countBadge: "bg-blue-50 text-blue-700",
    group: "CORE_PC",
  },
  MAINBOARD: {
    code: "MAINBOARD",
    subtitle: "B760 · Z790 · Z890 · AM5",
    defaultCount: 8,
    iconBg: "bg-indigo-50",
    iconText: "text-indigo-600",
    ring: "ring-indigo-200/80",
    topAccent: "border-t-indigo-500",
    hoverBg: "hover:bg-indigo-50/70 hover:border-l-indigo-500",
    countBadge: "bg-indigo-50 text-indigo-700",
    group: "CORE_PC",
  },
  RAM: {
    code: "RAM",
    subtitle: "DDR4 / DDR5 Bus 3200–6400",
    defaultCount: 7,
    iconBg: "bg-emerald-50",
    iconText: "text-emerald-600",
    ring: "ring-emerald-200/80",
    topAccent: "border-t-emerald-500",
    hoverBg: "hover:bg-emerald-50/70 hover:border-l-emerald-500",
    countBadge: "bg-emerald-50 text-emerald-700",
    group: "CORE_PC",
  },
  VGA: {
    code: "VGA",
    subtitle: "RTX 40/50 · RX 7000 Series",
    defaultCount: 8,
    iconBg: "bg-rose-50",
    iconText: "text-[#E11D48]",
    ring: "ring-rose-200/80",
    topAccent: "border-t-[#E11D48]",
    hoverBg: "hover:bg-rose-50/80 hover:border-l-[#E11D48]",
    countBadge: "bg-rose-50 text-[#E11D48]",
    group: "CORE_PC",
  },
  SSD: {
    code: "SSD",
    subtitle: "M.2 NVMe PCIe Gen 4.0",
    defaultCount: 6,
    iconBg: "bg-cyan-50",
    iconText: "text-cyan-600",
    ring: "ring-cyan-200/80",
    topAccent: "border-t-cyan-500",
    hoverBg: "hover:bg-cyan-50/70 hover:border-l-cyan-500",
    countBadge: "bg-cyan-50 text-cyan-700",
    group: "CORE_PC",
  },
  PSU: {
    code: "PSU",
    subtitle: "550W – 1000W 80+ Gold",
    defaultCount: 6,
    iconBg: "bg-amber-50",
    iconText: "text-amber-600",
    ring: "ring-amber-200/80",
    topAccent: "border-t-amber-500",
    hoverBg: "hover:bg-amber-50/70 hover:border-l-amber-500",
    countBadge: "bg-amber-50 text-amber-700",
    group: "CORE_PC",
  },
  CASE: {
    code: "CASE",
    subtitle: "Airflow Mesh · Bể cá kính",
    defaultCount: 6,
    iconBg: "bg-slate-100",
    iconText: "text-slate-700",
    ring: "ring-slate-300/80",
    topAccent: "border-t-slate-600",
    hoverBg: "hover:bg-slate-100/80 hover:border-l-slate-700",
    countBadge: "bg-slate-100 text-slate-700",
    group: "CORE_PC",
  },
  COOLER: {
    code: "COOLER",
    subtitle: "Khí tháp đôi · AIO 240/360",
    defaultCount: 6,
    iconBg: "bg-sky-50",
    iconText: "text-sky-600",
    ring: "ring-sky-200/80",
    topAccent: "border-t-sky-500",
    hoverBg: "hover:bg-sky-50/70 hover:border-l-sky-500",
    countBadge: "bg-sky-50 text-sky-700",
    group: "CORE_PC",
  },
  MONITOR: {
    code: "MONITOR",
    subtitle: "24\"/27\" IPS 144–240Hz",
    defaultCount: 7,
    iconBg: "bg-violet-50",
    iconText: "text-violet-600",
    ring: "ring-violet-200/80",
    topAccent: "border-t-violet-500",
    hoverBg: "hover:bg-violet-50/70 hover:border-l-violet-500",
    countBadge: "bg-violet-50 text-violet-700",
    group: "PERIPHERAL",
  },
  KEYBOARD: {
    code: "KEYBOARD",
    subtitle: "Phím cơ 60% · 75% · TKL",
    defaultCount: 7,
    iconBg: "bg-orange-50",
    iconText: "text-orange-600",
    ring: "ring-orange-200/80",
    topAccent: "border-t-orange-500",
    hoverBg: "hover:bg-orange-50/70 hover:border-l-orange-500",
    countBadge: "bg-orange-50 text-orange-700",
    group: "PERIPHERAL",
  },
  MOUSE: {
    code: "MOUSE",
    subtitle: "Siêu nhẹ Wireless 53–63g",
    defaultCount: 6,
    iconBg: "bg-pink-50",
    iconText: "text-pink-600",
    ring: "ring-pink-200/80",
    topAccent: "border-t-pink-500",
    hoverBg: "hover:bg-pink-50/70 hover:border-l-pink-500",
    countBadge: "bg-pink-50 text-pink-700",
    group: "PERIPHERAL",
  },
};

export function CategoryIcon({
  code,
  className = "h-4 w-4",
}: {
  code: CategoryCode;
  className?: string;
}) {
  switch (code) {
    case "CPU":
      return <Cpu className={className} />;
    case "MAINBOARD":
      return <LayoutGrid className={className} />;
    case "RAM":
      return <MemoryStick className={className} />;
    case "VGA":
      return <Box className={className} />;
    case "SSD":
      return <HardDrive className={className} />;
    case "PSU":
      return <Zap className={className} />;
    case "CASE":
      return <Package className={className} />;
    case "COOLER":
      return <Fan className={className} />;
    case "MONITOR":
      return <Monitor className={className} />;
    case "KEYBOARD":
      return <Keyboard className={className} />;
    case "MOUSE":
      return <Mouse className={className} />;
  }
}
