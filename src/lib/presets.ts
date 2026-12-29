import type { CategoryCode } from "@/generated/prisma/client";

export interface PresetBuildDefinition {
  id: "office" | "gaming1080" | "creator2k" | "hiend4k";
  name: string;
  tagline: string;
  targetBudgetLabel: string;
  badge: string;
  skus: Partial<Record<CategoryCode, string>>;
}

export const BUILD_PRESETS: PresetBuildDefinition[] = [
  {
    id: "office",
    name: "Văn phòng & Học tập",
    tagline: "Đa nhiệm mượt mà, tiết kiệm điện, chạy mát cả ngày",
    targetBudgetLabel: "~13 triệu",
    badge: "OFFICE",
    skus: {
      CPU: "CPU-I5-14400F",
      MAINBOARD: "MB-MSI-B760M-P-D4",
      RAM: "RAM-COR-16-D4",
      SSD: "SSD-KIN-NV2-500",
      PSU: "PSU-MSI-550B",
      CASE: "CASE-XIG-CUBI",
      COOLER: "COL-DP-AK400",
    },
  },
  {
    id: "gaming1080",
    name: "Gaming 1080p Quốc dân",
    tagline: "Intel i5-14400F + RTX 4060 chiến mượt AAA & Esports",
    targetBudgetLabel: "~22 triệu",
    badge: "GAMING",
    skus: {
      CPU: "CPU-I5-14400F",
      MAINBOARD: "MB-ASUS-B760M-D4",
      RAM: "RAM-COR-16-D4",
      VGA: "VGA-RTX4060-8G",
      SSD: "SSD-KIN-KC3K-1T",
      PSU: "PSU-CM-650B",
      CASE: "CASE-MON-AIR100",
      COOLER: "COL-DP-AK400",
    },
  },
  {
    id: "creator2k",
    name: "Đồ họa & Gaming 2K",
    tagline: "i5-14600K + 32GB DDR5 + RTX 4070 Super render nhanh",
    targetBudgetLabel: "~40 triệu",
    badge: "WORKSTATION",
    skus: {
      CPU: "CPU-I5-14600K",
      MAINBOARD: "MB-GIGA-B760M-D5",
      RAM: "RAM-COR-32-D5",
      VGA: "VGA-RTX4070S-12G",
      SSD: "SSD-SAM-980P-1T",
      PSU: "PSU-COR-RM750E",
      CASE: "CASE-NZXT-H6",
      COOLER: "COL-TR-PA120",
    },
  },
  {
    id: "hiend4k",
    name: "Hi-End 4K Flagship",
    tagline: "Core Ultra 7 265K + 64GB DDR5 + RTX 5080 không giới hạn",
    targetBudgetLabel: "~77 triệu",
    badge: "WORKSTATION",
    skus: {
      CPU: "CPU-U7-265K",
      MAINBOARD: "MB-MSI-Z890-TOM",
      RAM: "RAM-XPG-64-D5",
      VGA: "VGA-RTX5080-16G",
      SSD: "SSD-SAM-990P-2T",
      PSU: "PSU-MSI-A1000G",
      CASE: "CASE-LIAN-O11D",
      COOLER: "COL-ASUS-RYU360",
    },
  },
];
