import type { CategoryCode } from "@/generated/prisma/client";
import type { ProductSpecsJson } from "@/lib/compatibility";

export interface CategoryMeta {
  code: CategoryCode;
  label: string;
  shortLabel: string;
  description: string;
  fallbackImg: string;
}

export const CATEGORY_META: Record<CategoryCode, CategoryMeta> = {
  CPU: {
    code: "CPU",
    label: "Vi xử lý (CPU)",
    shortLabel: "CPU",
    description: "Intel Core Gen 14, Core Ultra & AMD Ryzen 7000/9000",
    fallbackImg: "/images/products/cpu.jpg",
  },
  MAINBOARD: {
    code: "MAINBOARD",
    label: "Bo mạch chủ (Mainboard)",
    shortLabel: "Mainboard",
    description: "ASUS TUF/ROG, MSI, Gigabyte chipset B760/Z790/Z890/B650/X870",
    fallbackImg: "/images/products/mainboard.jpg",
  },
  RAM: {
    code: "RAM",
    label: "Bộ nhớ trong (RAM)",
    shortLabel: "RAM",
    description: "Kit 16GB/32GB DDR4 & DDR5 Bus cao 3200–6000MHz",
    fallbackImg: "/images/products/ram.jpg",
  },
  VGA: {
    code: "VGA",
    label: "Card đồ họa (VGA)",
    shortLabel: "VGA",
    description: "NVIDIA RTX 40/50 Series & AMD Radeon RX 7000 Series",
    fallbackImg: "/images/products/vga.jpg",
  },
  SSD: {
    code: "SSD",
    label: "Ổ cứng SSD NVMe",
    shortLabel: "SSD NVMe",
    description: "M.2 NVMe PCIe Gen 4.0 / Gen 5.0 tốc độ lên tới 7450MB/s",
    fallbackImg: "/images/products/ssd.jpg",
  },
  PSU: {
    code: "PSU",
    label: "Nguồn máy tính (PSU)",
    shortLabel: "Nguồn PSU",
    description: "550W–1000W chuẩn 80 Plus Bronze/Gold, ATX 3.0/3.1",
    fallbackImg: "/images/products/psu.jpg",
  },
  CASE: {
    code: "CASE",
    label: "Vỏ máy tính (Case)",
    shortLabel: "Case PC",
    description: "Mid-Tower mặt lưới thoáng khí & bể cá 2 mặt kính cường lực",
    fallbackImg: "/images/products/case.jpg",
  },
  COOLER: {
    code: "COOLER",
    label: "Tản nhiệt CPU (Cooler)",
    shortLabel: "Tản nhiệt",
    description: "Tản khí tháp đôi & Tản nước AIO 240/360mm",
    fallbackImg: "/images/products/cooler.jpg",
  },
  MONITOR: {
    code: "MONITOR",
    label: "Màn hình Gaming",
    shortLabel: "Màn hình",
    description: "24\"/27\" IPS 144Hz–240Hz chuẩn màu đồ họa & eSports",
    fallbackImg: "/images/products/monitor.jpg",
  },
  KEYBOARD: {
    code: "KEYBOARD",
    label: "Bàn phím cơ",
    shortLabel: "Bàn phím",
    description: "Keychron, Akko, Logitech G, Razer không dây & có dây",
    fallbackImg: "/images/products/keyboard.jpg",
  },
  MOUSE: {
    code: "MOUSE",
    label: "Chuột Gaming",
    shortLabel: "Chuột",
    description: "Chuột siêu nhẹ cảm biến quang học chính xác cao",
    fallbackImg: "/images/products/mouse-wireless.jpg",
  },
};

export const SPEC_LABELS_VI: Record<string, string> = {
  socket: "Socket hỗ trợ",
  cores: "Nhân / Luồng",
  boostClock: "Xung nhịp Boost",
  tdp: "Mức tiêu thụ điện (TDP)",
  ramSupport: "Chuẩn RAM hỗ trợ",
  chipset: "Chipset",
  ramType: "Chuẩn RAM",
  ramSlots: "Số khe RAM",
  formFactor: "Kích thước bo mạch",
  m2Slots: "Số khe M.2 NVMe",
  capacity: "Dung lượng",
  sticks: "Số lượng thanh",
  bus: "Tốc độ Bus",
  cas: "Độ trễ (CAS)",
  vram: "Bộ nhớ VRAM",
  recommendedPsu: "Nguồn khuyến nghị",
  lengthMm: "Chiều dài thẻ",
  interface: "Chuẩn giao tiếp",
  readSpeed: "Tốc độ đọc tối đa",
  wattage: "Công suất thực",
  efficiency: "Chuẩn hiệu suất",
  standard: "Tiêu chuẩn nguồn",
  modular: "Kiểu dây nguồn",
  supportedFormFactors: "Hỗ trợ Mainboard",
  style: "Kiểu dáng thiết kế",
  maxGpuMm: "Hỗ trợ VGA tối đa",
  type: "Loại tản nhiệt",
  supportedSockets: "Socket tương thích",
  tdpRating: "Khả năng tản TDP",
  size: "Kích thước / Layout",
  refreshRate: "Tần số quét",
  panel: "Tấm nền màn hình",
  switchType: "Loại Switch",
  dpi: "Độ nhạy DPI",
  connection: "Kết nối",
};

export function formatSpecRows(specs: ProductSpecsJson): Array<{ key: string; label: string; value: string }> {
  const rows: Array<{ key: string; label: string; value: string }> = [];
  for (const [key, raw] of Object.entries(specs)) {
    if (raw === undefined || raw === null || raw === "") continue;
    const label = SPEC_LABELS_VI[key] ?? key;
    let value: string;
    if (Array.isArray(raw)) {
      value = raw.join(", ");
    } else if (key === "tdp" || key === "recommendedPsu" || key === "wattage" || key === "tdpRating") {
      value = `${raw}W`;
    } else if (key === "lengthMm" || key === "maxGpuMm") {
      value = `${raw} mm`;
    } else if (key === "ramSlots" || key === "m2Slots") {
      value = `${raw} khe`;
    } else if (key === "sticks") {
      value = `${raw} thanh`;
    } else {
      value = String(raw);
    }
    rows.push({ key, label, value });
  }
  return rows;
}

export function calcDiscountPercent(price: number, originalPrice: number): number {
  if (originalPrice <= price || originalPrice <= 0) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}
