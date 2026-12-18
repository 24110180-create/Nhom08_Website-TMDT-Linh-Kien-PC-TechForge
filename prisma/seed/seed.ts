import "dotenv/config";
import crypto from "node:crypto";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import bcrypt from "bcryptjs";
import {
  CategoryCode,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma,
  PrismaClient,
  Role,
  SecuritySeverity,
  TargetSegment,
} from "../../src/generated/prisma/client";
import { checkPcCompatibility, type PcBuildComponentInput } from "../../src/lib/compatibility";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set in environment.");
}

const adapter = new PrismaMariaDb(connectionString);
const prisma = new PrismaClient({ adapter });

// Deterministic PRNG so seeded datasets remain reproducible for Chapter 3 reports
function createRng(seed = 20261218) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = createRng(20261218);

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

function pickWeighted<T>(items: ReadonlyArray<{ value: T; weight: number }>): T {
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  let r = rng() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item.value;
  }
  return items[items.length - 1].value;
}

function randInt(min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function roundVnd(amount: number): number {
  return Math.round(amount / 10000) * 10000;
}

interface SeedProductDef {
  sku: string;
  name: string;
  slug: string;
  brand: string;
  categoryCode: CategoryCode;
  salePrice: number;
  marginRatio: number; // costPrice = roundVnd(salePrice * (1 - marginRatio))
  stockQty: number;
  ratingAvg: number;
  reviewCount: number;
  description: string;
  spec: {
    socket?: string;
    ramType?: string;
    ramSlots?: number;
    maxRamGb?: number;
    ramCapacityGb?: number;
    tdpWatt?: number;
    psuWattage?: number;
    formFactor?: string;
    vgaLengthMm?: number;
    caseMaxVgaMm?: number;
    specJson?: Prisma.InputJsonValue;
  };
}

const CATEGORIES: Array<{
  code: CategoryCode;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
}> = [
  { code: "CPU", name: "Vi xử lý (CPU)", slug: "cpu", description: "Bộ vi xử lý Intel & AMD hiệu năng cao", sortOrder: 1 },
  { code: "MAINBOARD", name: "Bo mạch chủ (Mainboard)", slug: "mainboard", description: "Mainboard chipset Intel & AMD chuẩn ATX/mATX/ITX", sortOrder: 2 },
  { code: "RAM", name: "Bộ nhớ trong (RAM)", slug: "ram", description: "RAM DDR4 & DDR5 tốc độ cao", sortOrder: 3 },
  { code: "VGA", name: "Card màn hình (VGA)", slug: "vga", description: "GPU NVIDIA GeForce RTX & AMD Radeon RX", sortOrder: 4 },
  { code: "SSD", name: "Ổ cứng SSD NVMe", slug: "ssd", description: "SSD PCIe Gen3/Gen4/Gen5 tốc độ cao", sortOrder: 5 },
  { code: "PSU", name: "Nguồn máy tính (PSU)", slug: "psu", description: "Bộ nguồn chuẩn 80 Plus Bronze/Gold/Platinum", sortOrder: 6 },
  { code: "CASE", name: "Vỏ máy tính (Case)", slug: "case", description: "Thùng máy tính thoáng khí & kính cường lực", sortOrder: 7 },
  { code: "COOLER", name: "Tản nhiệt (Cooler)", slug: "cooler", description: "Tản nhiệt khí tháp đôi & Tản nhiệt nước AIO", sortOrder: 8 },
];

// 8 categories x 8 products = 64 realistic PC components
const PRODUCTS: SeedProductDef[] = [
  // ==================== CPU (8) — margin 10% - 14% ====================
  {
    sku: "CPU-INT-12100F",
    name: "Intel Core i3-12100F (4 Nhân / 8 Luồng, Turbo 4.3GHz)",
    slug: "intel-core-i3-12100f",
    brand: "Intel",
    categoryCode: "CPU",
    salePrice: 2290000,
    marginRatio: 0.13,
    stockQty: 45,
    ratingAvg: 4.7,
    reviewCount: 84,
    description: "CPU quốc dân phân khúc phổ thông cho văn phòng và gaming eSports.",
    spec: { socket: "LGA1700", tdpWatt: 58, specJson: { cores: 4, threads: 8, boostGhz: 4.3 } },
  },
  {
    sku: "CPU-INT-13400F",
    name: "Intel Core i5-13400F (10 Nhân / 16 Luồng, Turbo 4.6GHz)",
    slug: "intel-core-i5-13400f",
    brand: "Intel",
    categoryCode: "CPU",
    salePrice: 4690000,
    marginRatio: 0.12,
    stockQty: 52,
    ratingAvg: 4.9,
    reviewCount: 196,
    description: "CPU tầm trung bán chạy nhất cho cấu hình Gaming 1080p/2K.",
    spec: { socket: "LGA1700", tdpWatt: 65, specJson: { cores: 10, threads: 16, boostGhz: 4.6 } },
  },
  {
    sku: "CPU-INT-14400F",
    name: "Intel Core i5-14400F (10 Nhân / 16 Luồng, Turbo 4.7GHz)",
    slug: "intel-core-i5-14400f",
    brand: "Intel",
    categoryCode: "CPU",
    salePrice: 5190000,
    marginRatio: 0.12,
    stockQty: 38,
    ratingAvg: 4.8,
    reviewCount: 112,
    description: "CPU Intel Gen 14 cân bằng hiệu năng đơn nhân và đa nhân.",
    spec: { socket: "LGA1700", tdpWatt: 65, specJson: { cores: 10, threads: 16, boostGhz: 4.7 } },
  },
  {
    sku: "CPU-INT-14600K",
    name: "Intel Core i5-14600K (14 Nhân / 20 Luồng, Turbo 5.3GHz)",
    slug: "intel-core-i5-14600k",
    brand: "Intel",
    categoryCode: "CPU",
    salePrice: 7990000,
    marginRatio: 0.11,
    stockQty: 26,
    ratingAvg: 4.8,
    reviewCount: 95,
    description: "CPU dòng K mở khóa hệ số nhân cho Gaming và đồ họa.",
    spec: { socket: "LGA1700", tdpWatt: 125, specJson: { cores: 14, threads: 20, boostGhz: 5.3 } },
  },
  {
    sku: "CPU-INT-14700K",
    name: "Intel Core i7-14700K (20 Nhân / 28 Luồng, Turbo 5.6GHz)",
    slug: "intel-core-i7-14700k",
    brand: "Intel",
    categoryCode: "CPU",
    salePrice: 10890000,
    marginRatio: 0.10,
    stockQty: 18,
    ratingAvg: 4.9,
    reviewCount: 73,
    description: "CPU Workstation/Gaming cao cấp với 20 nhân xử lý đa nhiệm.",
    spec: { socket: "LGA1700", tdpWatt: 125, specJson: { cores: 20, threads: 28, boostGhz: 5.6 } },
  },
  {
    sku: "CPU-INT-U7-265K",
    name: "Intel Core Ultra 7 265K (20 Nhân / 20 Luồng, LGA1851)",
    slug: "intel-core-ultra-7-265k",
    brand: "Intel",
    categoryCode: "CPU",
    salePrice: 11490000,
    marginRatio: 0.11,
    stockQty: 14,
    ratingAvg: 4.7,
    reviewCount: 31,
    description: "CPU Arrow Lake thế hệ mới tích hợp NPU tăng tốc AI.",
    spec: { socket: "LGA1851", tdpWatt: 125, specJson: { cores: 20, threads: 20, boostGhz: 5.5 } },
  },
  {
    sku: "CPU-AMD-7600",
    name: "AMD Ryzen 5 7600 (6 Nhân / 12 Luồng, AM5)",
    slug: "amd-ryzen-5-7600",
    brand: "AMD",
    categoryCode: "CPU",
    salePrice: 4990000,
    marginRatio: 0.12,
    stockQty: 40,
    ratingAvg: 4.8,
    reviewCount: 141,
    description: "CPU nền tảng AM5 tối ưu chi phí hiệu năng cùng DDR5.",
    spec: { socket: "AM5", tdpWatt: 65, specJson: { cores: 6, threads: 12, boostGhz: 5.1 } },
  },
  {
    sku: "CPU-AMD-7800X3D",
    name: "AMD Ryzen 7 7800X3D (8 Nhân / 16 Luồng, 3D V-Cache)",
    slug: "amd-ryzen-7-7800x3d",
    brand: "AMD",
    categoryCode: "CPU",
    salePrice: 10490000,
    marginRatio: 0.10,
    stockQty: 20,
    ratingAvg: 5.0,
    reviewCount: 168,
    description: "Vua hiệu năng Gaming với 96MB bộ nhớ đệm 3D V-Cache.",
    spec: { socket: "AM5", tdpWatt: 120, specJson: { cores: 8, threads: 16, l3CacheMb: 96 } },
  },

  // ==================== MAINBOARD (8) — margin 14% - 18% ====================
  {
    sku: "MB-ASUS-H610M-D4",
    name: "ASUS PRIME H610M-K D4 (LGA1700 / DDR4)",
    slug: "asus-prime-h610m-k-d4",
    brand: "ASUS",
    categoryCode: "MAINBOARD",
    salePrice: 1990000,
    marginRatio: 0.17,
    stockQty: 42,
    ratingAvg: 4.6,
    reviewCount: 64,
    description: "Bo mạch chủ H610 tiết kiệm cho cấu hình văn phòng và i3/i5.",
    spec: { socket: "LGA1700", ramType: "DDR4", ramSlots: 2, maxRamGb: 64, formFactor: "MATX", specJson: { chipset: "H610" } },
  },
  {
    sku: "MB-MSI-B760M-P-D4",
    name: "MSI PRO B760M-P DDR4 (LGA1700 / 4 Khe RAM)",
    slug: "msi-pro-b760m-p-ddr4",
    brand: "MSI",
    categoryCode: "MAINBOARD",
    salePrice: 2890000,
    marginRatio: 0.16,
    stockQty: 48,
    ratingAvg: 4.8,
    reviewCount: 148,
    description: "Mainboard B760M DDR4 phổ biến nhất ghép cặp Core i5-13400F.",
    spec: { socket: "LGA1700", ramType: "DDR4", ramSlots: 4, maxRamGb: 128, formFactor: "MATX", specJson: { chipset: "B760", m2Slots: 2 } },
  },
  {
    sku: "MB-ASUS-B760M-D4",
    name: "ASUS TUF GAMING B760M-PLUS WIFI D4",
    slug: "asus-tuf-gaming-b760m-plus-wifi-d4",
    brand: "ASUS",
    categoryCode: "MAINBOARD",
    salePrice: 4190000,
    marginRatio: 0.15,
    stockQty: 30,
    ratingAvg: 4.8,
    reviewCount: 109,
    description: "Mainboard TUF chuẩn quân đội tích hợp WiFi 6 cho LGA1700.",
    spec: { socket: "LGA1700", ramType: "DDR4", ramSlots: 4, maxRamGb: 128, formFactor: "MATX", specJson: { chipset: "B760", wifi: true } },
  },
  {
    sku: "MB-GIG-B760M-D5",
    name: "GIGABYTE B760M AORUS ELITE AX DDR5",
    slug: "gigabyte-b760m-aorus-elite-ax-ddr5",
    brand: "GIGABYTE",
    categoryCode: "MAINBOARD",
    salePrice: 4590000,
    marginRatio: 0.15,
    stockQty: 25,
    ratingAvg: 4.8,
    reviewCount: 77,
    description: "Mainboard B760M hỗ trợ DDR5 tốc độ cao và VRM 12+1+1 pha.",
    spec: { socket: "LGA1700", ramType: "DDR5", ramSlots: 4, maxRamGb: 192, formFactor: "MATX", specJson: { chipset: "B760", wifi: true } },
  },
  {
    sku: "MB-ASUS-Z790-P-D5",
    name: "ASUS PRIME Z790-P WIFI DDR5 (ATX)",
    slug: "asus-prime-z790-p-wifi-ddr5",
    brand: "ASUS",
    categoryCode: "MAINBOARD",
    salePrice: 6490000,
    marginRatio: 0.14,
    stockQty: 18,
    ratingAvg: 4.8,
    reviewCount: 52,
    description: "Bo mạch chủ Z790 ATX cho CPU Intel dòng K và RAM DDR5.",
    spec: { socket: "LGA1700", ramType: "DDR5", ramSlots: 4, maxRamGb: 192, formFactor: "ATX", specJson: { chipset: "Z790", wifi: true } },
  },
  {
    sku: "MB-MSI-Z890-PRO",
    name: "MSI PRO Z890-P WIFI (LGA1851 / DDR5)",
    slug: "msi-pro-z890-p-wifi-lga1851",
    brand: "MSI",
    categoryCode: "MAINBOARD",
    salePrice: 7290000,
    marginRatio: 0.15,
    stockQty: 12,
    ratingAvg: 4.7,
    reviewCount: 24,
    description: "Mainboard chipset Z890 hỗ trợ Intel Core Ultra thế hệ mới.",
    spec: { socket: "LGA1851", ramType: "DDR5", ramSlots: 4, maxRamGb: 256, formFactor: "ATX", specJson: { chipset: "Z890", wifi: true } },
  },
  {
    sku: "MB-ASROCK-A620M",
    name: "ASRock A620M-HDV/M.2+ (AM5 / DDR5)",
    slug: "asrock-a620m-hdv-m2-plus",
    brand: "ASRock",
    categoryCode: "MAINBOARD",
    salePrice: 2590000,
    marginRatio: 0.18,
    stockQty: 30,
    ratingAvg: 4.6,
    reviewCount: 41,
    description: "Bo mạch chủ AM5 DDR5 giá tối ưu cho Ryzen 5 7600.",
    spec: { socket: "AM5", ramType: "DDR5", ramSlots: 2, maxRamGb: 96, formFactor: "MATX", specJson: { chipset: "A620" } },
  },
  {
    sku: "MB-MSI-B650-TOMAHAWK",
    name: "MSI MAG B650 TOMAHAWK WIFI (AM5 / DDR5 / ATX)",
    slug: "msi-mag-b650-tomahawk-wifi",
    brand: "MSI",
    categoryCode: "MAINBOARD",
    salePrice: 5690000,
    marginRatio: 0.15,
    stockQty: 26,
    ratingAvg: 4.9,
    reviewCount: 134,
    description: "Mainboard AM5 quốc dân với dàn VRM mát mẻ và 3 khe M.2.",
    spec: { socket: "AM5", ramType: "DDR5", ramSlots: 4, maxRamGb: 192, formFactor: "ATX", specJson: { chipset: "B650", wifi: true } },
  },

  // ==================== RAM (8) — margin 16% - 22% ====================
  {
    sku: "RAM-KIN-8G-D4",
    name: "Kingston Fury Beast 8GB (1x8GB) DDR4 3200MHz",
    slug: "kingston-fury-beast-8gb-ddr4-3200",
    brand: "Kingston",
    categoryCode: "RAM",
    salePrice: 550000,
    marginRatio: 0.21,
    stockQty: 75,
    ratingAvg: 4.7,
    reviewCount: 92,
    description: "RAM DDR4 8GB cho máy văn phòng hoặc nâng cấp kênh đôi.",
    spec: { ramType: "DDR4", ramCapacityGb: 8, specJson: { speedMhz: 3200, modulesCount: 1 } },
  },
  {
    sku: "RAM-COR-16G-D4",
    name: "Corsair Vengeance LPX 16GB (1x16GB) DDR4 3200MHz",
    slug: "corsair-vengeance-lpx-16gb-ddr4-3200",
    brand: "Corsair",
    categoryCode: "RAM",
    salePrice: 990000,
    marginRatio: 0.20,
    stockQty: 80,
    ratingAvg: 4.8,
    reviewCount: 185,
    description: "RAM DDR4 16GB ổn định, tản nhiệt nhôm low-profile.",
    spec: { ramType: "DDR4", ramCapacityGb: 16, specJson: { speedMhz: 3200, modulesCount: 1 } },
  },
  {
    sku: "RAM-GSK-16G-2X8-D4",
    name: "G.SKILL Ripjaws V 16GB (2x8GB) DDR4 3200MHz",
    slug: "gskill-ripjaws-v-16gb-2x8-ddr4",
    brand: "G.SKILL",
    categoryCode: "RAM",
    salePrice: 1090000,
    marginRatio: 0.20,
    stockQty: 55,
    ratingAvg: 4.8,
    reviewCount: 118,
    description: "Kit RAM Dual Channel 16GB DDR4 tối ưu hiệu năng Gaming.",
    spec: { ramType: "DDR4", ramCapacityGb: 16, specJson: { speedMhz: 3200, modulesCount: 2 } },
  },
  {
    sku: "RAM-COR-32G-2X16-D4",
    name: "Corsair Vengeance RGB RS 32GB (2x16GB) DDR4 3600MHz",
    slug: "corsair-vengeance-rgb-32gb-2x16-ddr4",
    brand: "Corsair",
    categoryCode: "RAM",
    salePrice: 2190000,
    marginRatio: 0.19,
    stockQty: 36,
    ratingAvg: 4.8,
    reviewCount: 68,
    description: "Kit RAM DDR4 32GB LED RGB đồng bộ cho đồ họa và gaming.",
    spec: { ramType: "DDR4", ramCapacityGb: 32, specJson: { speedMhz: 3600, modulesCount: 2 } },
  },
  {
    sku: "RAM-KIN-16G-D5",
    name: "Kingston Fury Beast 16GB (1x16GB) DDR5 5600MHz",
    slug: "kingston-fury-beast-16gb-ddr5-5600",
    brand: "Kingston",
    categoryCode: "RAM",
    salePrice: 1490000,
    marginRatio: 0.18,
    stockQty: 48,
    ratingAvg: 4.7,
    reviewCount: 54,
    description: "Thanh RAM DDR5 16GB khởi điểm cho hệ thống AM5/LGA1700.",
    spec: { ramType: "DDR5", ramCapacityGb: 16, specJson: { speedMhz: 5600, modulesCount: 1 } },
  },
  {
    sku: "RAM-GSK-32G-D5",
    name: "G.SKILL Trident Z5 Neo RGB 32GB (2x16GB) DDR5 6000MHz",
    slug: "gskill-trident-z5-neo-32gb-ddr5-6000",
    brand: "G.SKILL",
    categoryCode: "RAM",
    salePrice: 3390000,
    marginRatio: 0.17,
    stockQty: 44,
    ratingAvg: 4.9,
    reviewCount: 163,
    description: "Kit RAM DDR5 6000MHz CL30 tối ưu AMD EXPO & Intel XMP.",
    spec: { ramType: "DDR5", ramCapacityGb: 32, specJson: { speedMhz: 6000, modulesCount: 2 } },
  },
  {
    sku: "RAM-COR-48G-D5",
    name: "Corsair Dominator Titanium 48GB (2x24GB) DDR5 6400MHz",
    slug: "corsair-dominator-48gb-ddr5-6400",
    brand: "Corsair",
    categoryCode: "RAM",
    salePrice: 5490000,
    marginRatio: 0.16,
    stockQty: 16,
    ratingAvg: 4.9,
    reviewCount: 28,
    description: "Kit RAM dung lượng cao 48GB thế hệ mới cho dựng phim 4K.",
    spec: { ramType: "DDR5", ramCapacityGb: 48, specJson: { speedMhz: 6400, modulesCount: 2 } },
  },
  {
    sku: "RAM-GSK-64G-D5",
    name: "G.SKILL Trident Z5 RGB 64GB (2x32GB) DDR5 6000MHz",
    slug: "gskill-trident-z5-64gb-ddr5-6000",
    brand: "G.SKILL",
    categoryCode: "RAM",
    salePrice: 6390000,
    marginRatio: 0.17,
    stockQty: 18,
    ratingAvg: 4.9,
    reviewCount: 44,
    description: "Kit RAM Workstation 64GB DDR5 cho AI, máy ảo và render 3D.",
    spec: { ramType: "DDR5", ramCapacityGb: 64, specJson: { speedMhz: 6000, modulesCount: 2 } },
  },

  // ==================== VGA (8) — margin 10% - 13% (mỏng hơn) ====================
  {
    sku: "VGA-SAP-RX6600",
    name: "Sapphire Pulse AMD Radeon RX 6600 8GB GDDR6",
    slug: "sapphire-pulse-rx-6600-8gb",
    brand: "Sapphire",
    categoryCode: "VGA",
    salePrice: 5290000,
    marginRatio: 0.12,
    stockQty: 30,
    ratingAvg: 4.7,
    reviewCount: 79,
    description: "Card đồ họa 1080p tiết kiệm điện, hiệu năng trên giá tốt.",
    spec: { tdpWatt: 132, vgaLengthMm: 193, specJson: { vramGb: 8, chipset: "RX 6600" } },
  },
  {
    sku: "VGA-GIG-RX7600",
    name: "GIGABYTE Radeon RX 7600 GAMING OC 8GB GDDR6",
    slug: "gigabyte-rx-7600-gaming-oc-8gb",
    brand: "GIGABYTE",
    categoryCode: "VGA",
    salePrice: 7190000,
    marginRatio: 0.12,
    stockQty: 24,
    ratingAvg: 4.7,
    reviewCount: 51,
    description: "Card AMD RDNA 3 3 quạt mát mẻ cho Gaming Full HD.",
    spec: { tdpWatt: 165, vgaLengthMm: 282, specJson: { vramGb: 8, chipset: "RX 7600" } },
  },
  {
    sku: "VGA-MSI-3060-12G",
    name: "MSI GeForce RTX 3060 VENTUS 2X 12G OC",
    slug: "msi-rtx-3060-ventus-2x-12gb",
    brand: "MSI",
    categoryCode: "VGA",
    salePrice: 7490000,
    marginRatio: 0.11,
    stockQty: 28,
    ratingAvg: 4.8,
    reviewCount: 112,
    description: "Card 12GB VRAM giá mềm phục vụ tốt đồ họa Stable Diffusion.",
    spec: { tdpWatt: 170, vgaLengthMm: 235, specJson: { vramGb: 12, chipset: "RTX 3060" } },
  },
  {
    sku: "VGA-ASUS-4060-8G",
    name: "ASUS Dual GeForce RTX 4060 OC Edition 8GB GDDR6",
    slug: "asus-dual-rtx-4060-oc-8gb",
    brand: "ASUS",
    categoryCode: "VGA",
    salePrice: 8290000,
    marginRatio: 0.11,
    stockQty: 45,
    ratingAvg: 4.9,
    reviewCount: 214,
    description: "Card RTX 4060 hỗ trợ DLSS 3 và Frame Generation cực mát.",
    spec: { tdpWatt: 115, vgaLengthMm: 227, specJson: { vramGb: 8, chipset: "RTX 4060" } },
  },
  {
    sku: "VGA-GIG-4060TI-8G",
    name: "GIGABYTE GeForce RTX 4060 Ti EAGLE OC 8GB",
    slug: "gigabyte-rtx-4060-ti-eagle-oc-8gb",
    brand: "GIGABYTE",
    categoryCode: "VGA",
    salePrice: 10990000,
    marginRatio: 0.11,
    stockQty: 22,
    ratingAvg: 4.8,
    reviewCount: 83,
    description: "VGA chiến mượt mọi tựa game AAA ở thiết lập High/Ultra 1080p-2K.",
    spec: { tdpWatt: 160, vgaLengthMm: 272, specJson: { vramGb: 8, chipset: "RTX 4060 Ti" } },
  },
  {
    sku: "VGA-ASUS-4070S-12G",
    name: "ASUS TUF Gaming GeForce RTX 4070 SUPER 12GB GDDR6X",
    slug: "asus-tuf-rtx-4070-super-12gb",
    brand: "ASUS",
    categoryCode: "VGA",
    salePrice: 17490000,
    marginRatio: 0.10,
    stockQty: 24,
    ratingAvg: 4.9,
    reviewCount: 137,
    description: "Card đồ họa tối ưu 2K 144Hz và dựng hình 3D chuyên nghiệp.",
    spec: { tdpWatt: 220, vgaLengthMm: 301, specJson: { vramGb: 12, chipset: "RTX 4070 SUPER" } },
  },
  {
    sku: "VGA-MSI-4070TIS-16G",
    name: "MSI GeForce RTX 4070 Ti SUPER GAMING X SLIM 16GB",
    slug: "msi-rtx-4070-ti-super-gaming-x-slim-16gb",
    brand: "MSI",
    categoryCode: "VGA",
    salePrice: 24490000,
    marginRatio: 0.10,
    stockQty: 14,
    ratingAvg: 4.9,
    reviewCount: 61,
    description: "Card 16GB VRAM GDDR6X hiệu năng mạnh mẽ cho AI & 4K Gaming.",
    spec: { tdpWatt: 285, vgaLengthMm: 307, specJson: { vramGb: 16, chipset: "RTX 4070 Ti SUPER" } },
  },
  {
    sku: "VGA-ASUS-4080S-16G",
    name: "ASUS ROG Strix GeForce RTX 4080 SUPER OC 16GB",
    slug: "asus-rog-strix-rtx-4080-super-16gb",
    brand: "ASUS",
    categoryCode: "VGA",
    salePrice: 32990000,
    marginRatio: 0.10,
    stockQty: 10,
    ratingAvg: 5.0,
    reviewCount: 39,
    description: "Flagship GPU tản nhiệt 3.5 slot dành cho Workstation và 4K Ultra.",
    spec: { tdpWatt: 320, vgaLengthMm: 357, specJson: { vramGb: 16, chipset: "RTX 4080 SUPER" } },
  },

  // ==================== SSD (8) — margin 15% - 20% ====================
  {
    sku: "SSD-KIN-NV2-500G",
    name: "Kingston NV2 500GB M.2 2280 NVMe PCIe Gen4",
    slug: "kingston-nv2-500gb-nvme",
    brand: "Kingston",
    categoryCode: "SSD",
    salePrice: 990000,
    marginRatio: 0.19,
    stockQty: 70,
    ratingAvg: 4.6,
    reviewCount: 154,
    description: "SSD NVMe 500GB giá tốt khởi động Windows nhanh.",
    spec: { formFactor: "M.2 2280", specJson: { capacityGb: 500, readMbS: 3500 } },
  },
  {
    sku: "SSD-WD-SN580-500G",
    name: "WD Blue SN580 500GB NVMe M.2 PCIe Gen4",
    slug: "wd-blue-sn580-500gb-nvme",
    brand: "Western Digital",
    categoryCode: "SSD",
    salePrice: 1190000,
    marginRatio: 0.18,
    stockQty: 58,
    ratingAvg: 4.7,
    reviewCount: 88,
    description: "Ổ cứng SSD độ bền cao cho học tập và văn phòng.",
    spec: { formFactor: "M.2 2280", specJson: { capacityGb: 500, readMbS: 4000 } },
  },
  {
    sku: "SSD-CRU-P3P-1TB",
    name: "Crucial P3 Plus 1TB M.2 NVMe PCIe Gen4",
    slug: "crucial-p3-plus-1tb-nvme",
    brand: "Crucial",
    categoryCode: "SSD",
    salePrice: 1790000,
    marginRatio: 0.18,
    stockQty: 46,
    ratingAvg: 4.7,
    reviewCount: 97,
    description: "SSD 1TB tốc độ 5000MB/s lưu trữ thoải mái thư viện game.",
    spec: { formFactor: "M.2 2280", specJson: { capacityGb: 1000, readMbS: 5000 } },
  },
  {
    sku: "SSD-KIN-KC3000-1TB",
    name: "Kingston KC3000 1TB M.2 NVMe PCIe Gen4 (7000MB/s)",
    slug: "kingston-kc3000-1tb-nvme",
    brand: "Kingston",
    categoryCode: "SSD",
    salePrice: 2390000,
    marginRatio: 0.17,
    stockQty: 38,
    ratingAvg: 4.9,
    reviewCount: 142,
    description: "SSD PCIe 4.0 có DRAM Cache hiệu năng cao.",
    spec: { formFactor: "M.2 2280", specJson: { capacityGb: 1000, readMbS: 7000 } },
  },
  {
    sku: "SSD-WD-SN850X-1TB",
    name: "WD Black SN850X 1TB M.2 NVMe PCIe Gen4",
    slug: "wd-black-sn850x-1tb-nvme",
    brand: "Western Digital",
    categoryCode: "SSD",
    salePrice: 2590000,
    marginRatio: 0.16,
    stockQty: 30,
    ratingAvg: 4.9,
    reviewCount: 110,
    description: "SSD chuyên dụng cho Gaming tốc độ đọc 7300 MB/s.",
    spec: { formFactor: "M.2 2280", specJson: { capacityGb: 1000, readMbS: 7300 } },
  },
  {
    sku: "SSD-SAM-990P-1TB",
    name: "Samsung 990 PRO 1TB NVMe M.2 PCIe Gen4 x4",
    slug: "samsung-990-pro-1tb-nvme-gen4",
    brand: "Samsung",
    categoryCode: "SSD",
    salePrice: 2790000,
    marginRatio: 0.16,
    stockQty: 42,
    ratingAvg: 4.9,
    reviewCount: 175,
    description: "SSD đầu bảng Samsung tốc độ đọc 7450 MB/s.",
    spec: { formFactor: "M.2 2280", specJson: { capacityGb: 1000, readMbS: 7450 } },
  },
  {
    sku: "SSD-SAM-990P-2TB",
    name: "Samsung 990 PRO 2TB NVMe M.2 PCIe Gen4 x4",
    slug: "samsung-990-pro-2tb-nvme-gen4",
    brand: "Samsung",
    categoryCode: "SSD",
    salePrice: 4890000,
    marginRatio: 0.15,
    stockQty: 20,
    ratingAvg: 4.9,
    reviewCount: 63,
    description: "SSD 2TB hiệu năng cao cho Workstation dựng phim và AI dataset.",
    spec: { formFactor: "M.2 2280", specJson: { capacityGb: 2000, readMbS: 7450 } },
  },
  {
    sku: "SSD-CRU-T700-2TB",
    name: "Crucial T700 2TB PCIe Gen5 NVMe M.2 (12400MB/s)",
    slug: "crucial-t700-2tb-pcie-gen5",
    brand: "Crucial",
    categoryCode: "SSD",
    salePrice: 6990000,
    marginRatio: 0.15,
    stockQty: 10,
    ratingAvg: 4.8,
    reviewCount: 19,
    description: "SSD PCIe Gen5 siêu tốc 12.4GB/s dành cho hệ thống cao cấp.",
    spec: { formFactor: "M.2 2280", specJson: { capacityGb: 2000, readMbS: 12400 } },
  },

  // ==================== PSU (8) — margin 22% - 28% (lãi cao hơn) ====================
  {
    sku: "PSU-DEEP-PK550D",
    name: "DeepCool PK550D 550W 80 Plus Bronze",
    slug: "deepcool-pk550d-550w-bronze",
    brand: "DeepCool",
    categoryCode: "PSU",
    salePrice: 1090000,
    marginRatio: 0.27,
    stockQty: 40,
    ratingAvg: 4.7,
    reviewCount: 65,
    description: "Nguồn 550W DC-to-DC ổn định cho cấu hình văn phòng/gaming nhẹ.",
    spec: { psuWattage: 550, formFactor: "ATX", specJson: { efficiency: "80 Plus Bronze" } },
  },
  {
    sku: "PSU-MSI-A650BN",
    name: "MSI MAG A650BN 650W 80 Plus Bronze",
    slug: "msi-mag-a650bn-650w-bronze",
    brand: "MSI",
    categoryCode: "PSU",
    salePrice: 1390000,
    marginRatio: 0.26,
    stockQty: 60,
    ratingAvg: 4.8,
    reviewCount: 203,
    description: "Nguồn 650W bán chạy nhất cho combo RTX 4060.",
    spec: { psuWattage: 650, formFactor: "ATX", specJson: { efficiency: "80 Plus Bronze" } },
  },
  {
    sku: "PSU-COR-CX650",
    name: "Corsair CX650 650W 80 Plus Bronze",
    slug: "corsair-cx650-650w-bronze",
    brand: "Corsair",
    categoryCode: "PSU",
    salePrice: 1590000,
    marginRatio: 0.25,
    stockQty: 35,
    ratingAvg: 4.8,
    reviewCount: 114,
    description: "Nguồn Corsair bảo hành 5 năm, độ ồn thấp.",
    spec: { psuWattage: 650, formFactor: "ATX", specJson: { efficiency: "80 Plus Bronze" } },
  },
  {
    sku: "PSU-COOL-MWE750",
    name: "Cooler Master MWE 750 Bronze V2 750W",
    slug: "cooler-master-mwe-750-bronze-v2",
    brand: "Cooler Master",
    categoryCode: "PSU",
    salePrice: 1890000,
    marginRatio: 0.25,
    stockQty: 32,
    ratingAvg: 4.7,
    reviewCount: 81,
    description: "Nguồn 750W công suất thực cho cấu hình RTX 4060 Ti / RX 7600.",
    spec: { psuWattage: 750, formFactor: "ATX", specJson: { efficiency: "80 Plus Bronze" } },
  },
  {
    sku: "PSU-MSI-A750GL",
    name: "MSI MAG A750GL PCIE5 750W 80 Plus Gold Full Modular",
    slug: "msi-mag-a750gl-pcie5-750w-gold",
    brand: "MSI",
    categoryCode: "PSU",
    salePrice: 2690000,
    marginRatio: 0.24,
    stockQty: 34,
    ratingAvg: 4.9,
    reviewCount: 129,
    description: "Nguồn 750W ATX 3.0 sẵn đầu 12VHPWR cho RTX 4070 SUPER.",
    spec: { psuWattage: 750, formFactor: "ATX", specJson: { efficiency: "80 Plus Gold", atx3: true } },
  },
  {
    sku: "PSU-COR-RM850E",
    name: "Corsair RM850e 850W 80 Plus Gold ATX 3.0 Full Modular",
    slug: "corsair-rm850e-850w-gold-atx3",
    brand: "Corsair",
    categoryCode: "PSU",
    salePrice: 3390000,
    marginRatio: 0.23,
    stockQty: 26,
    ratingAvg: 4.9,
    reviewCount: 98,
    description: "Nguồn 850W tụ Nhật, quạt Zero RPM cho RTX 4070 TiS / 4080S.",
    spec: { psuWattage: 850, formFactor: "ATX", specJson: { efficiency: "80 Plus Gold", atx3: true } },
  },
  {
    sku: "PSU-ASUS-TUF1000G",
    name: "ASUS TUF Gaming 1000W 80 Plus Gold ATX 3.0",
    slug: "asus-tuf-gaming-1000w-gold-atx3",
    brand: "ASUS",
    categoryCode: "PSU",
    salePrice: 4490000,
    marginRatio: 0.22,
    stockQty: 14,
    ratingAvg: 4.9,
    reviewCount: 37,
    description: "Nguồn 1000W bo mạch phủ chống ẩm chuẩn quân đội.",
    spec: { psuWattage: 1000, formFactor: "ATX", specJson: { efficiency: "80 Plus Gold", atx3: true } },
  },
  {
    sku: "PSU-SEA-PX1000",
    name: "Seasonic VERTEX PX-1000 1000W 80 Plus Platinum ATX 3.0",
    slug: "seasonic-vertex-px-1000-platinum",
    brand: "Seasonic",
    categoryCode: "PSU",
    salePrice: 6290000,
    marginRatio: 0.22,
    stockQty: 9,
    ratingAvg: 5.0,
    reviewCount: 21,
    description: "Nguồn Platinum cao cấp nhất dành cho Workstation chạy tải 24/7.",
    spec: { psuWattage: 1000, formFactor: "ATX", specJson: { efficiency: "80 Plus Platinum", atx3: true } },
  },

  // ==================== CASE (8) — margin 24% - 30% (lãi cao hơn) ====================
  {
    sku: "CASE-XIG-NYX",
    name: "Xigmatek NYX 3F Micro-ATX (Kèm 3 Fan RGB)",
    slug: "xigmatek-nyx-3f-matx",
    brand: "Xigmatek",
    categoryCode: "CASE",
    salePrice: 790000,
    marginRatio: 0.30,
    stockQty: 45,
    ratingAvg: 4.5,
    reviewCount: 72,
    description: "Vỏ case mATX gọn gàng giá tốt kèm sẵn 3 quạt.",
    spec: { formFactor: "MATX", caseMaxVgaMm: 280, specJson: { includedFans: 3 } },
  },
  {
    sku: "CASE-DEEP-CH370",
    name: "DeepCool CH370 Micro-ATX (Hỗ trợ Radiator 360mm)",
    slug: "deepcool-ch370-matx-black",
    brand: "DeepCool",
    categoryCode: "CASE",
    salePrice: 1190000,
    marginRatio: 0.28,
    stockQty: 32,
    ratingAvg: 4.7,
    reviewCount: 58,
    description: "Case mATX tối giản kèm giá đỡ VGA và mặt lưới từ tính.",
    spec: { formFactor: "MATX", caseMaxVgaMm: 320, specJson: { includedFans: 1 } },
  },
  {
    sku: "CASE-MON-AIR100",
    name: "Montech AIR 100 ARGB Micro-ATX (Kèm 4 Fan ARGB)",
    slug: "montech-air-100-argb-matx-black",
    brand: "Montech",
    categoryCode: "CASE",
    salePrice: 1290000,
    marginRatio: 0.28,
    stockQty: 48,
    ratingAvg: 4.8,
    reviewCount: 165,
    description: "Case mATX thoáng khí quốc dân với 4 quạt ARGB đồng bộ.",
    spec: { formFactor: "MATX", caseMaxVgaMm: 330, specJson: { includedFans: 4 } },
  },
  {
    sku: "CASE-MON-SKY2",
    name: "Montech SKY TWO ATX Bể Cá (Kèm 4 Fan ARGB)",
    slug: "montech-sky-two-atx-black",
    brand: "Montech",
    categoryCode: "CASE",
    salePrice: 2090000,
    marginRatio: 0.26,
    stockQty: 26,
    ratingAvg: 4.8,
    reviewCount: 93,
    description: "Case bể cá ATX hai mặt kính cường lực hỗ trợ VGA dài 400mm.",
    spec: { formFactor: "ATX", caseMaxVgaMm: 400, specJson: { includedFans: 4 } },
  },
  {
    sku: "CASE-COR-4000D",
    name: "Corsair 4000D Airflow Mid-Tower ATX (Đen)",
    slug: "corsair-4000d-airflow-atx-black",
    brand: "Corsair",
    categoryCode: "CASE",
    salePrice: 2290000,
    marginRatio: 0.25,
    stockQty: 30,
    ratingAvg: 4.9,
    reviewCount: 138,
    description: "Vỏ case ATX tối ưu luồng gió kinh điển của Corsair.",
    spec: { formFactor: "ATX", caseMaxVgaMm: 360, specJson: { includedFans: 2 } },
  },
  {
    sku: "CASE-NZXT-H6FLOW",
    name: "NZXT H6 Flow Dual-Chamber Mid-Tower ATX (Đen)",
    slug: "nzxt-h6-flow-atx-black",
    brand: "NZXT",
    categoryCode: "CASE",
    salePrice: 2990000,
    marginRatio: 0.25,
    stockQty: 20,
    ratingAvg: 4.9,
    reviewCount: 84,
    description: "Case bể cá góc vát hai khoang tối ưu làm mát GPU.",
    spec: { formFactor: "ATX", caseMaxVgaMm: 365, specJson: { includedFans: 3 } },
  },
  {
    sku: "CASE-LIAN-O11D",
    name: "Lian Li O11 Dynamic EVO ATX (Đen)",
    slug: "lian-li-o11-dynamic-evo-atx",
    brand: "Lian Li",
    categoryCode: "CASE",
    salePrice: 4190000,
    marginRatio: 0.24,
    stockQty: 14,
    ratingAvg: 5.0,
    reviewCount: 67,
    description: "Case hi-end đảo chiều linh hoạt cho dàn PC custom.",
    spec: { formFactor: "EATX", caseMaxVgaMm: 422, specJson: { includedFans: 0 } },
  },
  {
    sku: "CASE-COOL-NR200P",
    name: "Cooler Master MasterBox NR200P Mini-ITX",
    slug: "cooler-master-nr200p-mini-itx",
    brand: "Cooler Master",
    categoryCode: "CASE",
    salePrice: 2190000,
    marginRatio: 0.27,
    stockQty: 12,
    ratingAvg: 4.8,
    reviewCount: 33,
    description: "Case SFF Mini-ITX siêu nhỏ gọn nhưng vẫn lắp vừa VGA 330mm.",
    spec: { formFactor: "ITX", caseMaxVgaMm: 330, specJson: { includedFans: 2 } },
  },

  // ==================== COOLER (8) — margin 23% - 29% (lãi cao hơn) ====================
  {
    sku: "COOL-ID-SE214XT",
    name: "ID-COOLING SE-214-XT ARGB (Tản khí 4 ống đồng)",
    slug: "id-cooling-se-214-xt-argb",
    brand: "ID-COOLING",
    categoryCode: "COOLER",
    salePrice: 450000,
    marginRatio: 0.29,
    stockQty: 65,
    ratingAvg: 4.8,
    reviewCount: 190,
    description: "Tản nhiệt khí quốc dân cho i3/i5 và Ryzen 5.",
    spec: { tdpWatt: 180, specJson: { type: "AIR", supportedSockets: "LGA1700,LGA1851,AM5" } },
  },
  {
    sku: "COOL-DEEP-AG400",
    name: "DeepCool AG400 PLUS (2 Quạt 120mm)",
    slug: "deepcool-ag400-plus",
    brand: "DeepCool",
    categoryCode: "COOLER",
    salePrice: 650000,
    marginRatio: 0.28,
    stockQty: 44,
    ratingAvg: 4.8,
    reviewCount: 87,
    description: "Tản nhiệt khí tháp đơn 2 quạt push-pull mát mẻ.",
    spec: { tdpWatt: 220, specJson: { type: "AIR", supportedSockets: "LGA1700,LGA1851,AM5" } },
  },
  {
    sku: "COOL-THM-PA120SE",
    name: "Thermalright Peerless Assassin 120 SE ARGB",
    slug: "thermalright-peerless-assassin-120-se-argb",
    brand: "Thermalright",
    categoryCode: "COOLER",
    salePrice: 890000,
    marginRatio: 0.27,
    stockQty: 58,
    ratingAvg: 4.9,
    reviewCount: 221,
    description: "Tản nhiệt khí tháp đôi 6 ống đồng hiệu năng vượt tầm giá.",
    spec: { tdpWatt: 260, specJson: { type: "AIR", supportedSockets: "LGA1700,LGA1851,AM5" } },
  },
  {
    sku: "COOL-NOC-D15",
    name: "Noctua NH-D15 chromax.black (Tháp đôi Cao cấp)",
    slug: "noctua-nh-d15-chromax-black",
    brand: "Noctua",
    categoryCode: "COOLER",
    salePrice: 2790000,
    marginRatio: 0.23,
    stockQty: 15,
    ratingAvg: 5.0,
    reviewCount: 49,
    description: "Huyền thoại tản nhiệt khí siêu êm của Noctua.",
    spec: { tdpWatt: 280, specJson: { type: "AIR", supportedSockets: "LGA1700,LGA1851,AM5" } },
  },
  {
    sku: "COOL-ID-FX240",
    name: "ID-COOLING FROSTFLOW X 240 LITE (AIO 240mm)",
    slug: "id-cooling-frostflow-x-240-lite",
    brand: "ID-COOLING",
    categoryCode: "COOLER",
    salePrice: 1290000,
    marginRatio: 0.27,
    stockQty: 30,
    ratingAvg: 4.7,
    reviewCount: 74,
    description: "Tản nhiệt nước AIO 240mm giá dễ tiếp cận.",
    spec: { tdpWatt: 250, specJson: { type: "AIO_240", supportedSockets: "LGA1700,LGA1851,AM5" } },
  },
  {
    sku: "COOL-THM-FN240",
    name: "Thermalright Frozen Notte 240 BLACK ARGB",
    slug: "thermalright-frozen-notte-240-argb",
    brand: "Thermalright",
    categoryCode: "COOLER",
    salePrice: 1690000,
    marginRatio: 0.26,
    stockQty: 26,
    ratingAvg: 4.8,
    reviewCount: 68,
    description: "AIO 240mm bơm ngoài êm ái với block gương vô cực.",
    spec: { tdpWatt: 280, specJson: { type: "AIO_240", supportedSockets: "LGA1700,LGA1851,AM5" } },
  },
  {
    sku: "COOL-DEEP-LS720",
    name: "DeepCool LS720 360mm ARGB Liquid Cooler",
    slug: "deepcool-ls720-360mm-aio",
    brand: "DeepCool",
    categoryCode: "COOLER",
    salePrice: 2890000,
    marginRatio: 0.24,
    stockQty: 22,
    ratingAvg: 4.9,
    reviewCount: 95,
    description: "Tản nhiệt nước AIO 360mm giải nhiệt hoàn hảo cho i7/Ryzen 7.",
    spec: { tdpWatt: 300, specJson: { type: "AIO_360", supportedSockets: "LGA1700,LGA1851,AM5" } },
  },
  {
    sku: "COOL-NZXT-K360",
    name: "NZXT Kraken Elite 360 RGB (Màn hình LCD)",
    slug: "nzxt-kraken-elite-360-rgb-lcd",
    brand: "NZXT",
    categoryCode: "COOLER",
    salePrice: 6490000,
    marginRatio: 0.23,
    stockQty: 10,
    ratingAvg: 5.0,
    reviewCount: 41,
    description: "Tản nhiệt nước 360mm có màn hình LCD IPS hiển thị nhiệt độ & GIF.",
    spec: { tdpWatt: 320, specJson: { type: "AIO_360", supportedSockets: "LGA1700,LGA1851,AM5" } },
  },
];

const FIRST_NAMES = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Huỳnh", "Phan", "Vũ", "Võ", "Đặng", "Bùi", "Đỗ"];
const MIDDLE_NAMES = ["Minh", "Quốc", "Anh", "Gia", "Thanh", "Ngọc", "Hoàng", "Đức", "Hải", "Khánh", "Thảo", "Phương"];
const LAST_NAMES = ["Khang", "Duy", "Huy", "Khoa", "Long", "Nam", "Phúc", "Quân", "Thịnh", "Tuấn", "Linh", "Trang", "Vy", "Nhi"];
const STREETS = [
  "1 Võ Văn Ngân, Thủ Đức, TP.HCM",
  "245 Nguyễn Thị Minh Khai, Quận 1, TP.HCM",
  "120 Lê Văn Việt, TP. Thủ Đức, TP.HCM",
  "88 Lý Thường Kiệt, Quận 10, TP.HCM",
  "412 Cách Mạng Tháng 8, Quận 3, TP.HCM",
  "55 Hoàng Hoa Thám, Tân Bình, TP.HCM",
  "19 Nguyễn Văn Linh, Quận 7, TP.HCM",
  "74 Phan Đăng Lưu, Phú Nhuận, TP.HCM",
  "102 Cầu Giấy, Hà Nội",
  "35 Lê Duẩn, Hải Châu, Đà Nẵng",
];

const UTM_WEIGHTS = [
  { value: "seo_organic", weight: 32 },
  { value: "user_share", weight: 22 },
  { value: "direct", weight: 20 },
  { value: "social_ads", weight: 16 },
  { value: "email_remarketing", weight: 10 },
] as const;

const DEVICE_WEIGHTS = [
  { value: "Desktop", weight: 58 },
  { value: "Mobile", weight: 34 },
  { value: "Tablet", weight: 8 },
] as const;

// Combo clusters so Network/Sankey graphs form clean co-purchase communities
const COMBO_CLUSTERS = [
  {
    name: "TechForge Gaming Quốc Dân 1080p",
    skus: [
      { slotRole: "CPU" as CategoryCode, sku: "CPU-INT-13400F", qty: 1 },
      { slotRole: "MAINBOARD" as CategoryCode, sku: "MB-MSI-B760M-P-D4", qty: 1 },
      { slotRole: "RAM" as CategoryCode, sku: "RAM-COR-16G-D4", qty: 1 },
      { slotRole: "VGA" as CategoryCode, sku: "VGA-ASUS-4060-8G", qty: 1 },
      { slotRole: "SSD" as CategoryCode, sku: "SSD-KIN-NV2-500G", qty: 1 },
      { slotRole: "PSU" as CategoryCode, sku: "PSU-MSI-A650BN", qty: 1 },
      { slotRole: "CASE" as CategoryCode, sku: "CASE-MON-AIR100", qty: 1 },
      { slotRole: "COOLER" as CategoryCode, sku: "COOL-ID-SE214XT", qty: 1 },
    ],
  },
  {
    name: "TechForge AM5 Gaming 2K",
    skus: [
      { slotRole: "CPU" as CategoryCode, sku: "CPU-AMD-7600", qty: 1 },
      { slotRole: "MAINBOARD" as CategoryCode, sku: "MB-MSI-B650-TOMAHAWK", qty: 1 },
      { slotRole: "RAM" as CategoryCode, sku: "RAM-GSK-32G-D5", qty: 1 },
      { slotRole: "VGA" as CategoryCode, sku: "VGA-ASUS-4070S-12G", qty: 1 },
      { slotRole: "SSD" as CategoryCode, sku: "SSD-SAM-990P-1TB", qty: 1 },
      { slotRole: "PSU" as CategoryCode, sku: "PSU-MSI-A750GL", qty: 1 },
      { slotRole: "CASE" as CategoryCode, sku: "CASE-COR-4000D", qty: 1 },
      { slotRole: "COOLER" as CategoryCode, sku: "COOL-THM-PA120SE", qty: 1 },
    ],
  },
  {
    name: "TechForge Workstation & 4K Pro",
    skus: [
      { slotRole: "CPU" as CategoryCode, sku: "CPU-INT-14700K", qty: 1 },
      { slotRole: "MAINBOARD" as CategoryCode, sku: "MB-ASUS-Z790-P-D5", qty: 1 },
      { slotRole: "RAM" as CategoryCode, sku: "RAM-GSK-64G-D5", qty: 1 },
      { slotRole: "VGA" as CategoryCode, sku: "VGA-ASUS-4080S-16G", qty: 1 },
      { slotRole: "SSD" as CategoryCode, sku: "SSD-SAM-990P-2TB", qty: 1 },
      { slotRole: "PSU" as CategoryCode, sku: "PSU-COR-RM850E", qty: 1 },
      { slotRole: "CASE" as CategoryCode, sku: "CASE-NZXT-H6FLOW", qty: 1 },
      { slotRole: "COOLER" as CategoryCode, sku: "COOL-DEEP-LS720", qty: 1 },
    ],
  },
  {
    name: "TechForge X3D Competitive Esports",
    skus: [
      { slotRole: "CPU" as CategoryCode, sku: "CPU-AMD-7800X3D", qty: 1 },
      { slotRole: "MAINBOARD" as CategoryCode, sku: "MB-MSI-B650-TOMAHAWK", qty: 1 },
      { slotRole: "RAM" as CategoryCode, sku: "RAM-GSK-32G-D5", qty: 1 },
      { slotRole: "VGA" as CategoryCode, sku: "VGA-MSI-4070TIS-16G", qty: 1 },
      { slotRole: "SSD" as CategoryCode, sku: "SSD-WD-SN850X-1TB", qty: 1 },
      { slotRole: "PSU" as CategoryCode, sku: "PSU-COR-RM850E", qty: 1 },
      { slotRole: "CASE" as CategoryCode, sku: "CASE-NZXT-H6FLOW", qty: 1 },
      { slotRole: "COOLER" as CategoryCode, sku: "COOL-DEEP-LS720", qty: 1 },
    ],
  },
  {
    name: "TechForge Office & Đồ họa nhẹ",
    skus: [
      { slotRole: "CPU" as CategoryCode, sku: "CPU-INT-12100F", qty: 1 },
      { slotRole: "MAINBOARD" as CategoryCode, sku: "MB-ASUS-H610M-D4", qty: 1 },
      { slotRole: "RAM" as CategoryCode, sku: "RAM-KIN-8G-D4", qty: 2 },
      { slotRole: "VGA" as CategoryCode, sku: "VGA-SAP-RX6600", qty: 1 },
      { slotRole: "SSD" as CategoryCode, sku: "SSD-WD-SN580-500G", qty: 1 },
      { slotRole: "PSU" as CategoryCode, sku: "PSU-DEEP-PK550D", qty: 1 },
      { slotRole: "CASE" as CategoryCode, sku: "CASE-XIG-NYX", qty: 1 },
      { slotRole: "COOLER" as CategoryCode, sku: "COOL-ID-SE214XT", qty: 1 },
    ],
  },
];

const UPGRADE_BUNDLES: string[][] = [
  ["CPU-INT-13400F", "MB-MSI-B760M-P-D4", "RAM-COR-16G-D4"],
  ["CPU-INT-14400F", "MB-ASUS-B760M-D4", "RAM-GSK-16G-2X8-D4"],
  ["CPU-AMD-7600", "MB-ASROCK-A620M", "RAM-KIN-16G-D5"],
  ["VGA-ASUS-4060-8G", "PSU-MSI-A650BN"],
  ["VGA-ASUS-4070S-12G", "PSU-MSI-A750GL"],
  ["SSD-SAM-990P-1TB", "RAM-GSK-32G-D5"],
  ["CASE-MON-AIR100", "COOL-ID-SE214XT", "PSU-MSI-A650BN"],
  ["CASE-NZXT-H6FLOW", "COOL-DEEP-LS720"],
  ["CPU-INT-14600K", "MB-GIG-B760M-D5", "COOL-THM-PA120SE"],
];

function buildMonthlyTimestamps(count: number, now: Date): Date[] {
  // 6 months window ending at `now`, with upward growth + weekend/promo spikes
  const start = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
  const candidateDays: Array<{ date: Date; weight: number }> = [];

  for (let d = 0; d <= 180; d++) {
    const day = new Date(start.getTime() + d * 24 * 60 * 60 * 1000);
    const monthProgress = d / 180; // 0 -> 1 growth trend
    let weight = 1 + monthProgress * 1.15;
    const dow = day.getUTCDay(); // 0=Sun, 5=Fri, 6=Sat
    if (dow === 0 || dow === 5 || dow === 6) {
      weight *= 1.45;
    }
    const dom = day.getUTCDate();
    if (dom === 10 || dom === 11 || dom === 12 || dom === 25) {
      weight *= 1.75; // double-day / payday sale spike
    }
    candidateDays.push({ date: day, weight });
  }

  const timestamps: Date[] = [];
  for (let i = 0; i < count; i++) {
    const pickedDay = pickWeighted(
      candidateDays.map((c) => ({ value: c.date, weight: c.weight })),
    );
    const dt = new Date(pickedDay);
    dt.setUTCHours(randInt(1, 16), randInt(0, 59), randInt(0, 59), 0); // 08:00-23:59 GMT+7
    if (dt > now) {
      timestamps.push(new Date(now.getTime() - randInt(1, 72) * 3600 * 1000));
    } else {
      timestamps.push(dt);
    }
  }

  return timestamps.sort((a, b) => a.getTime() - b.getTime());
}

async function resetDatabase() {
  console.log("Resetting database tables in FK-safe order...");
  await prisma.securityLog.deleteMany();
  await prisma.eventLog.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.quotation.deleteMany();
  await prisma.pcBuildItem.deleteMany();
  await prisma.pcBuild.deleteMany();
  await prisma.productSpec.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();
}

async function main() {
  const now = new Date();
  await resetDatabase();

  // 1. Users: 3 demo accounts + 40 virtual customers (password "123456", bcrypt cost 10)
  const passwordHash = await bcrypt.hash("123456", 10);

  const demoUsers: Array<{
    email: string;
    fullName: string;
    phone: string;
    role: Role;
    passwordHash: string;
  }> = [
    {
      email: "admin@techforge.vn",
      fullName: "Lê Anh Duy (Admin)",
      phone: "0901000001",
      role: "ADMIN",
      passwordHash,
    },
    {
      email: "staff@techforge.vn",
      fullName: "Nguyễn Minh Tuấn (Staff)",
      phone: "0901000002",
      role: "STAFF",
      passwordHash,
    },
    {
      email: "customer@techforge.vn",
      fullName: "Trần Quốc Bảo (Customer)",
      phone: "0901000003",
      role: "CUSTOMER",
      passwordHash,
    },
  ];

  const virtualCustomers = Array.from({ length: 40 }, (_, idx) => {
    const num = String(idx + 1).padStart(2, "0");
    const fullName = `${pick(FIRST_NAMES)} ${pick(MIDDLE_NAMES)} ${pick(LAST_NAMES)}`;
    return {
      email: `khachhang${num}@techforge.vn`,
      fullName,
      phone: `09${randInt(10, 99)}${String(randInt(100000, 999999))}`,
      role: "CUSTOMER" as Role,
      passwordHash,
    };
  });

  await prisma.user.createMany({ data: [...demoUsers, ...virtualCustomers] });
  const allUsers = await prisma.user.findMany();
  const customerUsers = allUsers.filter((u) => u.role === "CUSTOMER");

  // 2. Categories (8)
  const categoryMap = new Map<CategoryCode, string>();
  for (const cat of CATEGORIES) {
    const created = await prisma.category.create({ data: cat });
    categoryMap.set(cat.code, created.id);
  }

  // 3. Products (64) + ProductSpec + SVG image path
  type ProductWithSpec = Prisma.ProductGetPayload<{ include: { spec: true; category: true } }>;
  const productBySku = new Map<string, ProductWithSpec>();
  const allProducts: ProductWithSpec[] = [];

  for (const def of PRODUCTS) {
    const categoryId = categoryMap.get(def.categoryCode);
    if (!categoryId) continue;

    const costPrice = roundVnd(def.salePrice * (1 - def.marginRatio));
    const imageUrl = `/images/products/${def.categoryCode.toLowerCase()}.jpg`;

    const created = await prisma.product.create({
      data: {
        sku: def.sku,
        name: def.name,
        slug: def.slug,
        brand: def.brand,
        description: def.description,
        imageUrl,
        costPrice,
        salePrice: def.salePrice,
        stockQty: def.stockQty,
        ratingAvg: def.ratingAvg,
        reviewCount: def.reviewCount,
        isActive: true,
        categoryId,
        spec: {
          create: def.spec,
        },
      },
      include: { spec: true, category: true },
    });

    productBySku.set(created.sku, created);
    allProducts.push(created);
  }

  // 4. Create 400 Orders over 6 months (~45% linked to PcBuild + Quotation)
  const ORDER_COUNT = 400;
  const orderTimestamps = buildMonthlyTimestamps(ORDER_COUNT, now);

  let buildCounter = 0;
  let quoteCounter = 0;

  for (let i = 0; i < ORDER_COUNT; i++) {
    const createdAt = orderTimestamps[i];
    const customer = pick(customerUsers);
    const utmSource = pickWeighted(UTM_WEIGHTS);
    const hasBuild = (i * 37) % 100 < 45; // 45% evenly distributed across all months (180 orders)

    const ageDays = (now.getTime() - createdAt.getTime()) / (24 * 60 * 60 * 1000);
    let status: OrderStatus;
    if (ageDays > 14) {
      status = pickWeighted([
        { value: "DELIVERED" as OrderStatus, weight: 82 },
        { value: "CANCELLED" as OrderStatus, weight: 10 },
        { value: "SHIPPED" as OrderStatus, weight: 8 },
      ]);
    } else if (ageDays > 4) {
      status = pickWeighted([
        { value: "DELIVERED" as OrderStatus, weight: 45 },
        { value: "SHIPPED" as OrderStatus, weight: 25 },
        { value: "PROCESSING" as OrderStatus, weight: 18 },
        { value: "CONFIRMED" as OrderStatus, weight: 7 },
        { value: "CANCELLED" as OrderStatus, weight: 5 },
      ]);
    } else {
      status = pickWeighted([
        { value: "PENDING" as OrderStatus, weight: 30 },
        { value: "CONFIRMED" as OrderStatus, weight: 28 },
        { value: "PROCESSING" as OrderStatus, weight: 24 },
        { value: "SHIPPED" as OrderStatus, weight: 12 },
        { value: "CANCELLED" as OrderStatus, weight: 6 },
      ]);
    }

    const paymentMethod = pickWeighted([
      { value: "VNPAY" as PaymentMethod, weight: 55 },
      { value: "COD" as PaymentMethod, weight: 30 },
      { value: "INSTALLMENT" as PaymentMethod, weight: 15 },
    ]);
    const installmentMonths =
      paymentMethod === "INSTALLMENT" ? pick([6, 9, 12]) : null;

    let buildId: string | null = null;
    const orderItemsData: Array<{
      productId: string;
      quantity: number;
      unitPrice: number;
      unitCost: number;
    }> = [];

    if (hasBuild) {
      buildCounter++;
      const cluster = pick(COMBO_CLUSTERS);
      const resolvedItems = cluster.skus
        .map((s) => ({ slotRole: s.slotRole, qty: s.qty, product: productBySku.get(s.sku) }))
        .filter((x): x is { slotRole: CategoryCode; qty: number; product: ProductWithSpec } => Boolean(x.product));

      const compatInput: PcBuildComponentInput[] = resolvedItems.map((x) => ({
        slotRole: x.slotRole,
        quantity: x.qty,
        name: x.product.name,
        salePrice: Number(x.product.salePrice),
        spec: x.product.spec
          ? {
              socket: x.product.spec.socket,
              ramType: x.product.spec.ramType,
              ramSlots: x.product.spec.ramSlots,
              maxRamGb: x.product.spec.maxRamGb,
              ramCapacityGb: x.product.spec.ramCapacityGb,
              tdpWatt: x.product.spec.tdpWatt,
              psuWattage: x.product.spec.psuWattage,
              formFactor: x.product.spec.formFactor,
              vgaLengthMm: x.product.spec.vgaLengthMm,
              caseMaxVgaMm: x.product.spec.caseMaxVgaMm,
              specJson: (x.product.spec.specJson as Record<string, unknown> | null) ?? null,
            }
          : null,
      }));

      const compat = checkPcCompatibility(compatInput);
      const totalBuildPrice = resolvedItems.reduce(
        (sum, x) => sum + Number(x.product.salePrice) * x.qty,
        0,
      );

      const shareCode = `TFB-${String(buildCounter).padStart(5, "0")}`;
      const pcBuild = await prisma.pcBuild.create({
        data: {
          buildName: `${cluster.name} #${buildCounter}`,
          shareCode,
          targetSegment: compat.targetSegment as TargetSegment,
          totalPrice: totalBuildPrice,
          totalWattage: compat.estimatedSystemWatt,
          isCompatible: compat.isCompatible,
          userId: customer.id,
          createdAt,
          items: {
            create: resolvedItems.map((x) => ({
              productId: x.product.id,
              slotRole: x.slotRole,
              quantity: x.qty,
            })),
          },
        },
      });
      buildId = pcBuild.id;

      // Generate Quotation for ~50% of builds so /verify-quote has rich sample data
      if (buildCounter % 2 === 1) {
        quoteCounter++;
        const verifyCode = `TFQ-${String(quoteCounter).padStart(6, "0")}`;
        const docHashSha256 = crypto
          .createHash("sha256")
          .update(`${verifyCode}:${pcBuild.id}:${totalBuildPrice}`)
          .digest("hex");
        await prisma.quotation.create({
          data: {
            verifyCode,
            buildId: pcBuild.id,
            userId: customer.id,
            customerName: customer.fullName,
            customerEmail: customer.email,
            totalAmount: totalBuildPrice,
            docHashSha256,
            digitalSignature: crypto.createHash("sha256").update(`SIG:${docHashSha256}`).digest("base64"),
            publicKeyId: "techforge-rsa-v1",
            expiresAt: new Date(createdAt.getTime() + 14 * 24 * 60 * 60 * 1000),
            createdAt,
          },
        });
      }

      for (const x of resolvedItems) {
        orderItemsData.push({
          productId: x.product.id,
          quantity: x.qty,
          unitPrice: Number(x.product.salePrice),
          unitCost: Number(x.product.costPrice),
        });
      }
    } else {
      // Standalone or upgrade bundle order
      const useBundle = rng() < 0.72;
      const chosenSkus = new Set<string>(useBundle ? pick(UPGRADE_BUNDLES) : []);
      if (chosenSkus.size === 0 || rng() < 0.35) {
        const extraCount = randInt(1, 2);
        for (let k = 0; k < extraCount; k++) {
          chosenSkus.add(pick(allProducts).sku);
        }
      }

      for (const sku of chosenSkus) {
        const prod = productBySku.get(sku);
        if (!prod) continue;
        orderItemsData.push({
          productId: prod.id,
          quantity: prod.category.code === "RAM" ? pick([1, 2]) : 1,
          unitPrice: Number(prod.salePrice),
          unitCost: Number(prod.costPrice),
        });
      }
    }

    const totalAmount = orderItemsData.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0,
    );

    const dateTag = createdAt.toISOString().slice(0, 10).replace(/-/g, "");
    const orderCode = `TFO-${dateTag}-${String(i + 1).padStart(4, "0")}`;
    const utmCampaign =
      utmSource === "social_ads"
        ? "fb_buildpc_q4"
        : utmSource === "email_remarketing"
          ? "quote_followup"
          : utmSource === "user_share"
            ? "share_build_link"
            : null;

    let paymentStatus: PaymentStatus = "PENDING";
    let checksumValid = false;
    let responseCode: string | null = null;
    let paidAt: Date | null = null;

    if (status === "CANCELLED") {
      paymentStatus = paymentMethod === "VNPAY" ? "FAILED" : "PENDING";
      responseCode = paymentMethod === "VNPAY" ? "24" : null;
    } else if (
      paymentMethod === "VNPAY" &&
      (status === "CONFIRMED" || status === "PROCESSING" || status === "SHIPPED" || status === "DELIVERED")
    ) {
      paymentStatus = "SUCCESS";
      checksumValid = true;
      responseCode = "00";
      paidAt = new Date(createdAt.getTime() + randInt(2, 15) * 60 * 1000);
    } else if (status === "DELIVERED") {
      paymentStatus = "SUCCESS";
      checksumValid = paymentMethod !== "VNPAY";
      paidAt = new Date(createdAt.getTime() + randInt(24, 96) * 60 * 60 * 1000);
    }

    await prisma.order.create({
      data: {
        orderCode,
        userId: customer.id,
        buildId,
        customerName: customer.fullName,
        customerPhone: customer.phone || "0901234567",
        customerEmail: customer.email,
        shippingAddress: pick(STREETS),
        status,
        paymentMethod,
        installmentMonths,
        totalAmount,
        utmSource,
        utmCampaign,
        createdAt,
        items: {
          create: orderItemsData,
        },
        payments: {
          create: {
            txnRef: `${createdAt.getTime()}${String(i + 1).padStart(3, "0")}`,
            vnpTransactionNo:
              paymentMethod === "VNPAY" && paymentStatus === "SUCCESS"
                ? `VNP${14000000 + i}`
                : null,
            amount: totalAmount,
            bankCode: paymentMethod === "VNPAY" ? pick(["NCB", "VCB", "TCB", "MB", "BIDV"]) : null,
            responseCode,
            status: paymentStatus,
            checksumValid,
            paidAt,
            createdAt,
          },
        },
      },
    });
  }

  // 5. Generate 4,200+ EventLog records matching conversion funnel
  // Funnel target counts across 1,450 unique sessions -> 4,380+ events
  // page_view (1450) -> product_view (1080) -> build_pc_start (740) -> build_pc_complete (480) -> add_to_cart (560) -> begin_checkout (440) -> purchase (360)
  // Wait: strictly monotonic funnel:
  // page_view (1450) > product_view (1080) > build_pc_start (740) > build_pc_complete (520) > add_to_cart (460) > begin_checkout (410) > purchase (360)
  // Total = 1450 + 1080 + 740 + 520 + 460 + 410 + 360 = 5,020 events!
  const TOTAL_SESSIONS = 1450;
  const sessionTimestamps = buildMonthlyTimestamps(TOTAL_SESSIONS, now);
  const eventRows: Prisma.EventLogCreateManyInput[] = [];

  for (let s = 0; s < TOTAL_SESSIONS; s++) {
    const baseTime = sessionTimestamps[s];
    const sessionId = `sess_${String(s + 1).padStart(5, "0")}`;
    const utmSource = pickWeighted(UTM_WEIGHTS);
    const deviceType = pickWeighted(DEVICE_WEIGHTS);
    const userId = rng() < 0.45 ? pick(customerUsers).id : null;
    const sampleProduct = pick(allProducts);

    // Step 1: page_view (100% -> 1450)
    eventRows.push({
      sessionId,
      userId,
      eventName: "page_view",
      pagePath: pick(["/", "/products", "/build-pc"]),
      utmSource,
      deviceType,
      createdAt: baseTime,
    });

    // Step 2: product_view (~74.5% -> ~1080)
    if (s < 1080) {
      eventRows.push({
        sessionId,
        userId,
        eventName: "product_view",
        pagePath: `/products/${sampleProduct.slug}`,
        productId: sampleProduct.id,
        utmSource,
        deviceType,
        createdAt: new Date(baseTime.getTime() + 45 * 1000),
      });
    }

    // Step 3: build_pc_start (740)
    if (s < 740) {
      eventRows.push({
        sessionId,
        userId,
        eventName: "build_pc_start",
        pagePath: "/build-pc",
        utmSource,
        deviceType,
        createdAt: new Date(baseTime.getTime() + 120 * 1000),
      });
    }

    // Step 4: build_pc_complete (520)
    if (s < 520) {
      eventRows.push({
        sessionId,
        userId,
        eventName: "build_pc_complete",
        pagePath: "/build-pc",
        utmSource,
        deviceType,
        createdAt: new Date(baseTime.getTime() + 260 * 1000),
      });
    }

    // Step 5: add_to_cart (460)
    if (s < 460) {
      eventRows.push({
        sessionId,
        userId,
        eventName: "add_to_cart",
        pagePath: "/cart",
        productId: sampleProduct.id,
        utmSource,
        deviceType,
        createdAt: new Date(baseTime.getTime() + 340 * 1000),
      });
    }

    // Step 6: begin_checkout (410)
    if (s < 410) {
      eventRows.push({
        sessionId,
        userId,
        eventName: "begin_checkout",
        pagePath: "/checkout",
        utmSource,
        deviceType,
        createdAt: new Date(baseTime.getTime() + 420 * 1000),
      });
    }

    // Step 7: purchase (360)
    if (s < 360) {
      eventRows.push({
        sessionId,
        userId,
        eventName: "purchase",
        pagePath: "/checkout",
        utmSource,
        deviceType,
        createdAt: new Date(baseTime.getTime() + 560 * 1000),
      });
    }
  }

  const CHUNK_SIZE = 1000;
  for (let start = 0; start < eventRows.length; start += CHUNK_SIZE) {
    await prisma.eventLog.createMany({
      data: eventRows.slice(start, start + CHUNK_SIZE),
    });
  }

  // 6. Generate 90 realistic SecurityLog records
  const SECURITY_EVENT_SPECS: Array<{
    eventType: string;
    severity: SecuritySeverity;
    weight: number;
    details: () => Prisma.InputJsonValue;
  }> = [
    {
      eventType: "LOGIN_FAILED",
      severity: "MEDIUM",
      weight: 30,
      details: () => ({ reason: "INVALID_PASSWORD", attemptCount: randInt(2, 5) }),
    },
    {
      eventType: "INVALID_PAYMENT_CHECKSUM",
      severity: "CRITICAL",
      weight: 12,
      details: () => ({ gateway: "VNPAY", reason: "vnp_SecureHash mismatch" }),
    },
    {
      eventType: "ABNORMAL_ORDER_CANCEL",
      severity: "HIGH",
      weight: 14,
      details: () => ({ cancelledInWindow: randInt(3, 6), windowMinutes: 30 }),
    },
    {
      eventType: "RATE_LIMIT_EXCEEDED",
      severity: "HIGH",
      weight: 20,
      details: () => ({ endpoint: pick(["/api/auth/login", "/api/ai-advisor", "/api/build-pc"]), limit: 30 }),
    },
    {
      eventType: "VALIDATION_ERROR",
      severity: "LOW",
      weight: 24,
      details: () => ({ endpoint: pick(["/api/orders", "/api/products", "/api/build-pc"]), field: "payload" }),
    },
  ];

  const SAMPLE_IPS = [
    "14.161.42.19",
    "113.160.128.54",
    "171.244.89.11",
    "42.114.205.77",
    "27.72.104.33",
    "103.18.140.92",
  ];
  const SAMPLE_UAS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) Safari/604.1",
    "python-requests/2.32.3",
    "curl/8.9.1",
  ];

  const securityTimestamps = buildMonthlyTimestamps(90, now);
  const securityRows: Prisma.SecurityLogCreateManyInput[] = securityTimestamps.map((ts) => {
    const spec = pickWeighted(SECURITY_EVENT_SPECS.map((s) => ({ value: s, weight: s.weight })));
    return {
      userId: rng() < 0.4 ? pick(customerUsers).id : null,
      eventType: spec.eventType,
      severity: spec.severity,
      ipAddress: pick(SAMPLE_IPS),
      userAgent: pick(SAMPLE_UAS),
      details: spec.details(),
      createdAt: ts,
    };
  });

  await prisma.securityLog.createMany({ data: securityRows });

  // ==================== 7. Print Chapter 3 Summary Tables ====================
  console.log("\n========================================================");
  console.log("  TECHFORGE PC — BÁO CÁO THỐNG KÊ DỮ LIỆU SEED (CHƯƠNG 3)");
  console.log("========================================================\n");

  const productsWithCat = await prisma.product.findMany({
    include: { category: true },
  });
  const catStats = new Map<
    string,
    { count: number; totalMarginPct: number; totalStock: number }
  >();
  for (const p of productsWithCat) {
    const key = p.category.code;
    const sale = Number(p.salePrice);
    const cost = Number(p.costPrice);
    const marginPct = sale > 0 ? ((sale - cost) / sale) * 100 : 0;
    const cur = catStats.get(key) ?? { count: 0, totalMarginPct: 0, totalStock: 0 };
    cur.count += 1;
    cur.totalMarginPct += marginPct;
    cur.totalStock += p.stockQty;
    catStats.set(key, cur);
  }
  console.log("1) SẢN PHẨM THEO DANH MỤC (Tổng:", productsWithCat.length, "SP /", CATEGORIES.length, "danh mục):");
  console.table(
    CATEGORIES.map((c) => {
      const s = catStats.get(c.code)!;
      return {
        DanhMuc: c.code,
        SoSanPham: s.count,
        TonKhoTong: s.totalStock,
        BienLoiNhuanTB: `${(s.totalMarginPct / s.count).toFixed(1)}%`,
      };
    }),
  );

  const ordersAll = await prisma.order.findMany({
    select: {
      createdAt: true,
      status: true,
      utmSource: true,
      buildId: true,
      totalAmount: true,
    },
  });

  const byMonth = new Map<string, { orders: number; revenue: number; withBuild: number }>();
  const byStatus = new Map<string, number>();
  const byUtm = new Map<string, { orders: number; revenue: number }>();

  for (const o of ordersAll) {
    const monthKey = o.createdAt.toISOString().slice(0, 7);
    const m = byMonth.get(monthKey) ?? { orders: 0, revenue: 0, withBuild: 0 };
    m.orders += 1;
    m.revenue += Number(o.totalAmount);
    if (o.buildId) m.withBuild += 1;
    byMonth.set(monthKey, m);

    byStatus.set(o.status, (byStatus.get(o.status) ?? 0) + 1);

    const utm = o.utmSource ?? "unknown";
    const u = byUtm.get(utm) ?? { orders: 0, revenue: 0 };
    u.orders += 1;
    u.revenue += Number(o.totalAmount);
    byUtm.set(utm, u);
  }

  console.log("2) ĐƠN HÀNG THEO THÁNG (Tổng:", ordersAll.length, "đơn | Có PcBuild:", buildCounter, "| Báo giá:", quoteCounter, "):");
  console.table(
    Array.from(byMonth.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, v]) => ({
        Thang: month,
        SoDon: v.orders,
        DonKemBuildPC: v.withBuild,
        DoanhThuTrieuVND: (v.revenue / 1_000_000).toFixed(2),
      })),
  );

  console.log("3) ĐƠN HÀNG THEO TRẠNG THÁI:");
  console.table(
    Array.from(byStatus.entries()).map(([status, count]) => ({
      TrangThai: status,
      SoDon: count,
      TyLe: `${((count / ordersAll.length) * 100).toFixed(1)}%`,
    })),
  );

  console.log("4) ĐƠN HÀNG THEO NGUỒN UTM:");
  console.table(
    Array.from(byUtm.entries())
      .sort((a, b) => b[1].orders - a[1].orders)
      .map(([utm, v]) => ({
        UTMSource: utm,
        SoDon: v.orders,
        TyLe: `${((v.orders / ordersAll.length) * 100).toFixed(1)}%`,
        DoanhThuTrieuVND: (v.revenue / 1_000_000).toFixed(2),
      })),
  );

  const eventByStep = await prisma.eventLog.groupBy({
    by: ["eventName"],
    _count: { _all: true },
  });
  const eventByDevice = await prisma.eventLog.groupBy({
    by: ["deviceType"],
    _count: { _all: true },
  });

  console.log("5) EVENT LOGS PHỄU CHUYỂN ĐỔI (Tổng:", eventRows.length, "bản ghi):");
  console.table(
    eventByStep
      .sort((a, b) => b._count._all - a._count._all)
      .map((e) => ({ BuocPhieu: e.eventName, SoLuong: e._count._all })),
  );
  console.table(
    eventByDevice.map((d) => ({ ThietBi: d.deviceType, SoLuong: d._count._all })),
  );

  const secByType = await prisma.securityLog.groupBy({
    by: ["eventType", "severity"],
    _count: { _all: true },
  });
  console.log("6) SECURITY LOGS (Tổng:", securityRows.length, "bản ghi):");
  console.table(
    secByType.map((s) => ({
      LoaiSuKien: s.eventType,
      MucDo: s.severity,
      SoLuong: s._count._all,
    })),
  );
  console.log("7) TÀI KHOẢN SEED:", allUsers.length, "tài khoản (3 demo + 40 khách hàng ảo, mật khẩu: 123456).");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
