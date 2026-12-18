import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import {
  CategoryCode,
  PrismaClient,
  Role,
} from "../../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set in environment.");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

interface SeedProduct {
  sku: string;
  name: string;
  slug: string;
  brand: string;
  categoryCode: CategoryCode;
  costPrice: number;
  salePrice: number;
  stockQty: number;
  ratingAvg: number;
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
    specJson?: Record<string, string | number | boolean>;
  };
}

const CATEGORIES: Array<{
  code: CategoryCode;
  name: string;
  slug: string;
  sortOrder: number;
}> = [
  { code: "CPU", name: "Vi xử lý (CPU)", slug: "cpu", sortOrder: 1 },
  { code: "MAINBOARD", name: "Bo mạch chủ (Mainboard)", slug: "mainboard", sortOrder: 2 },
  { code: "RAM", name: "Bộ nhớ trong (RAM)", slug: "ram", sortOrder: 3 },
  { code: "VGA", name: "Card màn hình (VGA)", slug: "vga", sortOrder: 4 },
  { code: "SSD", name: "Ổ cứng SSD", slug: "ssd", sortOrder: 5 },
  { code: "PSU", name: "Nguồn máy tính (PSU)", slug: "psu", sortOrder: 6 },
  { code: "CASE", name: "Vỏ máy tính (Case)", slug: "case", sortOrder: 7 },
  { code: "COOLER", name: "Tản nhiệt (Cooler)", slug: "cooler", sortOrder: 8 },
];

