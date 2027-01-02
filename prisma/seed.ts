import "dotenv/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import {
  BuildSegment,
  CategoryCode,
  CategoryGroupType,
  DeviceType,
  DigitalDocType,
  DiscountType,
  EmailStatus,
  EmailType,
  EventType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  PrismaClient,
  Role,
} from "../src/generated/prisma/client";
import { evaluatePcBuild, type ProductSpecsJson } from "../src/lib/compatibility";
import { calculateHaversineKm, calculateInstallmentPlan, calculateShippingFee } from "../src/lib/security";
import { signDigitalDocument } from "../src/lib/signature";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL chưa được cấu hình trong .env");
}

const prisma = new PrismaClient({
  adapter: new PrismaMariaDb(connectionString),
});

// Deterministic PRNG để seed lặp lại ra cùng xu hướng đẹp & hợp lý
let rngState = 430984;
function rand(): number {
  rngState = (rngState * 1664525 + 1013904223) >>> 0;
  return rngState / 0x100000000;
}
function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(rand() * arr.length)];
}
function randInt(min: number, max: number): number {
  return min + Math.floor(rand() * (max - min + 1));
}
function roundPrice(v: number): number {
  return Math.round(v / 10_000) * 10_000;
}
function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const CATEGORIES_DATA: Array<{
  code: CategoryCode;
  name: string;
  slug: string;
  groupType: CategoryGroupType;
  displayOrder: number;
}> = [
  { code: "CPU", name: "Vi xử lý (CPU)", slug: "cpu", groupType: "CORE_PC", displayOrder: 1 },
  { code: "MAINBOARD", name: "Bo mạch chủ (Mainboard)", slug: "mainboard", groupType: "CORE_PC", displayOrder: 2 },
  { code: "RAM", name: "Bộ nhớ RAM", slug: "ram", groupType: "CORE_PC", displayOrder: 3 },
  { code: "VGA", name: "Card đồ họa (VGA)", slug: "vga", groupType: "CORE_PC", displayOrder: 4 },
  { code: "SSD", name: "Ổ cứng SSD NVMe", slug: "ssd", groupType: "CORE_PC", displayOrder: 5 },
  { code: "PSU", name: "Nguồn máy tính (PSU)", slug: "psu", groupType: "CORE_PC", displayOrder: 6 },
  { code: "CASE", name: "Vỏ máy tính (Case)", slug: "case", groupType: "CORE_PC", displayOrder: 7 },
  { code: "COOLER", name: "Tản nhiệt CPU", slug: "cooler", groupType: "CORE_PC", displayOrder: 8 },
  { code: "MONITOR", name: "Màn hình Gaming", slug: "monitor", groupType: "PERIPHERAL", displayOrder: 9 },
  { code: "KEYBOARD", name: "Bàn phím cơ", slug: "keyboard", groupType: "PERIPHERAL", displayOrder: 10 },
  { code: "MOUSE", name: "Chuột Gaming", slug: "mouse", groupType: "PERIPHERAL", displayOrder: 11 },
];

interface SeedProductDef {
  sku: string;
  category: CategoryCode;
  name: string;
  brand: string;
  price: number;
  originalPrice: number;
  costPct: number; // 0.75 - 0.88
  stock: number;
  imageUrl: string;
  description: string;
  specs: ProductSpecsJson;
}

