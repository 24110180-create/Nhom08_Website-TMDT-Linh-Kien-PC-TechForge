"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import type { CategoryCode } from "@/generated/prisma/client";
import { CategoryIcon } from "@/components/home/category-visuals";
import { ProductImage } from "@/components/shared/product-image";
import { formatVnd } from "@/lib/security";
import { CATEGORY_META } from "@/lib/specs-display";

interface FlyoutColumn {
  heading: string;
  links: Array<{ label: string; href: string }>;
}

interface FlyoutConfig {
  code: CategoryCode;
  menuLabel: string;
  columns: FlyoutColumn[];
  brands: string[];
  featuredHint: string;
}

const FLYOUT_CONFIGS: FlyoutConfig[] = [
  {
    code: "CPU",
    menuLabel: "CPU - Bộ Vi Xử Lý",
    brands: ["Intel", "AMD"],
    featuredHint: "Lọc theo Socket, nhân/luồng & TDP",
    columns: [
      {
        heading: "CPU Intel",
        links: [
          { label: "Intel Core i5 Gen 14", href: "/products?category=CPU&brand=Intel&q=i5" },
          { label: "Intel Core i7 Gen 14", href: "/products?category=CPU&brand=Intel&q=i7" },
          { label: "Intel Core i9 Gen 14", href: "/products?category=CPU&brand=Intel&q=i9" },
          { label: "Intel Core Ultra 5 / 7", href: "/products?category=CPU&brand=Intel&q=Ultra" },
        ],
      },
      {
        heading: "CPU AMD",
        links: [
          { label: "AMD Ryzen 5 Series", href: "/products?category=CPU&brand=AMD&q=Ryzen+5" },
          { label: "AMD Ryzen 7 3D V-Cache", href: "/products?category=CPU&brand=AMD&q=7800X3D" },
          { label: "Xem toàn bộ AMD", href: "/products?category=CPU&brand=AMD" },
        ],
      },
      {
        heading: "Theo Socket",
        links: [
          { label: "Socket LGA1700", href: "/products?category=CPU&socket=LGA1700" },
          { label: "Socket LGA1851 (Ultra)", href: "/products?category=CPU&socket=LGA1851" },
          { label: "Socket AM5 (DDR5)", href: "/products?category=CPU&socket=AM5" },
        ],
      },
      {
        heading: "Theo Mức Giá",
        links: [
          { label: "Dưới 5 triệu", href: "/products?category=CPU&maxPrice=5000000" },
          { label: "Từ 5 – 10 triệu", href: "/products?category=CPU&minPrice=5000000&maxPrice=10000000" },
          { label: "Trên 10 triệu", href: "/products?category=CPU&minPrice=10000000" },
        ],
      },
    ],
  },
  {
    code: "MAINBOARD",
    menuLabel: "Mainboard - Bo Mạch Chủ",
    brands: ["ASUS", "MSI", "Gigabyte"],
    featuredHint: "Khớp Socket & chuẩn RAM DDR4/DDR5",
    columns: [
      {
        heading: "Theo Hãng",
        links: [
          { label: "Mainboard ASUS ROG / TUF", href: "/products?category=MAINBOARD&brand=ASUS" },
          { label: "Mainboard MSI MAG / PRO", href: "/products?category=MAINBOARD&brand=MSI" },
          { label: "Mainboard Gigabyte AORUS", href: "/products?category=MAINBOARD&brand=Gigabyte" },
        ],
      },
      {
        heading: "Theo Socket",
        links: [
          { label: "LGA1700 (B760 / Z790)", href: "/products?category=MAINBOARD&socket=LGA1700" },
          { label: "LGA1851 (Z890)", href: "/products?category=MAINBOARD&socket=LGA1851" },
          { label: "AM5 (B650 / X870)", href: "/products?category=MAINBOARD&socket=AM5" },
        ],
      },
      {
        heading: "Chuẩn RAM & Kích Cỡ",
        links: [
          { label: "Hỗ trợ RAM DDR4", href: "/products?category=MAINBOARD&ramType=DDR4" },
          { label: "Hỗ trợ RAM DDR5", href: "/products?category=MAINBOARD&ramType=DDR5" },
          { label: "Chuẩn mATX nhỏ gọn", href: "/products?category=MAINBOARD&formFactor=mATX" },
          { label: "Chuẩn ATX đầy đủ", href: "/products?category=MAINBOARD&formFactor=ATX" },
        ],
      },
      {
        heading: "Theo Mức Giá",
        links: [
          { label: "Dưới 4 triệu", href: "/products?category=MAINBOARD&maxPrice=4000000" },
          { label: "Từ 4 – 8 triệu", href: "/products?category=MAINBOARD&minPrice=4000000&maxPrice=8000000" },
          { label: "Trên 8 triệu", href: "/products?category=MAINBOARD&minPrice=8000000" },
        ],
      },
    ],
  },
  {
    code: "RAM",
    menuLabel: "RAM - Bộ Nhớ Trong",
    brands: ["Corsair", "Kingston", "G.Skill", "ADATA"],
    featuredHint: "DDR4 / DDR5 Dual Channel RGB",
    columns: [
      {
        heading: "Chuẩn Bộ Nhớ",
        links: [
          { label: "RAM DDR4 3200MHz", href: "/products?category=RAM&ramType=DDR4" },
          { label: "RAM DDR5 5600–6400MHz", href: "/products?category=RAM&ramType=DDR5" },
        ],
      },
      {
        heading: "Theo Dung Lượng",
        links: [
          { label: "16GB (1x16 / 2x8GB)", href: "/products?category=RAM&capacity=16GB" },
          { label: "32GB (2x16GB)", href: "/products?category=RAM&capacity=32GB" },
          { label: "64GB (2x32GB)", href: "/products?category=RAM&capacity=64GB" },
        ],
      },
      {
        heading: "Theo Hãng",
        links: [
          { label: "Corsair Vengeance", href: "/products?category=RAM&brand=Corsair" },
          { label: "Kingston Fury Beast", href: "/products?category=RAM&brand=Kingston" },
          { label: "G.Skill Trident Z5", href: "/products?category=RAM&brand=G.Skill" },
          { label: "ADATA XPG", href: "/products?category=RAM&brand=ADATA" },
        ],
      },
      {
        heading: "Theo Mức Giá",
        links: [
          { label: "Dưới 2 triệu", href: "/products?category=RAM&maxPrice=2000000" },
          { label: "Từ 2 – 4 triệu", href: "/products?category=RAM&minPrice=2000000&maxPrice=4000000" },
          { label: "Trên 4 triệu", href: "/products?category=RAM&minPrice=4000000" },
        ],
      },
    ],
  },
  {
    code: "VGA",
    menuLabel: "VGA - Card Màn Hình",
    brands: ["ASUS", "Gigabyte", "MSI", "AMD"],
    featuredHint: "RTX 40/50 Series & Radeon RX 7000",
    columns: [
      {
        heading: "NVIDIA RTX 40 Series",
        links: [
          { label: "RTX 4060 8GB", href: "/products?category=VGA&q=4060" },
          { label: "RTX 4070 Super 12GB", href: "/products?category=VGA&q=4070" },
        ],
      },
      {
        heading: "NVIDIA RTX 50 Series",
        links: [
          { label: "RTX 5060 8GB GDDR7", href: "/products?category=VGA&q=5060" },
          { label: "RTX 5070 12GB GDDR7", href: "/products?category=VGA&q=5070" },
          { label: "RTX 5080 16GB GDDR7", href: "/products?category=VGA&q=5080" },
        ],
      },
      {
        heading: "AMD Radeon RX",
        links: [
          { label: "Radeon RX 7600 8GB", href: "/products?category=VGA&q=7600" },
          { label: "Radeon RX 7700 XT 12GB", href: "/products?category=VGA&q=7700" },
          { label: "Radeon RX 7800 XT 16GB", href: "/products?category=VGA&q=7800" },
        ],
      },
      {
        heading: "Theo Mức Giá",
        links: [
          { label: "Dưới 10 triệu", href: "/products?category=VGA&maxPrice=10000000" },
          { label: "Từ 10 – 20 triệu", href: "/products?category=VGA&minPrice=10000000&maxPrice=20000000" },
          { label: "Trên 20 triệu", href: "/products?category=VGA&minPrice=20000000" },
        ],
      },
    ],
  },
  {
    code: "SSD",
    menuLabel: "SSD - Ổ Cứng NVMe",
    brands: ["Samsung", "Kingston", "Western Digital"],
    featuredHint: "M.2 NVMe PCIe Gen 4.0 tốc độ cao",
    columns: [
      {
        heading: "Theo Hãng",
        links: [
          { label: "Samsung 980 / 990 PRO", href: "/products?category=SSD&brand=Samsung" },
          { label: "Kingston NV2 / KC3000", href: "/products?category=SSD&brand=Kingston" },
          { label: "WD Black SN850X", href: "/products?category=SSD&brand=Western+Digital" },
        ],
      },
      {
        heading: "Theo Dung Lượng",
        links: [
          { label: "SSD 500GB", href: "/products?category=SSD&capacity=500GB" },
          { label: "SSD 1TB", href: "/products?category=SSD&capacity=1TB" },
          { label: "SSD 2TB", href: "/products?category=SSD&capacity=2TB" },
        ],
      },
      {
        heading: "Theo Mức Giá",
        links: [
          { label: "Dưới 1.5 triệu", href: "/products?category=SSD&maxPrice=1500000" },
          { label: "Từ 1.5 – 3 triệu", href: "/products?category=SSD&minPrice=1500000&maxPrice=3000000" },
          { label: "Trên 3 triệu", href: "/products?category=SSD&minPrice=3000000" },
        ],
      },
      {
        heading: "Tiện Ích",
        links: [
          { label: "Tất cả SSD còn hàng", href: "/products?category=SSD&inStock=true" },
          { label: "Sắp xếp giá tăng dần", href: "/products?category=SSD&sort=price_asc" },
        ],
      },
    ],
  },
  {
    code: "PSU",
    menuLabel: "PSU - Nguồn Máy Tính",
    brands: ["Corsair", "MSI", "Cooler Master", "DeepCool"],
    featuredHint: "80 Plus Bronze / Gold ATX 3.0/3.1",
    columns: [
      {
        heading: "Theo Công Suất",
        links: [
          { label: "Nguồn 550W", href: "/products?category=PSU&wattage=550" },
          { label: "Nguồn 650W", href: "/products?category=PSU&wattage=650" },
          { label: "Nguồn 750W", href: "/products?category=PSU&wattage=750" },
          { label: "Nguồn 850W", href: "/products?category=PSU&wattage=850" },
          { label: "Nguồn 1000W", href: "/products?category=PSU&wattage=1000" },
        ],
      },
      {
        heading: "Theo Hãng",
        links: [
          { label: "Corsair RMe Series", href: "/products?category=PSU&brand=Corsair" },
          { label: "MSI MAG / MPG", href: "/products?category=PSU&brand=MSI" },
          { label: "Cooler Master MWE", href: "/products?category=PSU&brand=Cooler+Master" },
          { label: "DeepCool PN Series", href: "/products?category=PSU&brand=DeepCool" },
        ],
      },
      {
        heading: "Theo Chuẩn",
        links: [
          { label: "80 Plus Gold Modular", href: "/products?category=PSU&q=Gold" },
          { label: "Chuẩn ATX 3.0 / 3.1", href: "/products?category=PSU&q=ATX+3" },
        ],
      },
      {
        heading: "Tư Vấn Nhanh",
        links: [
          { label: "Tính công suất Build PC", href: "/build-pc" },
          { label: "Dưới 2 triệu", href: "/products?category=PSU&maxPrice=2000000" },
        ],
      },
    ],
  },
  {
    code: "CASE",
    menuLabel: "Case - Vỏ Máy Tính",
    brands: ["NZXT", "Lian Li", "Montech", "Xigmatek"],
    featuredHint: "Mặt lưới thoáng khí & bể cá kính",
    columns: [
      {
        heading: "Theo Hãng",
        links: [
          { label: "NZXT H6 / H9 Flow", href: "/products?category=CASE&brand=NZXT" },
          { label: "Lian Li O11 Dynamic", href: "/products?category=CASE&brand=Lian+Li" },
          { label: "Montech Air / King", href: "/products?category=CASE&brand=Montech" },
          { label: "Xigmatek Cubi", href: "/products?category=CASE&brand=Xigmatek" },
        ],
      },
      {
        heading: "Theo Form Factor",
        links: [
          { label: "Hỗ trợ Mainboard ATX", href: "/products?category=CASE&formFactor=ATX" },
          { label: "Hỗ trợ Mainboard mATX", href: "/products?category=CASE&formFactor=mATX" },
        ],
      },
      {
        heading: "Phong Cách",
        links: [
          { label: "Case bể cá Dual Glass", href: "/products?category=CASE&q=Glass" },
          { label: "Case mặt lưới Airflow", href: "/products?category=CASE&q=Flow" },
        ],
      },
      {
        heading: "Theo Mức Giá",
        links: [
          { label: "Dưới 1.5 triệu", href: "/products?category=CASE&maxPrice=1500000" },
          { label: "Từ 1.5 – 3.5 triệu", href: "/products?category=CASE&minPrice=1500000&maxPrice=3500000" },
          { label: "Trên 3.5 triệu", href: "/products?category=CASE&minPrice=3500000" },
        ],
      },
    ],
  },
  {
    code: "COOLER",
    menuLabel: "Tản Nhiệt CPU",
    brands: ["Thermalright", "DeepCool", "NZXT", "ASUS"],
    featuredHint: "Tản khí tháp đôi & AIO 240/360mm",
    columns: [
      {
        heading: "Loại Tản Nhiệt",
        links: [
          { label: "Tản khí tháp đơn / đôi", href: "/products?category=COOLER&q=AK" },
          { label: "Tản nước AIO 240mm", href: "/products?category=COOLER&q=240" },
          { label: "Tản nước AIO 360mm", href: "/products?category=COOLER&q=360" },
        ],
      },
      {
        heading: "Theo Hãng",
        links: [
          { label: "Thermalright", href: "/products?category=COOLER&brand=Thermalright" },
          { label: "DeepCool", href: "/products?category=COOLER&brand=DeepCool" },
          { label: "NZXT Kraken", href: "/products?category=COOLER&brand=NZXT" },
          { label: "ASUS ROG Ryujin", href: "/products?category=COOLER&brand=ASUS" },
        ],
      },
      {
        heading: "Theo Socket",
        links: [
          { label: "LGA1700 / LGA1851", href: "/products?category=COOLER&socket=LGA1700" },
          { label: "AM5 (Ryzen 7000/9000)", href: "/products?category=COOLER&socket=AM5" },
        ],
      },
      {
        heading: "Theo Mức Giá",
        links: [
          { label: "Dưới 1.5 triệu", href: "/products?category=COOLER&maxPrice=1500000" },
          { label: "Trên 2.5 triệu", href: "/products?category=COOLER&minPrice=2500000" },
        ],
      },
    ],
  },
  {
    code: "MONITOR",
    menuLabel: "Màn Hình Gaming",
    brands: ["LG", "ASUS", "MSI", "ViewSonic"],
    featuredHint: "24\"/27\" IPS 144Hz–240Hz",
    columns: [
      {
        heading: "Theo Hãng",
        links: [
          { label: "LG UltraGear", href: "/products?category=MONITOR&brand=LG" },
          { label: "ASUS TUF / ROG Strix", href: "/products?category=MONITOR&brand=ASUS" },
          { label: "MSI Rapid IPS", href: "/products?category=MONITOR&brand=MSI" },
          { label: "ViewSonic", href: "/products?category=MONITOR&brand=ViewSonic" },
        ],
      },
      {
        heading: "Kích Thước & Độ Phân Giải",
        links: [
          { label: "Màn hình 24 inch FHD", href: "/products?category=MONITOR&q=24" },
          { label: "Màn hình 27 inch 2K", href: "/products?category=MONITOR&q=27" },
        ],
      },
      {
        heading: "Tần Số Quét",
        links: [
          { label: "144Hz – 170Hz", href: "/products?category=MONITOR&q=144Hz" },
          { label: "180Hz Fast IPS", href: "/products?category=MONITOR&q=180Hz" },
          { label: "240Hz Esports", href: "/products?category=MONITOR&q=240Hz" },
        ],
      },
      {
        heading: "Theo Mức Giá",
        links: [
          { label: "Dưới 4 triệu", href: "/products?category=MONITOR&maxPrice=4000000" },
          { label: "Từ 4 – 8 triệu", href: "/products?category=MONITOR&minPrice=4000000&maxPrice=8000000" },
          { label: "Trên 8 triệu", href: "/products?category=MONITOR&minPrice=8000000" },
        ],
      },
    ],
  },
  {
    code: "KEYBOARD",
    menuLabel: "Bàn Phím Cơ",
    brands: ["Keychron", "Akko", "Logitech", "Razer"],
    featuredHint: "Layout 60% / 75% / TKL Wireless",
    columns: [
      {
        heading: "Theo Hãng",
        links: [
          { label: "Keychron QMK/VIA", href: "/products?category=KEYBOARD&brand=Keychron" },
          { label: "Akko Hot-Swap", href: "/products?category=KEYBOARD&brand=Akko" },
          { label: "Logitech G Lightspeed", href: "/products?category=KEYBOARD&brand=Logitech" },
          { label: "Razer BlackWidow / Huntsman", href: "/products?category=KEYBOARD&brand=Razer" },
        ],
      },
      {
        heading: "Theo Layout",
        links: [
          { label: "Layout 60% gọn gàng", href: "/products?category=KEYBOARD&q=60%25" },
          { label: "Layout 75% đa dụng", href: "/products?category=KEYBOARD&q=75%25" },
          { label: "Layout TKL 87 phím", href: "/products?category=KEYBOARD&q=TKL" },
        ],
      },
      {
        heading: "Kết Nối",
        links: [
          { label: "Không dây Wireless / BT", href: "/products?category=KEYBOARD&q=Wireless" },
          { label: "RGB Có dây", href: "/products?category=KEYBOARD&q=RGB" },
        ],
      },
      {
        heading: "Theo Mức Giá",
        links: [
          { label: "Dưới 2 triệu", href: "/products?category=KEYBOARD&maxPrice=2000000" },
          { label: "Trên 2 triệu", href: "/products?category=KEYBOARD&minPrice=2000000" },
        ],
      },
    ],
  },
  {
    code: "MOUSE",
    menuLabel: "Chuột Gaming",
    brands: ["Logitech", "Razer", "Pulsar"],
    featuredHint: "Siêu nhẹ Wireless 53g–63g",
    columns: [
      {
        heading: "Theo Hãng",
        links: [
          { label: "Logitech G Superlight / G304", href: "/products?category=MOUSE&brand=Logitech" },
          { label: "Razer DeathAdder / Viper", href: "/products?category=MOUSE&brand=Razer" },
          { label: "Pulsar X2V2 Wireless", href: "/products?category=MOUSE&brand=Pulsar" },
        ],
      },
      {
        heading: "Theo Nhu Cầu",
        links: [
          { label: "Esports siêu nhẹ Wireless", href: "/products?category=MOUSE&q=Wireless" },
          { label: "Form công thái học", href: "/products?category=MOUSE&q=DeathAdder" },
          { label: "Giá mềm học sinh / SV", href: "/products?category=MOUSE&maxPrice=1500000" },
        ],
      },
      {
        heading: "Theo Mức Giá",
        links: [
          { label: "Dưới 1.5 triệu", href: "/products?category=MOUSE&maxPrice=1500000" },
          { label: "Từ 1.5 – 3 triệu", href: "/products?category=MOUSE&minPrice=1500000&maxPrice=3000000" },
          { label: "Trên 3 triệu", href: "/products?category=MOUSE&minPrice=3000000" },
        ],
      },
      {
        heading: "Tiện Ích",
        links: [
          { label: "Bán chạy nhất", href: "/products?category=MOUSE&sort=featured" },
          { label: "Giảm giá nhiều nhất", href: "/products?category=MOUSE&sort=discount" },
        ],
      },
    ],
  },
];

