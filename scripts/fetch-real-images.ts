import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";

const ROOT = process.cwd();
const PRODUCTS_DIR = path.join(ROOT, "public", "images", "products");
const BANNERS_DIR = path.join(ROOT, "public", "images", "banners");
const MANIFEST_PATH = path.join(ROOT, "public", "images", "MANIFEST.json");

const CATEGORIES = [
  "CPU",
  "MAINBOARD",
  "RAM",
  "VGA",
  "SSD",
  "PSU",
  "CASE",
  "COOLER",
  "MONITOR",
  "KEYBOARD",
  "MOUSE",
] as const;

const BANNERS = [
  "banner-hero.jpg",
  "banner-build-pc.jpg",
  "banner-flash-sale.jpg",
  "banner-campaign-gaming.jpg",
  "login-glass-bg.jpg",
  "register-glass-bg.jpg",
] as const;

function md5(buf: Buffer): string {
  return crypto.createHash("md5").update(buf).digest("hex");
}

function ensureDirs(): void {
  fs.mkdirSync(PRODUCTS_DIR, { recursive: true });
  fs.mkdirSync(BANNERS_DIR, { recursive: true });
}

async function buildUniquePlaceholder(
  index: number,
  label: string,
  width: number,
  height: number,
  quality: number
): Promise<Buffer> {
  const hue = (index * 47) % 360;
  const svg = Buffer.from(
    `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="hsl(${hue}, 24%, 14%)"/>
          <stop offset="100%" stop-color="hsl(${(hue + 35) % 360}, 32%, 26%)"/>
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#g)"/>
      <circle cx="${Math.round(width * 0.78)}" cy="${Math.round(height * 0.28)}" r="${Math.round(Math.min(width, height) * 0.22)}" fill="rgba(225,29,72,0.22)"/>
      <text x="48" y="${Math.round(height * 0.52)}" fill="#F8FAFC" font-family="Arial, sans-serif" font-size="36" font-weight="700">${label}</text>
      <text x="48" y="${Math.round(height * 0.62)}" fill="#CBD5E1" font-family="Arial, sans-serif" font-size="22">#${String(index).padStart(2, "0")} • TechForge PC</text>
    </svg>`
  );

  return sharp(svg)
    .resize(width, height, { fit: "cover" })
    .jpeg({ quality, mozjpeg: true })
    .toBuffer();
}

async function optimizeExistingIfNeeded(filePath: string, maxDim: number, quality: number): Promise<Buffer> {
  const raw = fs.readFileSync(filePath);
  const meta = await sharp(raw).metadata();
  const tooLarge = raw.length > 300 * 1024;
  const overDim = (meta.width ?? 0) > maxDim || (meta.height ?? 0) > maxDim;

  if (!tooLarge && !overDim && meta.format === "jpeg") {
    return raw;
  }
  return sharp(raw)
    .resize({ width: maxDim, height: maxDim, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality, mozjpeg: true })
    .toBuffer();
}

async function main(): Promise<void> {
  ensureDirs();

  const seenMd5 = new Set<string>();
  const productsManifest: Array<{
    index: number;
    category: string;
    file: string;
    md5: string;
    bytes: number;
  }> = [];

  for (let i = 1; i <= 75; i++) {
    const category = CATEGORIES[(i - 1) % CATEGORIES.length];
    const fileName = `sp-${String(i).padStart(2, "0")}-${category.toLowerCase()}.jpg`;
    const outPath = path.join(PRODUCTS_DIR, fileName);

    let buf: Buffer;
    if (fs.existsSync(outPath)) {
      buf = await optimizeExistingIfNeeded(outPath, 960, 82);
    } else {
      buf = await buildUniquePlaceholder(i, `${category} SKU-${i}`, 960, 960, 82);
    }

    let hash = md5(buf);
    let salt = 1;
    while (seenMd5.has(hash)) {
      buf = await buildUniquePlaceholder(i * 100 + salt, `${category} #${i}-${salt}`, 960, 960, 80);
      hash = md5(buf);
      salt++;
    }
    seenMd5.add(hash);

    fs.writeFileSync(outPath, buf);
    productsManifest.push({
      index: i,
      category,
      file: `/images/products/${fileName}`,
      md5: hash,
      bytes: buf.length,
    });
  }

  const bannersManifest: Array<{
    file: string;
    md5: string;
    bytes: number;
  }> = [];

  for (let i = 0; i < BANNERS.length; i++) {
    const name = BANNERS[i];
    const outPath = path.join(BANNERS_DIR, name);
    const isHero = name === "banner-hero.jpg";
    const width = isHero ? 1344 : 1440;
    const height = isHero ? 756 : 720;

    let buf: Buffer;
    if (fs.existsSync(outPath)) {
      buf = await optimizeExistingIfNeeded(outPath, 1440, isHero ? 78 : 82);
    } else {
      buf = await buildUniquePlaceholder(500 + i, name.replace(".jpg", ""), width, height, isHero ? 78 : 82);
    }

    fs.writeFileSync(outPath, buf);
    bannersManifest.push({
      file: `/images/banners/${name}`,
      md5: md5(buf),
      bytes: buf.length,
    });
  }

  const totalBytes =
    productsManifest.reduce((s, x) => s + x.bytes, 0) +
    bannersManifest.reduce((s, x) => s + x.bytes, 0);

  const manifest = {
    generatedAt: new Date().toISOString(),
    productCount: productsManifest.length,
    uniqueProductMd5: seenMd5.size,
    bannerCount: bannersManifest.length,
    totalBytes,
    totalMB: Number((totalBytes / (1024 * 1024)).toFixed(2)),
    products: productsManifest,
    banners: bannersManifest,
  };

  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2), "utf8");
  console.log(
    `Done: ${manifest.uniqueProductMd5}/${manifest.productCount} unique MD5, ${manifest.bannerCount} banners, ${manifest.totalMB} MB`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});