// 75 sản phẩm thực tế thuộc 11 danh mục (8 CORE_PC + 3 PERIPHERAL) — mỗi SP 1 ảnh riêng biệt (75/75)
const PRODUCTS_DATA: SeedProductDef[] = [
  // === CPU (8) ===
  { sku: "CPU-I5-14400F", category: "CPU", name: "Intel Core i5-14400F (10C/16T, 4.7GHz)", brand: "Intel", price: 4_890_000, originalPrice: 5_490_000, costPct: 0.86, stock: 34, imageUrl: "/images/products/cpu.jpg", description: "CPU tầm trung quốc dân Intel Gen 14 socket LGA1700, hiệu năng gaming 1080p mượt mà và tiết kiệm điện.", specs: { socket: "LGA1700", cores: "10C/16T", boostClock: "4.7GHz", tdp: 65, ramSupport: ["DDR4", "DDR5"] } },
  { sku: "CPU-I5-14600K", category: "CPU", name: "Intel Core i5-14600K (14C/20T, 5.3GHz)", brand: "Intel", price: 7_490_000, originalPrice: 8_290_000, costPct: 0.85, stock: 22, imageUrl: "/images/products/cpu-intel.jpg", description: "CPU mở khóa hệ số nhân lý tưởng cho dàn PC Gaming 2K và xử lý đa nhiệm đồ họa nặng.", specs: { socket: "LGA1700", cores: "14C/20T", boostClock: "5.3GHz", tdp: 125, ramSupport: ["DDR4", "DDR5"] } },
  { sku: "CPU-I7-14700K", category: "CPU", name: "Intel Core i7-14700K (20C/28T, 5.6GHz)", brand: "Intel", price: 10_490_000, originalPrice: 11_590_000, costPct: 0.86, stock: 16, imageUrl: "/images/products/cpu-i7-13700k.jpg", description: "Sức mạnh 20 nhân 28 luồng phục vụ render video 4K, Blender, lập trình AI và gaming đỉnh cao.", specs: { socket: "LGA1700", cores: "20C/28T", boostClock: "5.6GHz", tdp: 125, ramSupport: ["DDR4", "DDR5"] } },
  { sku: "CPU-I9-14900K", category: "CPU", name: "Intel Core i9-14900K (24C/32T, 6.0GHz)", brand: "Intel", price: 14_290_000, originalPrice: 15_990_000, costPct: 0.87, stock: 8, imageUrl: "/images/products/cpu-i9-14900kf.jpg", description: "Flagship LGA1700 xung nhịp tối đa 6.0GHz dành cho Workstation và người dùng cực đoan.", specs: { socket: "LGA1700", cores: "24C/32T", boostClock: "6.0GHz", tdp: 150, ramSupport: ["DDR4", "DDR5"] } },
  { sku: "CPU-U5-245K", category: "CPU", name: "Intel Core Ultra 5 245K (14C/14T, 5.2GHz)", brand: "Intel", price: 7_990_000, originalPrice: 8_690_000, costPct: 0.85, stock: 15, imageUrl: "/images/products/cpu-ultra.jpg", description: "Kiến trúc Arrow Lake mới socket LGA1851, tích hợp NPU tăng tốc AI và tối ưu nhiệt độ.", specs: { socket: "LGA1851", cores: "14C/14T", boostClock: "5.2GHz", tdp: 125, ramSupport: ["DDR5"] } },
  { sku: "CPU-U7-265K", category: "CPU", name: "Intel Core Ultra 7 265K (20C/20T, 5.5GHz)", brand: "Intel", price: 10_990_000, originalPrice: 12_290_000, costPct: 0.86, stock: 11, imageUrl: "/images/products/cpu-i7-12700k.jpg", description: "CPU thế hệ Core Ultra 200S hiệu suất cao trên nền tảng Z890 PCIe 5.0.", specs: { socket: "LGA1851", cores: "20C/20T", boostClock: "5.5GHz", tdp: 125, ramSupport: ["DDR5"] } },
  { sku: "CPU-R5-7500F", category: "CPU", name: "AMD Ryzen 5 7500F (6C/12T, 5.0GHz)", brand: "AMD", price: 4_190_000, originalPrice: 4_690_000, costPct: 0.84, stock: 40, imageUrl: "/images/products/cpu-amd.jpg", description: "Lựa chọn AM5 DDR5 giá mềm nhất, hiệu năng đơn nhân vượt trội cho dàn PC Esports & AAA.", specs: { socket: "AM5", cores: "6C/12T", boostClock: "5.0GHz", tdp: 65, ramSupport: ["DDR5"] } },
  { sku: "CPU-R7-7800X3D", category: "CPU", name: "AMD Ryzen 7 7800X3D (8C/16T, 3D V-Cache)", brand: "AMD", price: 10_690_000, originalPrice: 11_990_000, costPct: 0.86, stock: 14, imageUrl: "/images/products/cpu-ryzen-x3d.jpg", description: "Vua gaming với bộ nhớ đệm 3D V-Cache 96MB L3, FPS cực cao và mát mẻ.", specs: { socket: "AM5", cores: "8C/16T", boostClock: "5.0GHz", tdp: 120, ramSupport: ["DDR5"] } },

  // === MAINBOARD (8) ===
  { sku: "MB-ASUS-B760M-D4", category: "MAINBOARD", name: "ASUS TUF Gaming B760M-PLUS WiFi D4", brand: "ASUS", price: 3_690_000, originalPrice: 4_190_000, costPct: 0.82, stock: 26, imageUrl: "/images/products/main-asus.jpg", description: "Mainboard B760M chuẩn DDR4 bền bỉ chuẩn quân đội TUF, tích hợp WiFi 6.", specs: { socket: "LGA1700", chipset: "B760M", ramType: "DDR4", ramSlots: 4, formFactor: "mATX", m2Slots: 2 } },
  { sku: "MB-MSI-B760M-P-D4", category: "MAINBOARD", name: "MSI PRO B760M-A WiFi DDR4", brand: "MSI", price: 3_190_000, originalPrice: 3_590_000, costPct: 0.81, stock: 31, imageUrl: "/images/products/main-msi.jpg", description: "Bo mạch chủ kinh tế cho cấu hình văn phòng và gaming 1080p dùng RAM DDR4.", specs: { socket: "LGA1700", chipset: "B760M", ramType: "DDR4", ramSlots: 4, formFactor: "mATX", m2Slots: 2 } },
  { sku: "MB-GIGA-B760M-D5", category: "MAINBOARD", name: "Gigabyte B760M AORUS Elite AX DDR5", brand: "Gigabyte", price: 4_190_000, originalPrice: 4_690_000, costPct: 0.82, stock: 20, imageUrl: "/images/products/main-gigabyte.jpg", description: "VRM khỏe 12+1+1 phase, hỗ trợ RAM DDR5 tốc độ cao kèm tản M.2 lớn.", specs: { socket: "LGA1700", chipset: "B760M", ramType: "DDR5", ramSlots: 4, formFactor: "mATX", m2Slots: 2 } },
  { sku: "MB-ASUS-Z790-ATX", category: "MAINBOARD", name: "ASUS ROG Strix Z790-F Gaming WiFi II", brand: "ASUS", price: 8_990_000, originalPrice: 9_990_000, costPct: 0.84, stock: 9, imageUrl: "/images/products/mainboard.jpg", description: "Mainboard cao cấp ATX cho i7/i9-14900K, PCIe 5.0 và WiFi 7.", specs: { socket: "LGA1700", chipset: "Z790", ramType: "DDR5", ramSlots: 4, formFactor: "ATX", m2Slots: 5 } },
  { sku: "MB-MSI-Z890-TOM", category: "MAINBOARD", name: "MSI MAG Z890 Tomahawk WiFi", brand: "MSI", price: 7_890_000, originalPrice: 8_690_000, costPct: 0.83, stock: 12, imageUrl: "/images/products/mb-msi-z87.jpg", description: "Nền tảng socket LGA1851 tối ưu cho dòng Intel Core Ultra 200S.", specs: { socket: "LGA1851", chipset: "Z890", ramType: "DDR5", ramSlots: 4, formFactor: "ATX", m2Slots: 4 } },
  { sku: "MB-GIGA-Z890-AUR", category: "MAINBOARD", name: "Gigabyte Z890 AORUS Elite WiFi7", brand: "Gigabyte", price: 8_490_000, originalPrice: 9_290_000, costPct: 0.84, stock: 7, imageUrl: "/images/products/mb-gigabyte-2019.jpg", description: "Trang bị Thunderbolt 4, WiFi 7 và PCIe 5.0 dành cho Creator & Gamer.", specs: { socket: "LGA1851", chipset: "Z890", ramType: "DDR5", ramSlots: 4, formFactor: "ATX", m2Slots: 4 } },
  { sku: "MB-MSI-B650M-P", category: "MAINBOARD", name: "MSI MAG B650M Mortar WiFi", brand: "MSI", price: 4_790_000, originalPrice: 5_290_000, costPct: 0.82, stock: 24, imageUrl: "/images/products/main-b650.jpg", description: "Mainboard AM5 bán chạy nhất cho Ryzen 5 7500F và Ryzen 7 7800X3D.", specs: { socket: "AM5", chipset: "B650M", ramType: "DDR5", ramSlots: 4, formFactor: "mATX", m2Slots: 2 } },
  { sku: "MB-ASUS-X870-STX", category: "MAINBOARD", name: "ASUS ROG Strix X870-A Gaming WiFi", brand: "ASUS", price: 9_690_000, originalPrice: 10_790_000, costPct: 0.84, stock: 6, imageUrl: "/images/products/mb-am5-comp.jpg", description: "Bo mạch chủ AM5 flagship tone trắng bạc, hỗ trợ USB4 và DDR5 EXPO 8000+.", specs: { socket: "AM5", chipset: "X870", ramType: "DDR5", ramSlots: 4, formFactor: "ATX", m2Slots: 4 } },

  // === RAM (7) ===
  { sku: "RAM-COR-16-D4", category: "RAM", name: "Corsair Vengeance LPX 16GB (2x8GB) DDR4 3200MHz", brand: "Corsair", price: 1_090_000, originalPrice: 1_290_000, costPct: 0.78, stock: 45, imageUrl: "/images/products/ram-ddr4.jpg", description: "Kit RAM DDR4 ổn định cao, tản nhôm thấp không cấn tản khí.", specs: { ramType: "DDR4", capacity: "16GB (2x8GB)", sticks: 2, bus: "3200MHz", cas: "CL16" } },
  { sku: "RAM-KIN-32-D4", category: "RAM", name: "Kingston Fury Beast 32GB (2x16GB) DDR4 3200MHz", brand: "Kingston", price: 1_890_000, originalPrice: 2_190_000, costPct: 0.79, stock: 38, imageUrl: "/images/products/ram-kingston-dimm.jpg", description: "Dung lượng 32GB DDR4 đa nhiệm thoải mái cho mở tab, Photoshop và Premiere.", specs: { ramType: "DDR4", capacity: "32GB (2x16GB)", sticks: 2, bus: "3200MHz", cas: "CL16" } },
  { sku: "RAM-XPG-16-D4", category: "RAM", name: "ADATA XPG Spectrix D35G RGB 16GB (2x8GB) DDR4 3200MHz", brand: "ADATA", price: 1_190_000, originalPrice: 1_390_000, costPct: 0.77, stock: 30, imageUrl: "/images/products/ram.jpg", description: "RAM DDR4 RGB thiết kế góc cạnh gọn gàng, đồng bộ ánh sáng RGB.", specs: { ramType: "DDR4", capacity: "16GB (2x8GB)", sticks: 2, bus: "3200MHz", cas: "CL16" } },
  { sku: "RAM-COR-32-D5", category: "RAM", name: "Corsair Vengeance RGB 32GB (2x16GB) DDR5 6000MHz", brand: "Corsair", price: 3_190_000, originalPrice: 3_690_000, costPct: 0.8, stock: 33, imageUrl: "/images/products/ram-ddr5.jpg", description: "Điểm ngọt DDR5 6000MHz hỗ trợ cả Intel XMP 3.0 lẫn AMD EXPO.", specs: { ramType: "DDR5", capacity: "32GB (2x16GB)", sticks: 2, bus: "6000MHz", cas: "CL36" } },
  { sku: "RAM-KIN-16-D5", category: "RAM", name: "Kingston Fury Beast 16GB (1x16GB) DDR5 5600MHz", brand: "Kingston", price: 1_490_000, originalPrice: 1_690_000, costPct: 0.79, stock: 29, imageUrl: "/images/products/ram-hynix-ddr5.jpg", description: "Thanh đơn 16GB DDR5 dễ nâng cấp lên 32GB Dual Channel về sau.", specs: { ramType: "DDR5", capacity: "16GB (1x16GB)", sticks: 1, bus: "5600MHz", cas: "CL36" } },
  { sku: "RAM-GSK-32-D5", category: "RAM", name: "G.Skill Trident Z5 RGB 32GB (2x16GB) DDR5 6400MHz", brand: "G.Skill", price: 3_690_000, originalPrice: 4_190_000, costPct: 0.81, stock: 18, imageUrl: "/images/products/ram-gskill.jpg", description: "RAM cao cấp tốc độ 6400MHz CL32, thiết kế tản nhiệt phay xước sang trọng.", specs: { ramType: "DDR5", capacity: "32GB (2x16GB)", sticks: 2, bus: "6400MHz", cas: "CL32" } },
  { sku: "RAM-XPG-64-D5", category: "RAM", name: "ADATA XPG Lancer Blade 64GB (2x32GB) DDR5 6000MHz", brand: "ADATA", price: 5_490_000, originalPrice: 6_190_000, costPct: 0.82, stock: 10, imageUrl: "/images/products/ram-rgb.jpg", description: "Kit 64GB dành riêng cho máy trạm dựng 3D, After Effects và AI cục bộ.", specs: { ramType: "DDR5", capacity: "64GB (2x32GB)", sticks: 2, bus: "6000MHz", cas: "CL30" } },

  // === VGA (8) ===
  { sku: "VGA-RTX4060-8G", category: "VGA", name: "ASUS Dual GeForce RTX 4060 OC 8GB GDDR6", brand: "ASUS", price: 7_790_000, originalPrice: 8_490_000, costPct: 0.86, stock: 28, imageUrl: "/images/products/vga-rtx5060ti.jpg", description: "Card đồ họa quốc dân 1080p hỗ trợ DLSS 3 Frame Gen, chỉ 115W cực mát.", specs: { vram: "8GB GDDR6", tdp: 115, recommendedPsu: 550, lengthMm: 227 } },
  { sku: "VGA-RTX4070S-12G", category: "VGA", name: "Gigabyte GeForce RTX 4070 Super Windforce 12GB", brand: "Gigabyte", price: 16_990_000, originalPrice: 18_490_000, costPct: 0.87, stock: 17, imageUrl: "/images/products/vga-rtx.jpg", description: "Hiệu năng chiến mượt game 2K 144Hz Ray Tracing và render Blender CUDA.", specs: { vram: "12GB GDDR6X", tdp: 220, recommendedPsu: 650, lengthMm: 261 } },
  { sku: "VGA-RTX5060-8G", category: "VGA", name: "MSI GeForce RTX 5060 Ventus 2X 8GB GDDR7", brand: "MSI", price: 8_990_000, originalPrice: 9_690_000, costPct: 0.86, stock: 21, imageUrl: "/images/products/vga-rtx3070.jpg", description: "Kiến trúc Blackwell mới bộ nhớ GDDR7 băng thông cao, tối ưu DLSS 4.", specs: { vram: "8GB GDDR7", tdp: 145, recommendedPsu: 550, lengthMm: 242 } },
  { sku: "VGA-RTX5070-12G", category: "VGA", name: "ASUS TUF Gaming GeForce RTX 5070 OC 12GB", brand: "ASUS", price: 18_990_000, originalPrice: 20_990_000, costPct: 0.87, stock: 12, imageUrl: "/images/products/vga-rtx5070ti.jpg", description: "Card 2K/4K thế hệ RTX 50 Series tản nhiệt 3 quạt êm ái và bền bỉ.", specs: { vram: "12GB GDDR7", tdp: 250, recommendedPsu: 750, lengthMm: 305 } },
  { sku: "VGA-RTX5080-16G", category: "VGA", name: "ASUS ROG Strix GeForce RTX 5080 OC 16GB", brand: "ASUS", price: 32_990_000, originalPrice: 35_990_000, costPct: 0.88, stock: 4, imageUrl: "/images/products/vga-rtx-pro.jpg", description: "Quái vật 4K Ultra & AI Studio với 16GB GDDR7 tốc độ siêu cao.", specs: { vram: "16GB GDDR7", tdp: 360, recommendedPsu: 850, lengthMm: 338 } },
  { sku: "VGA-RX7600-8G", category: "VGA", name: "Gigabyte Radeon RX 7600 Gaming OC 8GB", brand: "AMD", price: 6_690_000, originalPrice: 7_290_000, costPct: 0.85, stock: 23, imageUrl: "/images/products/vga-rx6800xt.jpg", description: "Hiệu năng thuần trên giá cực tốt trong phân khúc dưới 7 triệu.", specs: { vram: "8GB GDDR6", tdp: 165, recommendedPsu: 550, lengthMm: 282 } },
  { sku: "VGA-RX7700XT-12G", category: "VGA", name: "ASUS Dual Radeon RX 7700 XT 12GB", brand: "AMD", price: 11_490_000, originalPrice: 12_590_000, costPct: 0.85, stock: 14, imageUrl: "/images/products/vga-amd.jpg", description: "12GB VRAM thoải mái chơi game AAA ở độ phân giải 1440p.", specs: { vram: "12GB GDDR6", tdp: 245, recommendedPsu: 700, lengthMm: 280 } },
  { sku: "VGA-RX7800XT-16G", category: "VGA", name: "MSI Gaming Z Radeon RX 7800 XT 16GB", brand: "AMD", price: 13_990_000, originalPrice: 15_290_000, costPct: 0.86, stock: 9, imageUrl: "/images/products/vga-rx7900xt.jpg", description: "VRAM 16GB dồi dào cho gaming 2K cao cấp và đồ họa thiết kế.", specs: { vram: "16GB GDDR6", tdp: 263, recommendedPsu: 700, lengthMm: 312 } },

  // === SSD (6) ===
  { sku: "SSD-KIN-NV2-500", category: "SSD", name: "Kingston NV2 500GB M.2 NVMe PCIe 4.0", brand: "Kingston", price: 990_000, originalPrice: 1_190_000, costPct: 0.78, stock: 55, imageUrl: "/images/products/ssd-kingston-nv2.jpg", description: "Ổ cứng khởi động Windows và ứng dụng văn phòng giá cực tốt.", specs: { interface: "M.2 NVMe PCIe 4.0", capacity: "500GB", readSpeed: "3500MB/s" } },
  { sku: "SSD-SAM-980P-1T", category: "SSD", name: "Samsung 980 PRO 1TB M.2 NVMe PCIe 4.0", brand: "Samsung", price: 2_390_000, originalPrice: 2_790_000, costPct: 0.81, stock: 34, imageUrl: "/images/products/ssd-nvme.jpg", description: "Huyền thoại SSD PCIe 4.0 tốc độ đọc 7000MB/s, độ bền TBW rất cao.", specs: { interface: "M.2 NVMe PCIe 4.0", capacity: "1TB", readSpeed: "7000MB/s" } },
  { sku: "SSD-KIN-KC3K-1T", category: "SSD", name: "Kingston KC3000 1TB M.2 NVMe PCIe 4.0", brand: "Kingston", price: 2_190_000, originalPrice: 2_490_000, costPct: 0.8, stock: 39, imageUrl: "/images/products/ssd.jpg", description: "Có DRAM cache rời, giữ tốc độ ghi ổn định khi copy file nặng.", specs: { interface: "M.2 NVMe PCIe 4.0", capacity: "1TB", readSpeed: "7000MB/s" } },
  { sku: "SSD-WD-850X-1T", category: "SSD", name: "WD Black SN850X 1TB M.2 NVMe PCIe 4.0", brand: "Western Digital", price: 2_490_000, originalPrice: 2_890_000, costPct: 0.81, stock: 25, imageUrl: "/images/products/ssd-wd.jpg", description: "Tối ưu độ trễ tải game DirectStorage cho dàn PC Gaming.", specs: { interface: "M.2 NVMe PCIe 4.0", capacity: "1TB", readSpeed: "7300MB/s" } },
  { sku: "SSD-SAM-990P-2T", category: "SSD", name: "Samsung 990 PRO 2TB M.2 NVMe PCIe 4.0", brand: "Samsung", price: 4_790_000, originalPrice: 5_390_000, costPct: 0.82, stock: 16, imageUrl: "/images/products/ssd-samsung.jpg", description: "Dung lượng 2TB siêu tốc 7450MB/s cho dựng phim 4K và thư viện game lớn.", specs: { interface: "M.2 NVMe PCIe 4.0", capacity: "2TB", readSpeed: "7450MB/s" } },
  { sku: "SSD-WD-850X-2T", category: "SSD", name: "WD Black SN850X 2TB M.2 NVMe PCIe 4.0", brand: "Western Digital", price: 4_490_000, originalPrice: 4_990_000, costPct: 0.81, stock: 12, imageUrl: "/images/products/ssd-pny-xlr8.jpg", description: "Lưu trữ dung lượng lớn, hiệu năng đầu bảng phân khúc Gen 4.", specs: { interface: "M.2 NVMe PCIe 4.0", capacity: "2TB", readSpeed: "7300MB/s" } },

  // === PSU (6) ===
  { sku: "PSU-MSI-550B", category: "PSU", name: "MSI MAG A550BN 550W 80 Plus Bronze", brand: "MSI", price: 1_190_000, originalPrice: 1_390_000, costPct: 0.76, stock: 36, imageUrl: "/images/products/psu-black-2.jpg", description: "Nguồn công suất thực 550W bền bỉ cho PC văn phòng và RTX 4060.", specs: { wattage: 550, efficiency: "80 Plus Bronze", standard: "ATX 2.4", modular: "Non-Modular" } },
  { sku: "PSU-CM-650B", category: "PSU", name: "Cooler Master MWE 650W V2 80 Plus Bronze", brand: "Cooler Master", price: 1_490_000, originalPrice: 1_690_000, costPct: 0.76, stock: 32, imageUrl: "/images/products/psu-bequiet.jpg", description: "Dòng nguồn mát mẻ, ổn định áp DC-to-DC cho cấu hình i5 + RTX 4060/RX 7600.", specs: { wattage: 650, efficiency: "80 Plus Bronze", standard: "ATX 2.52", modular: "Non-Modular" } },
  { sku: "PSU-COR-RM750E", category: "PSU", name: "Corsair RMe RM750e 750W 80 Plus Gold ATX 3.0", brand: "Corsair", price: 2_690_000, originalPrice: 3_090_000, costPct: 0.78, stock: 24, imageUrl: "/images/products/psu-corsair-hx.jpg", description: "Full Modular gọn dây, sẵn cáp PCIe 5.0 12VHPWR cho RTX 4070 Super / 5070.", specs: { wattage: 750, efficiency: "80 Plus Gold", standard: "ATX 3.0", modular: "Full Modular" } },
  { sku: "PSU-DP-750G", category: "PSU", name: "DeepCool PN750M 750W 80 Plus Gold ATX 3.1", brand: "DeepCool", price: 2_290_000, originalPrice: 2_590_000, costPct: 0.77, stock: 20, imageUrl: "/images/products/psu-full-modular.jpg", description: "Chuẩn ATX 3.1 mới nhất, bảo hành dài hạn, tụ Nhật chất lượng cao.", specs: { wattage: 750, efficiency: "80 Plus Gold", standard: "ATX 3.1", modular: "Full Modular" } },
  { sku: "PSU-COR-RM850E", category: "PSU", name: "Corsair RMe RM850e 850W 80 Plus Gold ATX 3.0", brand: "Corsair", price: 3_190_000, originalPrice: 3_690_000, costPct: 0.79, stock: 15, imageUrl: "/images/products/psu-corsair-cx.jpg", description: "Thoải mái gánh cấu hình i7/Ryzen 7 đi kèm RTX 5070/5080.", specs: { wattage: 850, efficiency: "80 Plus Gold", standard: "ATX 3.0", modular: "Full Modular" } },
  { sku: "PSU-MSI-A1000G", category: "PSU", name: "MSI MPG A1000G PCIE5 1000W 80 Plus Gold", brand: "MSI", price: 4_190_000, originalPrice: 4_690_000, costPct: 0.8, stock: 9, imageUrl: "/images/products/psu.jpg", description: "Nguồn 1000W chuẩn ATX 3.0 cho máy trạm Hi-End 4K và đa GPU.", specs: { wattage: 1000, efficiency: "80 Plus Gold", standard: "ATX 3.0", modular: "Full Modular" } },

  // === CASE (6) ===
  { sku: "CASE-XIG-CUBI", category: "CASE", name: "Xigmatek Cubi M Black (mATX Dual Glass)", brand: "Xigmatek", price: 990_000, originalPrice: 1_190_000, costPct: 0.75, stock: 28, imageUrl: "/images/products/case-fishtank.jpg", description: "Vỏ bể cá mATX nhỏ gọn, 2 mặt kính cường lực khoe trọn nội thất RGB.", specs: { supportedFormFactors: ["mATX", "ITX"], style: "Dual Chamber Glass", maxGpuMm: 350 } },
  { sku: "CASE-MON-AIR100", category: "CASE", name: "Montech Air 100 ARGB Black (mATX Mesh)", brand: "Montech", price: 1_290_000, originalPrice: 1_490_000, costPct: 0.76, stock: 33, imageUrl: "/images/products/case-mesh.jpg", description: "Mặt lưới thoáng khí tối đa, tặng kèm sẵn 4 quạt ARGB êm ái.", specs: { supportedFormFactors: ["mATX", "ITX"], style: "Airflow Mesh", maxGpuMm: 330 } },
  { sku: "CASE-NZXT-H6", category: "CASE", name: "NZXT H6 Flow RGB Black", brand: "NZXT", price: 2_690_000, originalPrice: 2_990_000, costPct: 0.78, stock: 17, imageUrl: "/images/products/case-pc.jpg", description: "Thiết kế vát góc độc đáo, tối ưu luồng gió chéo thẳng vào card đồ họa.", specs: { supportedFormFactors: ["ATX", "mATX", "ITX"], style: "Panoramic Airflow", maxGpuMm: 365 } },
  { sku: "CASE-MON-KING95", category: "CASE", name: "Montech King 95 Pro Dual Chamber", brand: "Montech", price: 3_290_000, originalPrice: 3_690_000, costPct: 0.78, stock: 12, imageUrl: "/images/products/case-msi-pano.jpg", description: "Kính cong liền mạch siêu đẹp, lắp sẵn 6 quạt RGB và hub điều khiển.", specs: { supportedFormFactors: ["ATX", "mATX", "ITX"], style: "Curved Glass", maxGpuMm: 420 } },
  { sku: "CASE-LIAN-O11D", category: "CASE", name: "Lian Li O11 Dynamic EVO RGB", brand: "Lian Li", price: 4_190_000, originalPrice: 4_590_000, costPct: 0.8, stock: 8, imageUrl: "/images/products/case-interior-2026.jpg", description: "Biểu tượng case bể cá cao cấp, hỗ trợ radiator 360mm cực thoáng.", specs: { supportedFormFactors: ["ATX", "mATX", "ITX"], style: "Dual Chamber Glass", maxGpuMm: 455 } },
  { sku: "CASE-NZXT-H9", category: "CASE", name: "NZXT H9 Flow Matte White", brand: "NZXT", price: 3_990_000, originalPrice: 4_390_000, costPct: 0.79, stock: 10, imageUrl: "/images/products/case.jpg", description: "Không gian rộng rãi lắp đặt Workstation 4K cùng tản AIO 360mm.", specs: { supportedFormFactors: ["ATX", "mATX", "ITX"], style: "Dual Chamber Glass", maxGpuMm: 435 } },

  // === COOLER (6) ===
  { sku: "COL-TR-PA120", category: "COOLER", name: "Thermalright Peerless Assassin 120 SE", brand: "Thermalright", price: 890_000, originalPrice: 1_090_000, costPct: 0.75, stock: 42, imageUrl: "/images/products/cooler-noctua-c14s.jpg", description: "Tản khí tháp đôi P/P số 1 thế giới, 6 ống đồng gánh mượt i5-14600K/7800X3D.", specs: { type: "Air Dual Tower", supportedSockets: ["LGA1700", "LGA1851", "AM5", "AM4"], tdpRating: 240 } },
  { sku: "COL-DP-AK400", category: "COOLER", name: "DeepCool AK400 Digital Black", brand: "DeepCool", price: 790_000, originalPrice: 950_000, costPct: 0.75, stock: 36, imageUrl: "/images/products/cooler-air.jpg", description: "Tản khí gọn đẹp có màn hình LED hiển thị nhiệt độ CPU thời gian thực.", specs: { type: "Air Single Tower", supportedSockets: ["LGA1700", "LGA1851", "AM5", "AM4"], tdpRating: 220 } },
  { sku: "COL-DP-AK620", category: "COOLER", name: "DeepCool AK620 Zero Dark", brand: "DeepCool", price: 1_490_000, originalPrice: 1_690_000, costPct: 0.77, stock: 22, imageUrl: "/images/products/cooler-noctua-top.jpg", description: "Thiết kế đen tuyền tối giản, khả năng giải nhiệt tới 260W TDP.", specs: { type: "Air Dual Tower", supportedSockets: ["LGA1700", "LGA1851", "AM5", "AM4"], tdpRating: 260 } },
  { sku: "COL-NZXT-K240", category: "COOLER", name: "NZXT Kraken 240 RGB Black", brand: "NZXT", price: 3_490_000, originalPrice: 3_890_000, costPct: 0.79, stock: 14, imageUrl: "/images/products/cooler-aio.jpg", description: "Tản nước AIO 240mm kèm màn LCD sắc nét trên block bơm.", specs: { type: "AIO 240mm", supportedSockets: ["LGA1700", "LGA1851", "AM5", "AM4"], tdpRating: 250 } },
  { sku: "COL-DP-LS720", category: "COOLER", name: "DeepCool LS720 SE 360mm ARGB", brand: "DeepCool", price: 2_690_000, originalPrice: 3_090_000, costPct: 0.78, stock: 18, imageUrl: "/images/products/cooler-corsair-h100i.jpg", description: "Tản nước AIO 360mm hiệu năng/giá xuất sắc cho i7-14700K & Ultra 7 265K.", specs: { type: "AIO 360mm", supportedSockets: ["LGA1700", "LGA1851", "AM5", "AM4"], tdpRating: 300 } },
  { sku: "COL-ASUS-RYU360", category: "COOLER", name: "ASUS ROG Ryujin III 360 ARGB", brand: "ASUS", price: 6_890_000, originalPrice: 7_590_000, costPct: 0.81, stock: 5, imageUrl: "/images/products/cooler.jpg", description: "Tản nước đầu bảng bơm Asetek Gen 8, màn hình LCD 3.5 inch tùy biến.", specs: { type: "AIO 360mm", supportedSockets: ["LGA1700", "LGA1851", "AM5"], tdpRating: 350 } },

  // === MONITOR (7) ===
  { sku: "MON-ASUS-VG249", category: "MONITOR", name: "ASUS TUF Gaming VG249Q3A 24\" IPS 180Hz", brand: "ASUS", price: 3_290_000, originalPrice: 3_790_000, costPct: 0.82, stock: 25, imageUrl: "/images/products/mon-asus-rog.jpg", description: "Màn hình Full HD IPS 180Hz 1ms chuẩn màu sRGB 99% cho Esports.", specs: { size: "24 inch", refreshRate: "180Hz", panel: "Fast IPS", connection: "DP / HDMI" } },
  { sku: "MON-LG-24GN65R", category: "MONITOR", name: "LG UltraGear 24GN65R-B 24\" IPS 144Hz", brand: "LG", price: 3_190_000, originalPrice: 3_590_000, costPct: 0.82, stock: 29, imageUrl: "/images/products/mon-lg-ultrafine.jpg", description: "Chân đế công thái học nâng hạ xoay dọc linh hoạt, hỗ trợ HDR10.", specs: { size: "24 inch", refreshRate: "144Hz", panel: "IPS", connection: "DP / HDMI" } },
  { sku: "MON-VS-VX2428", category: "MONITOR", name: "ViewSonic VX2428J 24\" Fast IPS 180Hz", brand: "ViewSonic", price: 2_990_000, originalPrice: 3_490_000, costPct: 0.81, stock: 31, imageUrl: "/images/products/mon-benq.jpg", description: "Màn hình gaming giá mềm, màu sắc tươi sáng, phù hợp học tập & giải trí.", specs: { size: "24 inch", refreshRate: "180Hz", panel: "Fast IPS", connection: "DP / HDMI" } },
  { sku: "MON-LG-27GP850", category: "MONITOR", name: "LG UltraGear 27GP850-B 27\" 2K Nano IPS 180Hz", brand: "LG", price: 7_990_000, originalPrice: 8_990_000, costPct: 0.84, stock: 14, imageUrl: "/images/products/mon-office-1.jpg", description: "Màn 2K Nano IPS 98% DCI-P3, chuẩn mực cho cả Gaming và chỉnh ảnh.", specs: { size: "27 inch", refreshRate: "180Hz", panel: "Nano IPS 2K", connection: "DP / HDMI / USB" } },
  { sku: "MON-MSI-G274QPF", category: "MONITOR", name: "MSI G274QPF-QD 27\" 2K Rapid IPS 170Hz", brand: "MSI", price: 6_490_000, originalPrice: 7_290_000, costPct: 0.83, stock: 18, imageUrl: "/images/products/monitor-ultragear.jpg", description: "Tấm nền Quantum Dot dải màu rộng, tích hợp USB-C Power Delivery.", specs: { size: "27 inch", refreshRate: "170Hz", panel: "Rapid IPS 2K", connection: "DP / HDMI / USB-C" } },
  { sku: "MON-ASUS-XG27AQ", category: "MONITOR", name: "ASUS ROG Strix XG27ACS 27\" 2K 180Hz", brand: "ASUS", price: 7_290_000, originalPrice: 7_990_000, costPct: 0.83, stock: 12, imageUrl: "/images/products/monitor.jpg", description: "Thiết kế tối giản mới, có khe đặt điện thoại trên chân đế tiện lợi.", specs: { size: "27 inch", refreshRate: "180Hz", panel: "Fast IPS 2K", connection: "DP / HDMI / USB-C" } },
  { sku: "MON-LG-27GR83Q", category: "MONITOR", name: "LG UltraGear 27GR83Q-B 27\" 2K IPS 240Hz", brand: "LG", price: 11_490_000, originalPrice: 12_990_000, costPct: 0.85, stock: 7, imageUrl: "/images/products/mon-msi-optix.jpg", description: "Tần số quét siêu mượt 240Hz ở độ phân giải 1440p cho game thủ FPS.", specs: { size: "27 inch", refreshRate: "240Hz", panel: "IPS 2K", connection: "DP 1.4 / HDMI 2.1" } },

  // === KEYBOARD (7) ===
  { sku: "KB-KEY-K2P", category: "KEYBOARD", name: "Keychron K2 Pro QMK/VIA Wireless (Red Switch)", brand: "Keychron", price: 2_390_000, originalPrice: 2_690_000, costPct: 0.77, stock: 26, imageUrl: "/images/products/kb-tgs-1.jpg", description: "Bàn phím cơ 75% hỗ trợ QMK/VIA, keycap PBT và kết nối Bluetooth 5.1.", specs: { size: "75%", switchType: "Keychron Red (Linear)", connection: "Bluetooth / Type-C" } },
  { sku: "KB-KEY-V1M", category: "KEYBOARD", name: "Keychron V1 Max Wireless Knob (Banana Switch)", brand: "Keychron", price: 2_190_000, originalPrice: 2_490_000, costPct: 0.77, stock: 22, imageUrl: "/images/products/kb-tgs-5.jpg", description: "Cấu trúc gasket mount êm ái, có núm xoay âm lượng và dongle 2.4GHz.", specs: { size: "75%", switchType: "Gateron Jupiter Banana", connection: "2.4GHz / BT / Wired" } },
  { sku: "KB-AKKO-5075B", category: "KEYBOARD", name: "Akko 5075B Plus Dracula Castle RGB", brand: "Akko", price: 1_890_000, originalPrice: 2_190_000, costPct: 0.76, stock: 30, imageUrl: "/images/products/kb-tgs-2.jpg", description: "Phím cơ hot-swap 3 mode màu sắc ấn tượng, âm gõ trầm ấm.", specs: { size: "75%", switchType: "Akko Cream Yellow", connection: "2.4GHz / BT / Type-C" } },
  { sku: "KB-AKKO-3087", category: "KEYBOARD", name: "Akko 3087DS Ocean Star TKL", brand: "Akko", price: 1_290_000, originalPrice: 1_490_000, costPct: 0.76, stock: 28, imageUrl: "/images/products/kb-tgs-3.jpg", description: "Layout TKL gọn gàng, keycap Double-shot PBT bền bỉ không mờ chữ.", specs: { size: "TKL (87 phím)", switchType: "Akko Pink", connection: "USB Type-C" } },
  { sku: "KB-LOG-GPX60", category: "KEYBOARD", name: "Logitech G Pro X TKL Rapid Lightspeed", brand: "Logitech", price: 3_790_000, originalPrice: 4_290_000, costPct: 0.8, stock: 14, imageUrl: "/images/products/keyboard.jpg", description: "Bàn phím cơ không dây Lightspeed độ trễ siêu thấp cho thi đấu.", specs: { size: "TKL", switchType: "GX Linear / Tactile", connection: "Lightspeed / BT / Wired" } },
  { sku: "KB-RAZ-BWV4", category: "KEYBOARD", name: "Razer BlackWidow V4 75% Hot-Swap", brand: "Razer", price: 4_290_000, originalPrice: 4_790_000, costPct: 0.81, stock: 11, imageUrl: "/images/products/kb-corsair-k60.jpg", description: "Đèn nền Chroma RGB rực rỡ, kèm kê tay từ tính cực êm.", specs: { size: "75%", switchType: "Razer Orange Tactile", connection: "USB Type-C" } },
  { sku: "KB-RAZ-HUNT", category: "KEYBOARD", name: "Razer Huntsman Mini Optical 60%", brand: "Razer", price: 2_290_000, originalPrice: 2_690_000, costPct: 0.79, stock: 16, imageUrl: "/images/products/keyboard-custom.jpg", description: "Switch quang học phản hồi tức thì, kích thước 60% tối ưu không gian vẩy chuột.", specs: { size: "60%", switchType: "Razer Optical Red", connection: "USB Type-C" } },

  // === MOUSE (6) ===
  { sku: "MOU-LOG-GPX2", category: "MOUSE", name: "Logitech G Pro X Superlight 2 Wireless", brand: "Logitech", price: 3_490_000, originalPrice: 3_890_000, costPct: 0.8, stock: 24, imageUrl: "/images/products/mouse-wireless.jpg", description: "Chuột Esports siêu nhẹ 60g, cảm biến HERO 2 44000 DPI, polling 4K.", specs: { dpi: "44000 DPI", connection: "Lightspeed 2.4GHz", size: "60g · Đối xứng" } },
  { sku: "MOU-LOG-G304", category: "MOUSE", name: "Logitech G304 Lightspeed Wireless", brand: "Logitech", price: 790_000, originalPrice: 990_000, costPct: 0.75, stock: 48, imageUrl: "/images/products/mouse-g502.jpg", description: "Chuột không dây quốc dân giá dễ tiếp cận, pin dùng tới 250 giờ.", specs: { dpi: "12000 DPI", connection: "Lightspeed 2.4GHz", size: "99g · Nhỏ gọn" } },
  { sku: "MOU-RAZ-DAV3P", category: "MOUSE", name: "Razer DeathAdder V3 Pro Wireless", brand: "Razer", price: 3_190_000, originalPrice: 3_590_000, costPct: 0.8, stock: 19, imageUrl: "/images/products/mouse.jpg", description: "Form công thái học đỉnh cao cho tay vừa và lớn, nặng chỉ 63g.", specs: { dpi: "30000 DPI", connection: "HyperSpeed 2.4GHz", size: "63g · Công thái học" } },
  { sku: "MOU-RAZ-VIP3P", category: "MOUSE", name: "Razer Viper V3 Pro White Wireless", brand: "Razer", price: 3_690_000, originalPrice: 4_190_000, costPct: 0.81, stock: 12, imageUrl: "/images/products/mouse-razer-mamba.jpg", description: "Chuột 54g cực nhẹ kèm sẵn HyperPolling 8000Hz dongle.", specs: { dpi: "35000 DPI", connection: "HyperSpeed 8K", size: "54g · Đối xứng" } },
  { sku: "MOU-PUL-X2V2", category: "MOUSE", name: "Pulsar X2V2 Wireless Medium", brand: "Pulsar", price: 2_390_000, originalPrice: 2_690_000, costPct: 0.78, stock: 15, imageUrl: "/images/products/mouse-razer-imp.jpg", description: "Chuột siêu nhẹ 53g form claw-grip chuyên cho Valorant/CS2.", specs: { dpi: "26000 DPI", connection: "2.4GHz / Type-C", size: "53g · Claw Grip" } },
  { sku: "MOU-RAZ-OROV2", category: "MOUSE", name: "Razer Orochi V2 Mobile Wireless", brand: "Razer", price: 1_190_000, originalPrice: 1_390_000, costPct: 0.76, stock: 26, imageUrl: "/images/products/mouse-razer-abyssus.jpg", description: "Chuột 2 mode Bluetooth + 2.4GHz siêu gọn cho cả laptop và PC.", specs: { dpi: "18000 DPI", connection: "2.4GHz / Bluetooth", size: "60g · Nhỏ gọn" } },
];

