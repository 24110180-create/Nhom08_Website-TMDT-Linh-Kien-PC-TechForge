import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import {
  ProductsCatalog,
  type CatalogItem,
} from "@/components/store/products-catalog";
import type { ManifestProduct } from "@/components/storefront/home-storefront";

export const metadata: Metadata = {
  title: "Danh mục Linh kiện PC | TechForge PC",
  description:
    "Tìm kiếm và lọc 75 SKU linh kiện PC thuộc 11 danh mục: CPU, Mainboard, RAM, VGA, SSD, PSU, Case, Tản nhiệt, Màn hình, Bàn phím, Chuột.",
};

const BRANDS_BY_CAT: Record<string, string[]> = {
  CPU: ["AMD", "Intel"],
  MAINBOARD: ["ASUS", "MSI", "Gigabyte"],
  RAM: ["Corsair", "G.Skill", "Kingston"],
  VGA: ["ASUS ROG", "MSI", "Gigabyte"],
  SSD: ["Samsung", "WD Black", "Kingston"],
  PSU: ["Corsair", "Season", "MSI"],
  CASE: ["Lian Li", "NZXT", "Fractal"],
  COOLER: ["Arctic", "DeepCool", "Noctua"],
  MONITOR: ["LG UltraGear", "ASUS TUF", "MSI"],
  KEYBOARD: ["Keychron", "Wooting", "Akko"],
  MOUSE: ["Logitech", "Razer", "Pulsar"],
};

const BASE_PRICE: Record<string, number> = {
  CPU: 8_990_000,
  MAINBOARD: 6_490_000,
  RAM: 3_890_000,
  VGA: 19_500_000,
  SSD: 2_790_000,
  PSU: 2_690_000,
  CASE: 2_190_000,
  COOLER: 2_490_000,
  MONITOR: 7_990_000,
  KEYBOARD: 2_290_000,
  MOUSE: 1_690_000,
};

const SPEC_HINT: Record<string, string> = {
  CPU: "Socket AM5/LGA1851 · Bảo hành 36T",
  MAINBOARD: "DDR5 · PCIe 5.0 · M.2 NVMe",
  RAM: "DDR5 · Dual Channel · XMP/EXPO",
  VGA: "GDDR7 · Ray Tracing · DLSS/FSR",
  SSD: "NVMe PCIe Gen4/5 · Tốc độ cao",
  PSU: "80 Plus Gold · Cáp Modular",
  CASE: "Mid Tower · Mesh Airflow · Kính cường lực",
  COOLER: "AIO / Dual Tower · PWM êm ái",
  MONITOR: "Tần số quét cao · Chuẩn màu IPS/OLED",
  KEYBOARD: "Hot-swap · Gasket Mount · USB-C",
  MOUSE: "Cảm biến quang học · Siêu nhẹ",
};

function loadCatalogFromManifest(): CatalogItem[] {
  try {
    const manifestPath = path.join(process.cwd(), "public", "images", "MANIFEST.json");
    const raw = fs.readFileSync(manifestPath, "utf8");
    const parsed = JSON.parse(raw) as { products?: ManifestProduct[] };
    const products = Array.isArray(parsed.products) ? parsed.products : [];

    return products.map((p) => {
      const cat = p.category.toUpperCase();
      const brands = BRANDS_BY_CAT[cat] ?? ["TechForge"];
      const brand = brands[(p.index - 1) % brands.length];
      const base = BASE_PRICE[cat] ?? 3_500_000;
      const price = base + ((p.index * 370_000) % 4_500_000);
      const promoPrice = p.index <= 8 ? Math.round(price * 0.88) : undefined;
      const sku = `TF-${cat.slice(0, 3)}-${String(p.index).padStart(2, "0")}`;
      const slug = `${cat.toLowerCase()}-sku-${String(p.index).padStart(2, "0")}`;

      return {
        index: p.index,
        slug,
        sku,
        name: `${brand} ${cat} Series ${String(p.index).padStart(2, "0")}`,
        brand,
        category: cat,
        price,
        promoPrice,
        stock: 6 + ((p.index * 3) % 24),
        rating: 4.6 + ((p.index % 4) * 0.1),
        image: p.file,
        specSummary: SPEC_HINT[cat] ?? "Chính hãng TechForge PC",
      };
    });
  } catch {
    return [];
  }
}

interface ProductsPageProps {
  searchParams: Promise<{
    category?: string;
    promo?: string;
    q?: string;
    sku?: string;
  }>;
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = await searchParams;
  const items = loadCatalogFromManifest();

  return (
    <ProductsCatalog
      items={items}
      initialCategory={params.category}
      initialPromo={params.promo}
      initialQuery={params.q}
      initialSku={params.sku}
    />
  );
}