const PRODUCTS: SeedProduct[] = [
  {
    sku: "CPU-INT-14600K",
    name: "Intel Core i5-14600K (14 Nhân / 20 Luồng, Turbo 5.3GHz)",
    slug: "intel-core-i5-14600k",
    brand: "Intel",
    categoryCode: "CPU",
    costPrice: 7100000,
    salePrice: 7990000,
    stockQty: 25,
    ratingAvg: 4.8,
    description: "CPU Intel thế hệ 14 hiệu năng cao cho Gaming và sáng tạo nội dung.",
    spec: {
      socket: "LGA1700",
      tdpWatt: 125,
      specJson: { cores: 14, threads: 20, baseClockGhz: 3.5, boostClockGhz: 5.3 },
    },
  },
  {
    sku: "CPU-AMD-7800X3D",
    name: "AMD Ryzen 7 7800X3D (8 Nhân / 16 Luồng, 3D V-Cache)",
    slug: "amd-ryzen-7-7800x3d",
    brand: "AMD",
    categoryCode: "CPU",
    costPrice: 9200000,
    salePrice: 10490000,
    stockQty: 18,
    ratingAvg: 4.9,
    description: "CPU gaming hàng đầu với bộ nhớ đệm 3D V-Cache 96MB.",
    spec: {
      socket: "AM5",
      tdpWatt: 120,
      specJson: { cores: 8, threads: 16, l3CacheMb: 96, boostClockGhz: 5.0 },
    },
  },
  {
    sku: "MB-ASUS-B760M-D4",
    name: "ASUS TUF GAMING B760M-PLUS WIFI D4",
    slug: "asus-tuf-gaming-b760m-plus-wifi-d4",
    brand: "ASUS",
    categoryCode: "MAINBOARD",
    costPrice: 3600000,
    salePrice: 4190000,
    stockQty: 20,
    ratingAvg: 4.7,
    description: "Bo mạch chủ LGA1700 bền bỉ, hỗ trợ RAM DDR4 và WiFi 6.",
    spec: {
      socket: "LGA1700",
      ramType: "DDR4",
      ramSlots: 4,
      maxRamGb: 128,
      formFactor: "MATX",
      specJson: { chipset: "B760", wifi: true, m2Slots: 2 },
    },
  },
  {
    sku: "MB-MSI-B650-TOMAHAWK",
    name: "MSI MAG B650 TOMAHAWK WIFI (AM5 / DDR5)",
    slug: "msi-mag-b650-tomahawk-wifi",
    brand: "MSI",
    categoryCode: "MAINBOARD",
    costPrice: 4950000,
    salePrice: 5690000,
    stockQty: 15,
    ratingAvg: 4.8,
    description: "Bo mạch chủ AM5 ATX cao cấp hỗ trợ DDR5 và PCIe 4.0.",
    spec: {
      socket: "AM5",
      ramType: "DDR5",
      ramSlots: 4,
      maxRamGb: 192,
      formFactor: "ATX",
      specJson: { chipset: "B650", wifi: true, m2Slots: 3 },
    },
  },
  {
    sku: "RAM-COR-16G-D4",
    name: "Corsair Vengeance LPX 16GB (1x16GB) DDR4 3200MHz",
    slug: "corsair-vengeance-lpx-16gb-ddr4-3200",
    brand: "Corsair",
    categoryCode: "RAM",
    costPrice: 820000,
    salePrice: 990000,
    stockQty: 60,
    ratingAvg: 4.7,
    description: "RAM DDR4 hiệu năng ổn định, tản nhiệt nhôm thấp.",
    spec: {
      ramType: "DDR4",
      ramCapacityGb: 16,
      specJson: { speedMhz: 3200, casLatency: "CL16", modulesCount: 1 },
    },
  },
  {
    sku: "RAM-GSK-32G-D5",
    name: "G.SKILL Trident Z5 Neo RGB 32GB (2x16GB) DDR5 6000MHz",
    slug: "gskill-trident-z5-neo-32gb-ddr5-6000",
    brand: "G.SKILL",
    categoryCode: "RAM",
    costPrice: 2850000,
    salePrice: 3390000,
    stockQty: 32,
    ratingAvg: 4.9,
    description: "Kit RAM DDR5 tối ưu AMD EXPO và Intel XMP.",
    spec: {
      ramType: "DDR5",
      ramCapacityGb: 32,
      specJson: { speedMhz: 6000, casLatency: "CL30", modulesCount: 2 },
    },
  },
  {
    sku: "VGA-ASUS-4060-8G",
    name: "ASUS Dual GeForce RTX 4060 OC Edition 8GB GDDR6",
    slug: "asus-dual-rtx-4060-oc-8gb",
    brand: "ASUS",
    categoryCode: "VGA",
    costPrice: 7300000,
    salePrice: 8290000,
    stockQty: 22,
    ratingAvg: 4.8,
    description: "Card đồ họa tối ưu Gaming 1080p với DLSS 3 và Frame Generation.",
    spec: {
      tdpWatt: 115,
      vgaLengthMm: 227,
      specJson: { vramGb: 8, memoryType: "GDDR6", pcie: "4.0 x8" },
    },
  },
  {
    sku: "VGA-MSI-4070TI-S",
    name: "MSI GeForce RTX 4070 Ti SUPER GAMING X SLIM 16GB",
    slug: "msi-rtx-4070-ti-super-gaming-x-slim-16gb",
    brand: "MSI",
    categoryCode: "VGA",
    costPrice: 21500000,
    salePrice: 24490000,
    stockQty: 10,
    ratingAvg: 4.9,
    description: "Card đồ họa 16GB VRAM mạnh mẽ cho 2K/4K Gaming và AI/Render.",
    spec: {
      tdpWatt: 285,
      vgaLengthMm: 307,
      specJson: { vramGb: 16, memoryType: "GDDR6X", pcie: "4.0 x16" },
    },
  },
  {
    sku: "SSD-SAM-990P-1TB",
    name: "Samsung 990 PRO 1TB NVMe M.2 PCIe Gen4 x4",
    slug: "samsung-990-pro-1tb-nvme-gen4",
    brand: "Samsung",
    categoryCode: "SSD",
    costPrice: 2200000,
    salePrice: 2690000,
    stockQty: 40,
    ratingAvg: 4.9,
    description: "SSD NVMe tốc độ đọc lên tới 7450 MB/s.",
    spec: {
      formFactor: "M.2 2280",
      specJson: { capacityGb: 1000, readMbS: 7450, writeMbS: 6900 },
    },
  },
  {
    sku: "SSD-WD-SN580-500G",
    name: "WD Blue SN580 500GB NVMe M.2 PCIe Gen4",
    slug: "wd-blue-sn580-500gb-nvme",
    brand: "Western Digital",
    categoryCode: "SSD",
    costPrice: 950000,
    salePrice: 1190000,
    stockQty: 50,
    ratingAvg: 4.6,
    description: "SSD NVMe phổ thông hiệu năng ổn định cho văn phòng và gaming.",
    spec: {
      formFactor: "M.2 2280",
      specJson: { capacityGb: 500, readMbS: 4000, writeMbS: 3600 },
    },
  },
  {
    sku: "PSU-MSI-A650BN",
    name: "MSI MAG A650BN 650W 80 Plus Bronze",
    slug: "msi-mag-a650bn-650w-bronze",
    brand: "MSI",
    categoryCode: "PSU",
    costPrice: 1150000,
    salePrice: 1390000,
    stockQty: 35,
    ratingAvg: 4.7,
    description: "Nguồn 650W chuẩn 80 Plus Bronze ổn định cho cấu hình tầm trung.",
    spec: {
      psuWattage: 650,
      formFactor: "ATX",
      specJson: { efficiency: "80 Plus Bronze", modular: "Non-Modular" },
    },
  },
  {
    sku: "PSU-COR-RM850E",
    name: "Corsair RM850e 850W 80 Plus Gold ATX 3.0 Full Modular",
    slug: "corsair-rm850e-850w-gold-atx3",
    brand: "Corsair",
    categoryCode: "PSU",
    costPrice: 2850000,
    salePrice: 3390000,
    stockQty: 20,
    ratingAvg: 4.9,
    description: "Nguồn 850W ATX 3.0 kèm cáp 12VHPWR cho VGA cao cấp.",
    spec: {
      psuWattage: 850,
      formFactor: "ATX",
      specJson: { efficiency: "80 Plus Gold", modular: "Full Modular", atx3: true },
    },
  },
  {
    sku: "CASE-MON-AIR100",
    name: "Montech AIR 100 ARGB Micro-ATX (Đen)",
    slug: "montech-air-100-argb-matx-black",
    brand: "Montech",
    categoryCode: "CASE",
    costPrice: 1050000,
    salePrice: 1290000,
    stockQty: 28,
    ratingAvg: 4.7,
    description: "Vỏ case mATX thoáng khí kèm 4 quạt ARGB.",
    spec: {
      formFactor: "MATX",
      caseMaxVgaMm: 330,
      specJson: { includedFans: 4, maxCoolerHeightMm: 161 },
    },
  },
  {
    sku: "CASE-NZXT-H6FLOW",
    name: "NZXT H6 Flow Mid-Tower ATX (Đen)",
    slug: "nzxt-h6-flow-atx-black",
    brand: "NZXT",
    categoryCode: "CASE",
    costPrice: 2550000,
    salePrice: 2990000,
    stockQty: 14,
    ratingAvg: 4.9,
    description: "Case bể cá hai khoang tối ưu luồng gió hỗ trợ Mainboard ATX.",
    spec: {
      formFactor: "ATX",
      caseMaxVgaMm: 365,
      specJson: { includedFans: 3, maxCoolerHeightMm: 163 },
    },
  },
  {
    sku: "COOL-THM-PA120SE",
    name: "Thermalright Peerless Assassin 120 SE ARGB",
    slug: "thermalright-peerless-assassin-120-se-argb",
    brand: "Thermalright",
    categoryCode: "COOLER",
    costPrice: 680000,
    salePrice: 890000,
    stockQty: 45,
    ratingAvg: 4.9,
    description: "Tản nhiệt khí tháp đôi 6 ống đồng tương thích LGA1700 & AM5.",
    spec: {
      tdpWatt: 240,
      specJson: { type: "AIR", supportedSockets: "LGA1700,AM5,AM4", heightMm: 155 },
    },
  },
  {
    sku: "COOL-DEE-LS720",
    name: "DeepCool LS720 360mm AIO Liquid Cooler",
    slug: "deepcool-ls720-360mm-aio",
    brand: "DeepCool",
    categoryCode: "COOLER",
    costPrice: 2350000,
    salePrice: 2890000,
    stockQty: 16,
    ratingAvg: 4.8,
    description: "Tản nhiệt nước AIO 360mm hiệu năng cao cho CPU đa nhân.",
    spec: {
      tdpWatt: 300,
      specJson: { type: "AIO_360", supportedSockets: "LGA1700,AM5,AM4" },
    },
  },
];