const PROVINCES = [
  { name: "TP. Hồ Chí Minh", lat: 10.7769, lng: 106.7009, weight: 32 },
  { name: "Hà Nội", lat: 21.0285, lng: 105.8542, weight: 22 },
  { name: "Đà Nẵng", lat: 16.0544, lng: 108.2022, weight: 10 },
  { name: "Bình Dương", lat: 10.9805, lng: 106.6519, weight: 8 },
  { name: "Đồng Nai", lat: 10.9574, lng: 106.8427, weight: 6 },
  { name: "Cần Thơ", lat: 10.0452, lng: 105.7469, weight: 5 },
  { name: "Hải Phòng", lat: 20.8449, lng: 106.6881, weight: 4 },
  { name: "Khánh Hòa", lat: 12.2388, lng: 109.1967, weight: 4 },
  { name: "Nghệ An", lat: 18.6796, lng: 105.6813, weight: 3 },
  { name: "Thừa Thiên Huế", lat: 16.4637, lng: 107.5909, weight: 2 },
  { name: "Bắc Ninh", lat: 21.1861, lng: 106.0763, weight: 2 },
  { name: "Bà Rịa - Vũng Tàu", lat: 10.4114, lng: 107.1362, weight: 2 },
] as const;

function pickWeightedProvince() {
  const total = PROVINCES.reduce((s, p) => s + p.weight, 0);
  let r = rand() * total;
  for (const p of PROVINCES) {
    r -= p.weight;
    if (r <= 0) return p;
  }
  return PROVINCES[0];
}

