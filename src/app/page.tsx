import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { Footer } from "@/components/layout/footer";
import { SystemStatusBar } from "@/components/layout/system-status-bar";
import {
  HomeStorefront,
  type ManifestProduct,
} from "@/components/storefront/home-storefront";

export const metadata: Metadata = {
  title: "TechForge PC — Linh kiện PC chính hãng & Build PC tương thích",
  description:
    "Nền tảng thương mại điện tử linh kiện máy tính TechForge PC: 11 danh mục, kiểm tra tương thích tự động, báo giá QR và thanh toán trực tuyến.",
};

function loadManifestProducts(): ManifestProduct[] {
  try {
    const manifestPath = path.join(
      process.cwd(),
      "public",
      "images",
      "MANIFEST.json"
    );
    const raw = fs.readFileSync(manifestPath, "utf8");
    const parsed = JSON.parse(raw) as { products?: ManifestProduct[] };
    return Array.isArray(parsed.products) ? parsed.products : [];
  } catch {
    return [];
  }
}

export default function HomePage() {
  const products = loadManifestProducts();

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1">
        <HomeStorefront products={products} />
      </main>
      <Footer />
      <SystemStatusBar />
    </div>
  );
}