async function main() {
  console.log("Seeding TechForge PC database...");

  const demoPasswordAdmin = await bcrypt.hash("Admin@123", 10);
  const demoPasswordStaff = await bcrypt.hash("Staff@123", 10);
  const demoPasswordCustomer = await bcrypt.hash("Customer@123", 10);

  const users: Array<{
    email: string;
    fullName: string;
    role: Role;
    passwordHash: string;
    phone: string;
  }> = [
    {
      email: "admin@techforge.vn",
      fullName: "Quản trị viên TechForge",
      role: "ADMIN",
      passwordHash: demoPasswordAdmin,
      phone: "0901000001",
    },
    {
      email: "staff@techforge.vn",
      fullName: "Nhân viên Tư vấn Build PC",
      role: "STAFF",
      passwordHash: demoPasswordStaff,
      phone: "0901000002",
    },
    {
      email: "customer@techforge.vn",
      fullName: "Nguyễn Văn An",
      role: "CUSTOMER",
      passwordHash: demoPasswordCustomer,
      phone: "0901000003",
    },
  ];

  for (const user of users) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: { fullName: user.fullName, role: user.role, phone: user.phone },
      create: user,
    });
  }

  const categoryMap = new Map<CategoryCode, string>();
  for (const cat of CATEGORIES) {
    const record = await prisma.category.upsert({
      where: { code: cat.code },
      update: { name: cat.name, slug: cat.slug, sortOrder: cat.sortOrder },
      create: cat,
    });
    categoryMap.set(cat.code, record.id);
  }

  for (const item of PRODUCTS) {
    const categoryId = categoryMap.get(item.categoryCode);
    if (!categoryId) continue;

    await prisma.product.upsert({
      where: { sku: item.sku },
      update: {
        name: item.name,
        slug: item.slug,
        brand: item.brand,
        description: item.description,
        costPrice: item.costPrice,
        salePrice: item.salePrice,
        stockQty: item.stockQty,
        ratingAvg: item.ratingAvg,
        categoryId,
        spec: {
          upsert: {
            create: item.spec,
            update: item.spec,
          },
        },
      },
      create: {
        sku: item.sku,
        name: item.name,
        slug: item.slug,
        brand: item.brand,
        description: item.description,
        costPrice: item.costPrice,
        salePrice: item.salePrice,
        stockQty: item.stockQty,
        ratingAvg: item.ratingAvg,
        categoryId,
        spec: {
          create: item.spec,
        },
      },
    });
  }

  console.log(
    `Seeded ${users.length} users, ${CATEGORIES.length} categories, and ${PRODUCTS.length} products.`,
  );
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