const UTM_POOL = [
  { source: "facebook", medium: "paid_social", campaign: "gaming_fest_2026", weight: 28 },
  { source: "tiktok", medium: "short_video", campaign: "build_pc_viral", weight: 24 },
  { source: "google", medium: "organic_seo", campaign: "seo_linh_kien", weight: 22 },
  { source: "youtube", medium: "influencer", campaign: "tech_review_q4", weight: 14 },
  { source: "direct", medium: "none", campaign: "brand_direct", weight: 12 },
] as const;

function pickWeightedUtm() {
  const total = UTM_POOL.reduce((s, u) => s + u.weight, 0);
  let r = rand() * total;
  for (const u of UTM_POOL) {
    r -= u.weight;
    if (r <= 0) return u;
  }
  return UTM_POOL[0];
}

// Các combo cấu hình mua kèm thực tế giúp biểu đồ Network/Sankey thể hiện liên kết mạnh
const CO_PURCHASE_TEMPLATES = [
  ["CPU-I5-14400F", "MB-ASUS-B760M-D4", "RAM-COR-16-D4", "VGA-RTX4060-8G", "SSD-KIN-KC3K-1T", "PSU-MSI-550B", "CASE-MON-AIR100", "COL-DP-AK400"],
  ["CPU-I5-14400F", "MB-MSI-B760M-P-D4", "RAM-KIN-32-D4", "VGA-RX7600-8G", "SSD-KIN-NV2-500", "PSU-CM-650B", "CASE-XIG-CUBI"],
  ["CPU-R5-7500F", "MB-MSI-B650M-P", "RAM-COR-32-D5", "VGA-RTX4060-8G", "SSD-SAM-980P-1T", "PSU-CM-650B", "CASE-MON-AIR100", "COL-TR-PA120"],
  ["CPU-I5-14600K", "MB-GIGA-B760M-D5", "RAM-COR-32-D5", "VGA-RTX4070S-12G", "SSD-SAM-980P-1T", "PSU-COR-RM750E", "CASE-NZXT-H6", "COL-TR-PA120"],
  ["CPU-R7-7800X3D", "MB-MSI-B650M-P", "RAM-GSK-32-D5", "VGA-RTX5070-12G", "SSD-WD-850X-1T", "PSU-COR-RM850E", "CASE-MON-KING95", "COL-DP-LS720"],
  ["CPU-I7-14700K", "MB-ASUS-Z790-ATX", "RAM-XPG-64-D5", "VGA-RTX5070-12G", "SSD-SAM-990P-2T", "PSU-COR-RM850E", "CASE-NZXT-H9", "COL-DP-LS720"],
  ["CPU-U7-265K", "MB-MSI-Z890-TOM", "RAM-XPG-64-D5", "VGA-RTX5080-16G", "SSD-SAM-990P-2T", "PSU-MSI-A1000G", "CASE-LIAN-O11D", "COL-ASUS-RYU360"],
  ["CPU-I5-14600K", "MB-GIGA-B760M-D5", "RAM-COR-32-D5", "VGA-RX7800XT-16G", "SSD-WD-850X-1T", "PSU-DP-750G", "CASE-NZXT-H6", "COL-DP-AK620"],
] as const;