interface MiniProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  originalPrice: number;
  imageUrl: string;
}

type HoverKey = CategoryCode | "BUILD_PC" | null;

const PRESET_CARDS = [
  {
    name: "Văn phòng ~13tr",
    desc: "Core i5-14400F · 16GB DDR4 · SSD 500GB",
    badge: "OFFICE",
  },
  {
    name: "Gaming 1080p ~23tr",
    desc: "i5-14600K · RTX 4060 · 32GB RAM",
    badge: "GAMING",
  },
  {
    name: "Đồ họa 2K ~40tr",
    desc: "i7-14700K · RTX 4070 Super · AIO 360",
    badge: "CREATOR",
  },
  {
    name: "Hi-End 4K ~77tr",
    desc: "Ryzen 7 7800X3D · RTX 5080 · 64GB DDR5",
    badge: "HI-END",
  },
];

export function HeroCategoryMenu({ children }: { children: React.ReactNode }) {
  const [activeKey, setActiveKey] = useState<HoverKey>(null);
  const [cache, setCache] = useState<Partial<Record<CategoryCode, MiniProduct[]>>>({});
  const [loadingCode, setLoadingCode] = useState<CategoryCode | null>(null);
  const inFlightRef = useRef<Set<CategoryCode>>(new Set());
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelClose = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleClose = useCallback(() => {
    cancelClose();
    closeTimerRef.current = setTimeout(() => {
      setActiveKey(null);
    }, 110);
  }, [cancelClose]);

  const fetchCategoryPreview = useCallback(
    (code: CategoryCode) => {
      if (cache[code] || inFlightRef.current.has(code)) return;
      inFlightRef.current.add(code);
      setLoadingCode(code);
      fetch(`/api/products?category=${code}&limit=4&sort=featured`)
        .then(async (res) => {
          if (!res.ok) return;
          const json = (await res.json()) as {
            success: boolean;
            data?: { items?: MiniProduct[] };
          };
          if (json.success && json.data?.items) {
            setCache((prev) => ({ ...prev, [code]: json.data!.items! }));
          }
        })
        .catch(() => {
          // silently ignore preview errors
        })
        .finally(() => {
          inFlightRef.current.delete(code);
          setLoadingCode((prev) => (prev === code ? null : prev));
        });
    },
    [cache],
  );

  function handleEnter(key: HoverKey) {
    cancelClose();
    setActiveKey(key);
    if (key && key !== "BUILD_PC") {
      fetchCategoryPreview(key);
    }
  }

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  const activeConfig =
    activeKey && activeKey !== "BUILD_PC"
      ? FLYOUT_CONFIGS.find((c) => c.code === activeKey) ?? null
      : null;

  const previewItems = activeConfig ? (cache[activeConfig.code] ?? []) : [];

  return (
    <section
      aria-label="Banner nổi bật và danh mục nhanh"
      className="relative grid gap-3 lg:h-[476px] lg:grid-cols-[248px_minmax(0,1fr)_300px] xl:h-[488px] xl:grid-cols-[260px_minmax(0,1fr)_340px]"
      onMouseLeave={scheduleClose}
    >
      {/* Minimalist White Left Category Sidebar (Hoàng Hà PC / HACOM style) */}
      <aside className="hidden h-full min-h-0 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white py-1.5 shadow-2xs lg:flex lg:flex-col">
        <ul className="flex-1 space-y-0.5 px-1.5">
          {FLYOUT_CONFIGS.map((item) => {
            const isActive = activeKey === item.code;
            return (
              <li
                key={item.code}
                onMouseEnter={() => handleEnter(item.code)}
              >
                <a
                  href={`#cat-${item.code.toLowerCase()}`}
                  onFocus={() => handleEnter(item.code)}
                  onClick={() => setActiveKey(null)}
                  className={`flex items-center justify-between rounded-lg px-2.5 py-[7.5px] text-[13px] font-medium transition-colors duration-100 ${
                    isActive
                      ? "bg-[#E11D48] text-white"
                      : "text-[#1E293B] hover:bg-[#E11D48] hover:text-white"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <CategoryIcon
                      code={item.code}
                      className={`h-[17px] w-[17px] shrink-0 stroke-[1.6] ${
                        isActive ? "text-white" : "text-slate-600"
                      }`}
                    />
                    <span className="truncate">{item.menuLabel}</span>
                  </span>
                  <ChevronRight
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isActive ? "text-white" : "text-slate-400"
                    }`}
                  />
                </a>
              </li>
            );
          })}
        </ul>

        <div className="mx-2.5 my-1 h-px bg-slate-100" />

        {/* Clean minimal action rows matching the same understated aesthetic */}
        <ul className="space-y-0.5 px-1.5">
          <li onMouseEnter={() => handleEnter("BUILD_PC")}>
            <Link
              href="/build-pc"
              onFocus={() => handleEnter("BUILD_PC")}
              onClick={() => setActiveKey(null)}
              className={`flex items-center justify-between rounded-lg px-2.5 py-[7.5px] text-[13px] font-medium transition-colors duration-100 ${
                activeKey === "BUILD_PC"
                  ? "bg-[#E11D48] text-white"
                  : "text-[#1E293B] hover:bg-[#E11D48] hover:text-white"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Wrench
                  className={`h-[17px] w-[17px] shrink-0 stroke-[1.6] ${
                    activeKey === "BUILD_PC" ? "text-white" : "text-[#E11D48]"
                  }`}
                />
                <span className="truncate">Xây dựng Cấu hình PC</span>
              </span>
              <ChevronRight
                className={`h-3.5 w-3.5 shrink-0 ${
                  activeKey === "BUILD_PC" ? "text-white" : "text-slate-400"
                }`}
              />
            </Link>
          </li>
          <li onMouseEnter={() => handleEnter(null)}>
            <Link
              href="/verify-document"
              className="flex items-center justify-between rounded-lg px-2.5 py-[7.5px] text-[13px] font-medium text-[#1E293B] transition-colors duration-100 hover:bg-slate-100"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <ShieldCheck className="h-[17px] w-[17px] shrink-0 stroke-[1.6] text-slate-600" />
                <span className="truncate">Xác thực Báo giá PDF</span>
              </span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            </Link>
          </li>
        </ul>
      </aside>

      {/* Main Hero Banner + Right Promo Stack (rendered from Server Component) */}
      {children}

      {/* HACOM-style Full-Height Hover Flyout Mega Tab */}
      {(activeConfig || activeKey === "BUILD_PC") && (
        <div
          onMouseEnter={cancelClose}
          onMouseLeave={scheduleClose}
          className="animate-flyout absolute top-0 bottom-0 left-[256px] right-0 z-30 hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl lg:flex lg:flex-col xl:left-[268px]"
        >
          {activeConfig ? (
            <>
              {/* Top columns + brand rail */}
              <div className="flex min-h-0 flex-1">
                <div className="flex-1 overflow-y-auto p-5">
                  <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <div>
                      <h3 className="text-sm font-bold text-[#0F172A]">
                        {CATEGORY_META[activeConfig.code].label}
                      </h3>
                      <p className="text-[11.5px] text-slate-500">
                        {activeConfig.featuredHint}
                      </p>
                    </div>
                    <Link
                      href={`/products?category=${activeConfig.code}`}
                      onClick={() => setActiveKey(null)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#E11D48] transition-colors hover:bg-rose-50"
                    >
                      Xem tất cả
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  <div className="grid grid-cols-2 gap-x-6 gap-y-4 xl:grid-cols-4">
                    {activeConfig.columns.map((col) => (
                      <div key={col.heading}>
                        <p className="mb-2 text-[12.5px] font-semibold text-[#E11D48]">
                          {col.heading}
                        </p>
                        <ul className="space-y-1.5">
                          {col.links.map((lnk) => (
                            <li key={lnk.label}>
                              <Link
                                href={lnk.href}
                                onClick={() => setActiveKey(null)}
                                className="block text-[12.5px] text-slate-700 transition-all hover:translate-x-0.5 hover:text-[#E11D48]"
                              >
                                {lnk.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right Brand Tiles Rail */}
                <div className="w-40 shrink-0 border-l border-slate-100 bg-slate-50/50 p-4 xl:w-48">
                  <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Thương hiệu
                  </p>
                  <div className="grid grid-cols-1 gap-1.5">
                    {activeConfig.brands.map((brand) => (
                      <Link
                        key={brand}
                        href={`/products?category=${activeConfig.code}&brand=${encodeURIComponent(brand)}`}
                        onClick={() => setActiveKey(null)}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-center text-[12px] font-semibold text-slate-800 transition-all hover:border-[#E11D48] hover:text-[#E11D48]"
                      >
                        {brand}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bottom Featured Products Strip (Live from MySQL, cached per category) */}
              <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Sản phẩm nổi bật
                  </span>
                  <a
                    href={`#cat-${activeConfig.code.toLowerCase()}`}
                    onClick={() => setActiveKey(null)}
                    className="text-[11.5px] font-semibold text-slate-600 hover:text-[#E11D48]"
                  >
                    Cuộn xuống xem toàn bộ →
                  </a>
                </div>
                <div className="grid grid-cols-4 gap-2.5">
                  {previewItems.length > 0 ? (
                    previewItems.slice(0, 4).map((prod) => (
                      <Link
                        key={prod.id}
                        href={`/products/${prod.slug}`}
                        onClick={() => setActiveKey(null)}
                        className="group flex items-center gap-2.5 rounded-lg border border-slate-200/80 bg-white p-2 transition-all hover:border-rose-300 hover:shadow-xs"
                      >
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-md bg-slate-100">
                          <ProductImage
                            src={prod.imageUrl}
                            alt={prod.name}
                            categoryCode={activeConfig.code}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="line-clamp-2 text-[11px] font-medium leading-tight text-slate-800 group-hover:text-[#E11D48]">
                            {prod.name}
                          </p>
                          <p className="mt-0.5 text-[11.5px] font-bold tabular-nums text-[#E11D48]">
                            {formatVnd(prod.price)}
                          </p>
                        </div>
                      </Link>
                    ))
                  ) : (
                    Array.from({ length: 4 }).map((_, i) => (
                      <div
                        key={i}
                        className={`flex h-16 items-center gap-2.5 rounded-lg border border-slate-200/60 bg-white p-2 ${
                          loadingCode === activeConfig.code ? "animate-pulse" : ""
                        }`}
                      >
                        <div className="h-12 w-12 shrink-0 rounded-md bg-slate-100" />
                        <div className="flex-1 space-y-1.5">
                          <div className="h-2.5 w-full rounded bg-slate-100" />
                          <div className="h-2.5 w-2/3 rounded bg-slate-100" />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          ) : (
            /* Build PC Mega Flyout */
            <div className="flex h-full flex-col justify-between p-6">
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="flex items-center gap-2 text-base font-bold text-[#0F172A]">
                      <Sparkles className="h-4 w-4 text-[#E11D48]" />
                      Công cụ Xây dựng Cấu hình PC Tự động
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Tự động kiểm tra 4 quy tắc phần cứng: Socket · Chuẩn RAM/Khe RAM · Kích cỡ Main/Case · Công suất PSU
                    </p>
                  </div>
                  <Link
                    href="/build-pc"
                    onClick={() => setActiveKey(null)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#E11D48] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#BE123C]"
                  >
                    Mở công cụ Build PC
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
                  {PRESET_CARDS.map((p) => (
                    <Link
                      key={p.name}
                      href="/build-pc"
                      onClick={() => setActiveKey(null)}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 transition-all hover:border-[#E11D48] hover:bg-white hover:shadow-sm"
                    >
                      <span className="inline-block rounded bg-slate-200/70 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                        {p.badge}
                      </span>
                      <p className="mt-2 text-sm font-bold text-[#0F172A]">{p.name}</p>
                      <p className="mt-1 text-xs text-slate-500">{p.desc}</p>
                    </Link>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600">
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="font-semibold text-[#0F172A]">8 linh kiện cốt lõi + 3 ngoại vi</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">Ghép đồng bộ cả màn hình, phím, chuột</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="font-semibold text-[#0F172A]">Xuất báo giá PDF ký số QR</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">SHA-256 + HMAC-SHA256 xác thực tức thì</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="font-semibold text-[#0F172A]">Chia sẻ link cấu hình PC</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">Gửi bạn bè hoặc thêm trọn bộ vào giỏ hàng</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