const REVIEW_COMMENTS = [
  "Hàng chính hãng nguyên seal, đóng gói chống sốc cực kỹ. Lắp vào chạy XMP/EXPO ngay!",
  "Giao hàng nhanh hơn dự kiến, hiệu năng chơi game 2K rất ổn định và mát mẻ.",
  "Shop tư vấn kiểm tra tương thích chuẩn, không lo cấn tản hay thiếu nguồn.",
  "Build nguyên bộ chạy đồ họa Premiere mượt hẳn, giá hợp lý hơn ngoài cửa hàng.",
  "Đóng gói đẹp, có kèm hóa đơn PDF ký số QR quét kiểm chứng rất chuyên nghiệp.",
  "Sản phẩm dùng 2 tháng rất êm, nhiệt độ full load tốt, đáng tiền trong tầm giá.",
];

async function main() {
  console.log("🚀 Bắt đầu seed dữ liệu TechForge PC (17 nhóm / 19 bảng MySQL)...");

  // 1. Users (3 tài khoản demo chuẩn + 12 khách hàng mẫu)
  const demoPasswordHash = await bcrypt.hash("123456", 10);
  const adminUser = await prisma.user.upsert({
    where: { email: "admin@pcstore.vn" },
    update: { role: Role.ADMIN, fullName: "Lê Anh Duy (Admin)" },
    create: {
      email: "admin@pcstore.vn",
      passwordHash: demoPasswordHash,
      fullName: "Lê Anh Duy (Admin)",
      phone: "0909123456",
      role: Role.ADMIN,
    },
  });

  const staffUser = await prisma.user.upsert({
    where: { email: "staff@pcstore.vn" },
    update: { role: Role.STAFF, fullName: "Nguyễn Minh Tuấn (Staff)" },
    create: {
      email: "staff@pcstore.vn",
      passwordHash: demoPasswordHash,
      fullName: "Nguyễn Minh Tuấn (Staff)",
      phone: "0908111222",
      role: Role.STAFF,
    },
  });

  const customerUser = await prisma.user.upsert({
    where: { email: "customer@pcstore.vn" },
    update: { role: Role.CUSTOMER, fullName: "Trần Quốc Bảo" },
    create: {
      email: "customer@pcstore.vn",
      passwordHash: demoPasswordHash,
      fullName: "Trần Quốc Bảo",
      phone: "0912345678",
      role: Role.CUSTOMER,
    },
  });

  const customerNames = [
    "Phạm Gia Huy",
    "Võ Thị Lan Anh",
    "Huỳnh Đức Trọng",
    "Đặng Khánh Vy",
    "Bùi Minh Khôi",
    "Ngô Hoàng Nam",
    "Trương Mỹ Duyên",
    "Phan Thanh Tùng",
    "Đỗ Quang Vinh",
    "Lý Ngọc Mai",
    "Nguyễn Thành Đạt",
    "Tô Hải Yến",
  ];

  const extraCustomers = [];
  for (let i = 0; i < customerNames.length; i++) {
    const email = `khach${i + 1}@pcstore.vn`;
    const u = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        passwordHash: demoPasswordHash,
        fullName: customerNames[i],
        phone: `09${String(10000000 + i * 73121).slice(0, 8)}`,
        role: Role.CUSTOMER,
        // Cố tình khóa 1 tài khoản mẫu do đăng nhập sai để test Audit/Security
        ...(i === 11
          ? {
              failedLoginAttempts: 5,
              lockedUntil: new Date(Date.now() + 10 * 60 * 1000),
            }
          : {}),
      },
    });
    extraCustomers.push(u);
  }
  const allCustomers = [customerUser, ...extraCustomers];

  // 2. Categories (11 danh mục)
  const categoryMap = new Map<CategoryCode, string>();
  for (const cat of CATEGORIES_DATA) {
    const saved = await prisma.category.upsert({
      where: { code: cat.code },
      update: {
        name: cat.name,
        slug: cat.slug,
        groupType: cat.groupType,
        displayOrder: cat.displayOrder,
      },
      create: cat,
    });
    categoryMap.set(cat.code, saved.id);
  }

  // 3. Products (75 sản phẩm thực tế)
  const productBySku = new Map<
    string,
    { id: string; sku: string; name: string; price: number; costPrice: number; category: CategoryCode; specs: ProductSpecsJson }
  >();
  for (const prod of PRODUCTS_DATA) {
    const costPrice = roundPrice(prod.price * prod.costPct);
    const saved = await prisma.product.upsert({
      where: { sku: prod.sku },
      update: {
        name: prod.name,
        brand: prod.brand,
        price: prod.price,
        originalPrice: prod.originalPrice,
        costPrice,
        stock: prod.stock,
        imageUrl: prod.imageUrl,
        description: prod.description,
        specs: prod.specs as object,
        categoryId: categoryMap.get(prod.category)!,
      },
      create: {
        sku: prod.sku,
        name: prod.name,
        slug: slugify(`${prod.name}-${prod.sku}`),
        brand: prod.brand,
        costPrice,
        price: prod.price,
        originalPrice: prod.originalPrice,
        stock: prod.stock,
        imageUrl: prod.imageUrl,
        description: prod.description,
        specs: prod.specs as object,
        categoryId: categoryMap.get(prod.category)!,
        isActive: true,
      },
    });
    productBySku.set(prod.sku, {
      id: saved.id,
      sku: prod.sku,
      name: prod.name,
      price: prod.price,
      costPrice,
      category: prod.category,
      specs: prod.specs,
    });
  }
  const allSeededProducts = Array.from(productBySku.values());

  // 4. Campaigns (3 chiến dịch UTM)
  const now = new Date();
  const campaignsDef = [
    {
      slug: "back-to-school-gaming-2026",
      name: "Đại tiệc Build PC Back To School 2026",
      bannerUrl: "/images/banners/banner-hero.jpg",
      description: "Giảm tới 20% khi Build trọn bộ 8 linh kiện PC + tặng chuột Gaming không dây cho đơn trên 25 triệu.",
      utmCampaign: "gaming_fest_2026",
      discountBadge: "GIẢM ĐẾN 20%",
      startAt: new Date(now.getTime() - 30 * 86400_000),
      endAt: new Date(now.getTime() + 45 * 86400_000),
    },
    {
      slug: "rtx-50-series-launch",
      name: "Ra mắt RTX 50 Series — Chiến 4K Đỉnh Cao",
      bannerUrl: "/images/banners/banner-campaign-gaming.jpg",
      description: "Ưu đãi độc quyền khi nâng cấp card đồ họa RTX 5060 / 5070 / 5080 kèm nguồn ATX 3.0.",
      utmCampaign: "build_pc_viral",
      discountBadge: "VOUCHER 1.5TR",
      startAt: new Date(now.getTime() - 20 * 86400_000),
      endAt: new Date(now.getTime() + 60 * 86400_000),
    },
    {
      slug: "workstation-creator-pro",
      name: "Trạm Đồ Họa & AI Workstation Chuyên Nghiệp",
      bannerUrl: "/images/banners/banner-build-pc.jpg",
      description: "Tối ưu cho Render 3D, Premiere Pro, Blender và Local LLM với RAM 64GB DDR5.",
      utmCampaign: "tech_review_q4",
      discountBadge: "TRẢ GÓP 0%",
      startAt: new Date(now.getTime() - 15 * 86400_000),
      endAt: new Date(now.getTime() + 50 * 86400_000),
    },
  ];
  for (const camp of campaignsDef) {
    await prisma.campaign.upsert({
      where: { slug: camp.slug },
      update: { ...camp, isActive: true },
      create: { ...camp, isActive: true },
    });
  }

  // 5. Vouchers (5 mã giảm giá)
  const voucherRecords = [];
  const vouchersDef = [
    {
      code: "TECHFORGE500",
      discountType: DiscountType.FIXED,
      discountValue: 500_000,
      minOrderAmount: 10_000_000,
      maxDiscount: null,
      categoryId: null,
      usageLimit: 500,
      usedCount: 68,
    },
    {
      code: "BUILDPC5",
      discountType: DiscountType.PERCENT,
      discountValue: 5,
      minOrderAmount: 15_000_000,
      maxDiscount: 1_500_000,
      categoryId: null,
      usageLimit: 300,
      usedCount: 41,
    },
    {
      code: "VGA1000K",
      discountType: DiscountType.FIXED,
      discountValue: 1_000_000,
      minOrderAmount: 11_000_000,
      maxDiscount: null,
      categoryId: categoryMap.get("VGA")!,
      usageLimit: 120,
      usedCount: 23,
    },
    {
      code: "COMEBACK300",
      discountType: DiscountType.FIXED,
      discountValue: 300_000,
      minOrderAmount: 5_000_000,
      maxDiscount: null,
      categoryId: null,
      usageLimit: 1000,
      usedCount: 19,
    },
    {
      code: "NEWBIE200",
      discountType: DiscountType.FIXED,
      discountValue: 200_000,
      minOrderAmount: 3_000_000,
      maxDiscount: null,
      categoryId: null,
      usageLimit: 500,
      usedCount: 54,
    },
  ];
  for (const v of vouchersDef) {
    const saved = await prisma.voucher.upsert({
      where: { code: v.code },
      update: { isActive: true },
      create: {
        ...v,
        startAt: new Date(now.getTime() - 90 * 86400_000),
        endAt: new Date(now.getTime() + 90 * 86400_000),
        isActive: true,
      },
    });
    voucherRecords.push(saved);
  }

  // 6. Kiểm tra idempotent: nếu đã seed orders (>= 300) thì không nhân đôi time-series nữa
  const existingOrdersCount = await prisma.order.count();
  if (existingOrdersCount >= 300) {
    console.log(
      `ℹ️ Đã tồn tại ${existingOrdersCount} đơn hàng trong DB — giữ nguyên dữ liệu chuỗi thời gian (idempotent).`,
    );
    return;
  }

  // Dọn dữ liệu transactional cũ nếu seed giữa chừng trước đó
  await prisma.review.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.digitalDocument.deleteMany();
  await prisma.pcBuildItem.deleteMany();
  await prisma.pcBuild.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.flashSaleItem.deleteMany();
  await prisma.flashSale.deleteMany();
  await prisma.emailLog.deleteMany();
  await prisma.eventLog.deleteMany();
  await prisma.auditLog.deleteMany();

  // 7. Flash Sale (1 chương trình active với 8 sản phẩm)
  const flashSale = await prisma.flashSale.create({
    data: {
      name: "Flash Sale Giờ Vàng Cuối Năm — TechForge PC",
      startAt: new Date(now.getTime() - 2 * 3600_000),
      endAt: new Date(now.getTime() + 46 * 3600_000),
      isActive: true,
    },
  });
  const flashSkus = [
    "CPU-R5-7500F",
    "VGA-RTX4060-8G",
    "RAM-COR-32-D5",
    "SSD-SAM-980P-1T",
    "PSU-COR-RM750E",
    "COL-TR-PA120",
    "MON-ASUS-VG249",
    "MOU-LOG-G304",
  ];
  for (const sku of flashSkus) {
    const p = productBySku.get(sku)!;
    await prisma.flashSaleItem.create({
      data: {
        flashSaleId: flashSale.id,
        productId: p.id,
        salePrice: roundPrice(p.price * 0.9),
        stockLimit: randInt(15, 30),
        soldCount: randInt(4, 14),
      },
    });
  }

  // 8. PC Builds (24 cấu hình mẫu + digital_documents BUILD_QUOTE)
  const savedBuilds: Array<{ id: string; shareCode: string; skus: string[]; segment: BuildSegment }> = [];
  for (let i = 0; i < 24; i++) {
    const template = CO_PURCHASE_TEMPLATES[i % CO_PURCHASE_TEMPLATES.length];
    const owner = i < 4 ? customerUser : pick(allCustomers);
    const utm = pickWeightedUtm();
    const itemsEval = template.map((sku) => {
      const p = productBySku.get(sku)!;
      return {
        slotCode: p.category,
        name: p.name,
        price: p.price,
        quantity: 1,
        specs: p.specs,
      };
    });
    const evalRes = evaluatePcBuild(itemsEval);
    const shareCode = `TFB-SEED${String(i + 1).padStart(2, "0")}`;
    const createdBuild = await prisma.pcBuild.create({
      data: {
        userId: owner.id,
        shareCode,
        name: `Cấu hình ${evalRes.segment} #${i + 1} (${productBySku.get(template[0])?.name.split("(")[0].trim()})`,
        segment: evalRes.segment,
        totalPrice: evalRes.totalPrice,
        totalTdp: evalRes.estimatedTdp,
        isCompatible: evalRes.isCompatible,
        utmSource: utm.source,
        utmCampaign: utm.campaign,
        createdAt: new Date(now.getTime() - randInt(3, 150) * 86400_000),
        items: {
          create: template.map((sku) => {
            const p = productBySku.get(sku)!;
            return {
              productId: p.id,
              slotCode: p.category,
              quantity: 1,
            };
          }),
        },
      },
    });
    savedBuilds.push({
      id: createdBuild.id,
      shareCode,
      skus: [...template],
      segment: evalRes.segment,
    });

    if (i < 8) {
      const docCode = `QT-2026-S${String(i + 1).padStart(4, "0")}`;
      const payload = {
        docCode,
        docType: "BUILD_QUOTE",
        shareCode,
        totalAmount: evalRes.totalPrice,
        items: template.map((sku) => ({
          sku,
          name: productBySku.get(sku)!.name,
          quantity: 1,
          unitPrice: productBySku.get(sku)!.price,
        })),
      };
      const signed = signDigitalDocument(payload);
      await prisma.digitalDocument.create({
        data: {
          docCode,
          docType: DigitalDocType.BUILD_QUOTE,
          userId: owner.id,
          referenceId: createdBuild.id,
          payloadJson: payload,
          payloadHash: signed.payloadHash,
          digitalSignature: signed.digitalSignature,
        },
      });
    }
  }

  // 9. Giỏ hàng bỏ quên (phục vụ demo Cron Abandoned Cart)
  for (let i = 0; i < 3; i++) {
    const cust = allCustomers[i];
    const cart = await prisma.cart.create({
      data: {
        userId: cust.id,
        abandonedEmailSentAt: null,
        items: {
          create: [
            { productId: productBySku.get("VGA-RTX4070S-12G")!.id, quantity: 1 },
            { productId: productBySku.get("RAM-COR-32-D5")!.id, quantity: 1 },
          ],
        },
      },
    });
    // Đặt updatedAt lùi 2 giờ để quét Abandoned Cart bắt được ngay
    await prisma.$executeRaw`UPDATE carts SET updated_at = ${new Date(now.getTime() - 2 * 3600_000)} WHERE id = ${cart.id}`;
  }

  // 10. Orders (380 đơn hàng trong 165 ngày ~ 5.5 tháng)
  const TOTAL_ORDERS = 380;
  const completedReviewCandidates: Array<{
    userId: string;
    productId: string;
    orderId: string;
    createdAt: Date;
  }> = [];

  const peripheralSkus = PRODUCTS_DATA.filter((p) =>
    ["MONITOR", "KEYBOARD", "MOUSE"].includes(p.category),
  ).map((p) => p.sku);

  for (let i = 0; i < TOTAL_ORDERS; i++) {
    // Phân bổ tăng dần nhẹ trong 165 ngày gần nhất
    const progress = Math.pow(rand(), 0.78);
    const daysAgo = Math.floor((1 - progress) * 165);
    const orderDate = new Date(
      now.getTime() - daysAgo * 86400_000 - randInt(0, 23) * 3600_000 - randInt(0, 59) * 60_000,
    );

    const customer = i < 22 ? customerUser : pick(allCustomers);
    const province = pickWeightedProvince();
    const lat = province.lat + (rand() - 0.5) * 0.08;
    const lng = province.lng + (rand() - 0.5) * 0.08;
    const distanceKm = calculateHaversineKm(lat, lng);
    const utm = pickWeightedUtm();

    // Cài cụm hủy đơn bất thường gần đây (từ tiktok trong 10 ngày qua) để BI Security phát hiện
    const isCancelSpike = i >= 355 && i < 368;
    const statusRoll = rand();
    let status: OrderStatus;
    if (isCancelSpike) {
      status = OrderStatus.CANCELLED;
    } else if (daysAgo < 3 && statusRoll < 0.45) {
      status = OrderStatus.PENDING;
    } else if (daysAgo < 7 && statusRoll < 0.6) {
      status = statusRoll < 0.3 ? OrderStatus.CONFIRMED : OrderStatus.SHIPPING;
    } else if (statusRoll < 0.74) {
      status = OrderStatus.COMPLETED;
    } else if (statusRoll < 0.85) {
      status = OrderStatus.SHIPPING;
    } else if (statusRoll < 0.92) {
      status = OrderStatus.CONFIRMED;
    } else {
      status = OrderStatus.CANCELLED;
    }

    // 55% đơn mua theo combo Build PC (tạo mạng lưới co-occurrence rõ rệt), 45% mua lẻ 1–3 món
    const chosenSkus: string[] = [];
    let linkedBuildId: string | null = null;
    if (rand() < 0.55) {
      const tpl = pick(CO_PURCHASE_TEMPLATES);
      chosenSkus.push(...tpl);
      if (rand() < 0.45) {
        chosenSkus.push(pick(peripheralSkus));
      }
      if (rand() < 0.25) {
        linkedBuildId = pick(savedBuilds).id;
      }
    } else {
      const itemCount = randInt(1, 3);
      while (chosenSkus.length < itemCount) {
        const candidate = pick(allSeededProducts).sku;
        if (!chosenSkus.includes(candidate)) chosenSkus.push(candidate);
      }
    }

    const orderItemsData = chosenSkus.map((sku) => {
      const p = productBySku.get(sku)!;
      const quantity = chosenSkus.length <= 2 && rand() < 0.2 ? 2 : 1;
      return {
        productId: p.id,
        quantity,
        unitPrice: p.price,
        costPriceSnapshot: p.costPrice,
      };
    });

    const subtotal = orderItemsData.reduce((s, x) => s + x.unitPrice * x.quantity, 0);
    const applyVoucher = rand() < 0.3 ? pick(voucherRecords) : null;
    let discountAmount = 0;
    if (applyVoucher && subtotal >= Number(applyVoucher.minOrderAmount)) {
      if (applyVoucher.discountType === DiscountType.FIXED) {
        discountAmount = Number(applyVoucher.discountValue);
      } else {
        discountAmount = Math.min(
          Math.round((subtotal * Number(applyVoucher.discountValue)) / 100),
          Number(applyVoucher.maxDiscount ?? 1_500_000),
        );
      }
    }
    const shippingFee = calculateShippingFee(distanceKm, subtotal);
    const totalAmount = Math.max(0, subtotal - discountAmount + shippingFee);

    const methodRoll = rand();
    const paymentMethod: PaymentMethod =
      methodRoll < 0.42
        ? PaymentMethod.VNPAY
        : methodRoll < 0.65
          ? PaymentMethod.VIETQR
          : methodRoll < 0.8
            ? PaymentMethod.INSTALLMENT
            : PaymentMethod.COD;

    const installmentMonths =
      paymentMethod === PaymentMethod.INSTALLMENT ? pick([3, 6, 9, 12] as const) : null;
    const installmentPlan = installmentMonths
      ? calculateInstallmentPlan(totalAmount, installmentMonths)
      : null;

    const paymentStatus: PaymentStatus =
      status === OrderStatus.CANCELLED
        ? PaymentStatus.FAILED
        : status === OrderStatus.PENDING && paymentMethod === PaymentMethod.COD
          ? PaymentStatus.PENDING
          : rand() < 0.04
            ? PaymentStatus.FAILED
            : PaymentStatus.PAID;

    const orderCode = `TFO-${orderDate.getFullYear()}${String(orderDate.getMonth() + 1).padStart(2, "0")}${String(orderDate.getDate()).padStart(2, "0")}-${String(i + 1).padStart(4, "0")}`;

    const createdOrder = await prisma.order.create({
      data: {
        orderCode,
        userId: customer.id,
        status,
        subtotal,
        discountAmount,
        shippingFee,
        totalAmount,
        voucherId: discountAmount > 0 ? applyVoucher?.id : null,
        pcBuildId: linkedBuildId,
        shippingAddress: `Số ${randInt(10, 450)} Đường Nguyễn Trãi, ${province.name}`,
        province: province.name,
        lat,
        lng,
        distanceKm,
        utmSource: isCancelSpike ? "tiktok" : utm.source,
        utmMedium: isCancelSpike ? "short_video" : utm.medium,
        utmCampaign: isCancelSpike ? "flash_cancel_anomaly" : utm.campaign,
        createdAt: orderDate,
        items: { create: orderItemsData },
        payments: {
          create: {
            paymentMethod,
            amount: totalAmount,
            transactionRef: `TXN${orderDate.getTime().toString().slice(-6)}${String(i).padStart(4, "0")}`,
            vnpSecureHash:
              paymentMethod === PaymentMethod.VNPAY
                ? crypto.createHash("sha512").update(orderCode).digest("hex")
                : null,
            installmentMonths,
            monthlyPayment: installmentPlan?.monthlyPayment ?? null,
            paymentStatus,
            paidAt: paymentStatus === PaymentStatus.PAID ? orderDate : null,
            createdAt: orderDate,
          },
        },
      },
    });

    if (status === OrderStatus.COMPLETED && completedReviewCandidates.length < 130) {
      completedReviewCandidates.push({
        userId: customer.id,
        productId: orderItemsData[0].productId,
        orderId: createdOrder.id,
        createdAt: new Date(orderDate.getTime() + 2 * 86400_000),
      });
    }

    // Tạo một số hóa đơn PDF ký số ORDER_INVOICE
    if (status === OrderStatus.COMPLETED && i < 16) {
      const docCode = `INV-2026-S${String(i + 1).padStart(4, "0")}`;
      const payload = {
        docCode,
        docType: "ORDER_INVOICE",
        orderCode,
        totalAmount,
        items: orderItemsData.map((x) => ({
          productId: x.productId,
          quantity: x.quantity,
          unitPrice: x.unitPrice,
        })),
      };
      const signed = signDigitalDocument(payload);
      await prisma.digitalDocument.create({
        data: {
          docCode,
          docType: DigitalDocType.ORDER_INVOICE,
          userId: customer.id,
          referenceId: createdOrder.id,
          payloadJson: payload,
          payloadHash: signed.payloadHash,
          digitalSignature: signed.digitalSignature,
          createdAt: orderDate,
        },
      });
    }

    if (i < 16) {
      await prisma.emailLog.create({
        data: {
          userId: customer.id,
          toEmail: customer.email,
          emailType: EmailType.ORDER_CONFIRM,
          subject: `[TechForge PC] Xác nhận đơn hàng ${orderCode}`,
          status: i % 5 === 0 ? EmailStatus.SENT : EmailStatus.MOCKED,
          sentAt: orderDate,
        },
      });
    }
  }

  // 11. Verified Purchase Reviews (~100 đánh giá chỉ từ đơn COMPLETED) & cập nhật rating_avg / review_count
  const usedReviewKeys = new Set<string>();
  const productRatings = new Map<string, number[]>();
  for (const cand of completedReviewCandidates) {
    const uniq = `${cand.userId}:${cand.productId}:${cand.orderId}`;
    if (usedReviewKeys.has(uniq)) continue;
    usedReviewKeys.add(uniq);
    const rating = rand() < 0.72 ? 5 : rand() < 0.85 ? 4 : 3;
    await prisma.review.create({
      data: {
        userId: cand.userId,
        productId: cand.productId,
        orderId: cand.orderId,
        rating,
        comment: pick(REVIEW_COMMENTS),
        createdAt: cand.createdAt > now ? now : cand.createdAt,
      },
    });
    const list = productRatings.get(cand.productId) ?? [];
    list.push(rating);
    productRatings.set(cand.productId, list);
  }
  for (const [productId, ratings] of productRatings.entries()) {
    const avg = ratings.reduce((s, r) => s + r, 0) / ratings.length;
    await prisma.product.update({
      where: { id: productId },
      data: {
        ratingAvg: Math.round(avg * 100) / 100,
        reviewCount: ratings.length,
      },
    });
  }

  // 12. Email marketing abandoned cart mẫu
  for (let i = 0; i < 6; i++) {
    const c = allCustomers[i];
    await prisma.emailLog.create({
      data: {
        userId: c.id,
        toEmail: c.email,
        emailType: EmailType.ABANDONED_CART,
        subject: "[TechForge PC] Giỏ hàng của bạn đang chờ ưu đãi COMEBACK300",
        status: EmailStatus.MOCKED,
        sentAt: new Date(now.getTime() - (i + 1) * 86400_000),
      },
    });
  }

  // 13. Event Logs (~2,200+ dòng tạo phễu chuyển đổi rõ rệt + 1 đợt nghi vấn click ảo)
  const eventRows: Array<{
    sessionId: string;
    userId: string | null;
    eventType: EventType;
    productId: string | null;
    utmSource: string;
    utmMedium: string;
    utmCampaign: string;
    deviceType: DeviceType;
    ipAddress: string;
    createdAt: Date;
  }> = [];

  for (let s = 0; s < 520; s++) {
    const sessionId = `sess_${String(s + 1).padStart(4, "0")}`;
    const utm = pickWeightedUtm();
    const deviceType: DeviceType = rand() < 0.56 ? "Desktop" : "Mobile";
    const ip = `113.160.${randInt(10, 240)}.${randInt(1, 250)}`;
    const baseTime = new Date(
      now.getTime() - randInt(0, 160) * 86400_000 - randInt(0, 23) * 3600_000,
    );
    const sampleProd = pick(allSeededProducts);
    const userId = rand() < 0.65 ? pick(allCustomers).id : null;

    // Bước 1: page_view (100%)
    eventRows.push({
      sessionId,
      userId,
      eventType: "page_view",
      productId: null,
      utmSource: utm.source,
      utmMedium: utm.medium,
      utmCampaign: utm.campaign,
      deviceType,
      ipAddress: ip,
      createdAt: baseTime,
    });

    // Bước 2: product_view (84%)
    if (rand() < 0.84) {
      eventRows.push({
        sessionId,
        userId,
        eventType: "product_view",
        productId: sampleProd.id,
        utmSource: utm.source,
        utmMedium: utm.medium,
        utmCampaign: utm.campaign,
        deviceType,
        ipAddress: ip,
        createdAt: new Date(baseTime.getTime() + 45_000),
      });
    }

    // Bước 3: build_pc_start (68%)
    if (rand() < 0.68) {
      eventRows.push({
        sessionId,
        userId,
        eventType: "build_pc_start",
        productId: sampleProd.id,
        utmSource: utm.source,
        utmMedium: utm.medium,
        utmCampaign: utm.campaign,
        deviceType,
        ipAddress: ip,
        createdAt: new Date(baseTime.getTime() + 120_000),
      });

      // Bước 4: add_to_cart (52% của tổng)
      if (rand() < 0.76) {
        eventRows.push({
          sessionId,
          userId,
          eventType: "add_to_cart",
          productId: sampleProd.id,
          utmSource: utm.source,
          utmMedium: utm.medium,
          utmCampaign: utm.campaign,
          deviceType,
          ipAddress: ip,
          createdAt: new Date(baseTime.getTime() + 260_000),
        });

        // Bước 5: begin_checkout (36% của tổng)
        if (rand() < 0.7) {
          eventRows.push({
            sessionId,
            userId,
            eventType: "begin_checkout",
            productId: sampleProd.id,
            utmSource: utm.source,
            utmMedium: utm.medium,
            utmCampaign: utm.campaign,
            deviceType,
            ipAddress: ip,
            createdAt: new Date(baseTime.getTime() + 360_000),
          });

          // Bước 6: purchase (23% của tổng)
          if (rand() < 0.64) {
            eventRows.push({
              sessionId,
              userId,
              eventType: "purchase",
              productId: sampleProd.id,
              utmSource: utm.source,
              utmMedium: utm.medium,
              utmCampaign: utm.campaign,
              deviceType,
              ipAddress: ip,
              createdAt: new Date(baseTime.getTime() + 450_000),
            });
          }
        }
      }
    }
  }

  // Cài chủ đích 1 đợt click ảo (> 20 page_view trong vòng 1 phút từ cùng 1 IP)
  const fraudBase = new Date(now.getTime() - 45 * 60_000);
  for (let k = 0; k < 35; k++) {
    eventRows.push({
      sessionId: "sess_bot_fraud_01",
      userId: null,
      eventType: "page_view",
      productId: allSeededProducts[0].id,
      utmSource: "tiktok",
      utmMedium: "paid_social",
      utmCampaign: "gaming_fest_2026",
      deviceType: "Mobile",
      ipAddress: "203.0.113.45",
      createdAt: new Date(fraudBase.getTime() + k * 1_400), // 35 lượt trong 49 giây!
    });
  }

  await prisma.eventLog.createMany({ data: eventRows });

  // 14. Audit Logs (~35 dòng kèm bất thường bảo mật thực tế)
  const auditEntries = [
    ...Array.from({ length: 7 }).map((_, i) => ({
      userId: allCustomers[11].id,
      role: "CUSTOMER",
      action: "LOGIN_FAILED",
      targetResource: "/api/auth/login",
      ipAddress: "14.161.22.91",
      status: "FAILURE" as const,
      details: `Sai mật khẩu lần ${i + 1} cho tài khoản khach12@pcstore.vn`,
      createdAt: new Date(now.getTime() - (12 - i) * 3600_000),
    })),
    {
      userId: null,
      role: null,
      action: "VNPAY_INVALID_CHECKSUM",
      targetResource: "/api/payments/vnpay/return",
      ipAddress: "118.69.14.88",
      status: "FAILURE" as const,
      details: "Sai chữ ký vnp_SecureHash khi giả lập đổi vnp_Amount từ 18.990.000đ xuống 100đ",
      createdAt: new Date(now.getTime() - 5 * 3600_000),
    },
    {
      userId: null,
      role: null,
      action: "VNPAY_INVALID_CHECKSUM",
      targetResource: "/api/payments/vnpay/ipn",
      ipAddress: "171.244.50.19",
      status: "FAILURE" as const,
      details: "Callback IPN không khớp HMAC-SHA512 — đã từ chối cập nhật đơn",
      createdAt: new Date(now.getTime() - 28 * 3600_000),
    },
    {
      userId: staffUser.id,
      role: "STAFF",
      action: "RBAC_FORBIDDEN",
      targetResource: "/api/admin/bi/overview",
      ipAddress: "192.168.1.24",
      status: "WARNING" as const,
      details: "Tài khoản STAFF thử truy cập endpoint báo cáo lợi nhuận chỉ dành cho ADMIN",
      createdAt: new Date(now.getTime() - 9 * 3600_000),
    },
    {
      userId: customerUser.id,
      role: "CUSTOMER",
      action: "RBAC_FORBIDDEN",
      targetResource: "/admin/dashboard",
      ipAddress: "113.160.12.7",
      status: "FAILURE" as const,
      details: "Tài khoản CUSTOMER cố truy cập trang Admin BI Dashboard",
      createdAt: new Date(now.getTime() - 16 * 3600_000),
    },
    {
      userId: null,
      role: null,
      action: "CLICK_FRAUD_DETECTED",
      targetResource: "/campaign/back-to-school-gaming-2026",
      ipAddress: "203.0.113.45",
      status: "WARNING" as const,
      details: "Phát hiện 35 lượt page_view trong 49 giây từ IP 203.0.113.45 (nguồn tiktok)",
      createdAt: new Date(now.getTime() - 40 * 60_000),
    },
    {
      userId: adminUser.id,
      role: "ADMIN",
      action: "ORDER_CANCEL_SPIKE",
      targetResource: "/api/admin/bi/security",
      ipAddress: "192.168.1.10",
      status: "WARNING" as const,
      details: "Tỷ lệ đơn CANCELLED từ chiến dịch tiktok tăng đột biến (13 đơn liên tiếp)",
      createdAt: new Date(now.getTime() - 3 * 3600_000),
    },
    ...Array.from({ length: 12 }).map((_, i) => ({
      userId: i % 2 === 0 ? adminUser.id : staffUser.id,
      role: i % 2 === 0 ? "ADMIN" : "STAFF",
      action: i % 3 === 0 ? "INVENTORY_UPDATED" : i % 3 === 1 ? "ORDER_STATUS_UPDATED" : "PRICE_UPDATED",
      targetResource: `/api/admin/operations/${i % 3 === 1 ? "orders" : "products"}`,
      ipAddress: "192.168.1.12",
      status: "SUCCESS" as const,
      details: `Thao tác vận hành hợp lệ #${i + 1}`,
      createdAt: new Date(now.getTime() - (i + 2) * 86400_000),
    })),
  ];
  await prisma.auditLog.createMany({ data: auditEntries });

  console.log("✅ Seed dữ liệu hoàn tất!");
  console.log(`   - Users: ${allCustomers.length + 2} (admin@pcstore.vn / staff@pcstore.vn / customer@pcstore.vn — pass: 123456)`);
  console.log(`   - Categories: ${CATEGORIES_DATA.length} | Products: ${PRODUCTS_DATA.length}`);
  console.log(`   - PC Builds: ${savedBuilds.length} | Orders: ${TOTAL_ORDERS}`);
  console.log(`   - Reviews: ${usedReviewKeys.size} | Event Logs: ${eventRows.length} | Audit Logs: ${auditEntries.length}`);
}

main()
  .catch((err) => {
    console.error("❌ Seed thất bại:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
