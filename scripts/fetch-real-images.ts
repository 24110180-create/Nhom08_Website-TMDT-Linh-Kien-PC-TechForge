import fs from "node:fs";
import path from "node:path";

interface ImageSpec {
  target: string; // relative to public/images/
  queries: string[];
  fallbackLocal?: string;
}

const IMAGE_SPECS: ImageSpec[] = [
  // --- CPU (4) ---
  { target: "products/cpu-intel.jpg", queries: ["Intel Core CPU", "Intel processor"], fallbackLocal: "products/cpu.jpg" },
  { target: "products/cpu-amd.jpg", queries: ["AMD Ryzen CPU", "AMD processor"], fallbackLocal: "products/cpu.jpg" },
  { target: "products/cpu-ryzen-x3d.jpg", queries: ["AMD CPU socket", "Ryzen processor", "microprocessor silicon"], fallbackLocal: "products/cpu.jpg" },
  { target: "products/cpu-ultra.jpg", queries: ["Intel i7 CPU", "LGA CPU socket", "desktop processor"], fallbackLocal: "products/cpu.jpg" },

  // --- MAINBOARD (4) ---
  { target: "products/main-asus.jpg", queries: ["ASUS motherboard", "ATX motherboard"], fallbackLocal: "products/mainboard.jpg" },
  { target: "products/main-msi.jpg", queries: ["MSI motherboard", "PC motherboard"], fallbackLocal: "products/mainboard.jpg" },
  { target: "products/main-gigabyte.jpg", queries: ["Gigabyte motherboard", "gaming motherboard"], fallbackLocal: "products/mainboard.jpg" },
  { target: "products/main-b650.jpg", queries: ["computer motherboard", "motherboard DDR4 DDR5"], fallbackLocal: "products/mainboard.jpg" },

  // --- RAM (3) ---
  { target: "products/ram-rgb.jpg", queries: ["RAM module desktop", "DDR4 RAM", "computer memory DIMM"], fallbackLocal: "products/ram.jpg" },
  { target: "products/ram-ddr4.jpg", queries: ["DDR4 SDRAM", "memory module computer"], fallbackLocal: "products/ram.jpg" },
  { target: "products/ram-ddr5.jpg", queries: ["DDR5 RAM", "DDR5 memory"], fallbackLocal: "products/ram.jpg" },

  // --- VGA (4) ---
  { target: "products/vga-rtx.jpg", queries: ["GeForce RTX", "Nvidia graphics card"], fallbackLocal: "products/vga.jpg" },
  { target: "products/vga-rtx-pro.jpg", queries: ["graphics card fan", "RTX GPU"], fallbackLocal: "products/vga.jpg" },
  { target: "products/vga-amd.jpg", queries: ["Radeon graphics card", "AMD GPU"], fallbackLocal: "products/vga.jpg" },
  { target: "products/vga-white.jpg", queries: ["video card PCIe", "computer graphics card"], fallbackLocal: "products/vga.jpg" },

  // --- SSD (3) ---
  { target: "products/ssd-nvme.jpg", queries: ["NVMe SSD", "M.2 SSD"], fallbackLocal: "products/ssd.jpg" },
  { target: "products/ssd-samsung.jpg", queries: ["Samsung SSD", "solid state drive M.2"], fallbackLocal: "products/ssd.jpg" },
  { target: "products/ssd-wd.jpg", queries: ["M.2 solid state drive", "PCIe SSD"], fallbackLocal: "products/ssd.jpg" },

  // --- PSU (2) ---
  { target: "products/psu.jpg", queries: ["ATX power supply", "computer power supply"], fallbackLocal: "products/psu.jpg" },
  { target: "products/psu-modular.jpg", queries: ["power supply unit PC", "modular power supply"], fallbackLocal: "products/psu.jpg" },

  // --- CASE (3) ---
  { target: "products/case-pc.jpg", queries: ["computer case gaming", "PC tower"], fallbackLocal: "products/case.jpg" },
  { target: "products/case-mesh.jpg", queries: ["desktop computer case", "ATX tower case"], fallbackLocal: "products/case.jpg" },
  { target: "products/case-fishtank.jpg", queries: ["gaming PC RGB", "custom PC build"], fallbackLocal: "products/case.jpg" },

  // --- COOLER (2) ---
  { target: "products/cooler-air.jpg", queries: ["CPU cooler", "CPU heatsink fan"], fallbackLocal: "products/cooler.jpg" },
  { target: "products/cooler-aio.jpg", queries: ["water cooling PC", "computer liquid cooling"], fallbackLocal: "products/cooler.jpg" },

  // --- MONITOR (2) ---
  { target: "products/monitor.jpg", queries: ["computer monitor", "LCD monitor desk"], fallbackLocal: "banners/banner-hero.jpg" },
  { target: "products/monitor-ultragear.jpg", queries: ["widescreen monitor", "gaming monitor"], fallbackLocal: "banners/banner-hero.jpg" },

  // --- KEYBOARD (2) ---
  { target: "products/keyboard.jpg", queries: ["mechanical keyboard", "RGB keyboard"], fallbackLocal: "banners/banner-hero.jpg" },
  { target: "products/keyboard-custom.jpg", queries: ["computer keyboard keys", "gaming keyboard"], fallbackLocal: "banners/banner-hero.jpg" },

  // --- MOUSE (2) ---
  { target: "products/mouse.jpg", queries: ["computer mouse", "optical mouse"], fallbackLocal: "products/mouse-wireless.jpg" },
  { target: "products/mouse-wireless.jpg", queries: ["gaming mouse", "wireless mouse"], fallbackLocal: "products/mouse.jpg" },

  // --- BANNERS (4 Gaming Setup / Tech Desk) ---
  { target: "banners/banner-hero.jpg", queries: ["gaming setup", "dual monitor desk", "esports computer"], fallbackLocal: "products/vga.jpg" },
  { target: "banners/banner-build-pc.jpg", queries: ["custom PC interior", "computer hardware desk", "assembling computer"], fallbackLocal: "products/mainboard.jpg" },
  { target: "banners/banner-flash-sale.jpg", queries: ["LAN party computers", "RGB gaming PC", "gaming room"], fallbackLocal: "products/case.jpg" },
  { target: "banners/banner-campaign-gaming.jpg", queries: ["computer workstation desk", "multi monitor workstation"], fallbackLocal: "products/cooler.jpg" },
];

const USER_AGENT = "TechForgePC-StudentProject/1.0 (https://github.com/24110180-create)";
const IMAGES_ROOT = path.join(process.cwd(), "public", "images");
const MANIFEST_PATH = path.join(IMAGES_ROOT, "MANIFEST.json");

const usedUrls = new Set<string>();

interface ManifestItem {
  target: string;
  status: "downloaded" | "existing" | "fallback";
  bytes: number;
  source: string;
}

interface WikiPage {
  title?: string;
  imageinfo?: Array<{
    url?: string;
    thumburl?: string;
    mime?: string;
    width?: number;
    height?: number;
  }>;
}

function isValidImageBuffer(buf: Buffer): boolean {
  if (buf.byteLength < 8_000) return false;
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng =
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  const isWebp =
    buf.slice(0, 4).toString("ascii") === "RIFF" &&
    buf.slice(8, 12).toString("ascii") === "WEBP";
  return isJpeg || isPng || isWebp;
}

async function fetchWithRetry(url: string, attempts = 2): Promise<Response | null> {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "*/*",
        },
        signal: AbortSignal.timeout(15_000),
      });
      if (res.ok) return res;
      if (res.status === 429) {
        await new Promise((r) => setTimeout(r, 2500 * (i + 1)));
      }
    } catch {
      await new Promise((r) => setTimeout(r, 800));
    }
  }
  return null;
}

async function searchWikimediaCandidates(query: string): Promise<Array<{ title: string; url: string }>> {
  const apiUrl = new URL("https://commons.wikimedia.org/w/api.php");
  apiUrl.searchParams.set("action", "query");
  apiUrl.searchParams.set("generator", "search");
  apiUrl.searchParams.set("gsrnamespace", "6");
  apiUrl.searchParams.set("gsrlimit", "20");
  apiUrl.searchParams.set("gsrsearch", `${query} filetype:bitmap`);
  apiUrl.searchParams.set("prop", "imageinfo");
  apiUrl.searchParams.set("iiprop", "url|mime|size");
  apiUrl.searchParams.set("iiurlwidth", "900");
  apiUrl.searchParams.set("format", "json");

  const res = await fetchWithRetry(apiUrl.toString(), 2);
  if (!res) return [];

  const json = (await res.json()) as { query?: { pages?: Record<string, WikiPage> } };
  const pages = Object.values(json.query?.pages ?? {});
  const results: Array<{ title: string; url: string }> = [];

  for (const page of pages) {
    const info = page.imageinfo?.[0];
    const title = page.title ?? "";
    if (!info) continue;
    if (info.mime !== "image/jpeg" && info.mime !== "image/png") continue;
    if ((info.width ?? 0) < 400 || (info.height ?? 0) < 280) continue;

    const lower = title.toLowerCase();
    if (
      lower.includes("logo") ||
      lower.includes("diagram") ||
      lower.includes("schematic") ||
      lower.includes("icon") ||
      lower.includes("chart") ||
      lower.includes("screenshot") ||
      lower.includes("map")
    ) {
      continue;
    }

    const downloadUrl = info.url || info.thumburl;
    if (!downloadUrl || usedUrls.has(downloadUrl)) continue;
    results.push({ title, url: downloadUrl });
  }

  return results;
}

async function main() {
  fs.mkdirSync(path.join(IMAGES_ROOT, "products"), { recursive: true });
  fs.mkdirSync(path.join(IMAGES_ROOT, "banners"), { recursive: true });

  // Nạp lại danh sách ảnh đã tải thật trước đó để không tải lặp
  const prevDownloaded = new Map<string, ManifestItem>();
  if (fs.existsSync(MANIFEST_PATH)) {
    try {
      const prev = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8")) as {
        items?: ManifestItem[];
      };
      for (const item of prev.items ?? []) {
        if (item.status === "downloaded") {
          prevDownloaded.set(item.target, item);
          usedUrls.add(item.source);
        }
      }
    } catch {
      // ignore corrupted manifest
    }
  }

  const manifest: ManifestItem[] = [];

  for (const spec of IMAGE_SPECS) {
    const destPath = path.join(IMAGES_ROOT, spec.target);
    const cached = prevDownloaded.get(spec.target);
    if (cached && fs.existsSync(destPath)) {
      manifest.push({ ...cached, status: "existing" });
      console.log(`[EXISTING] ${spec.target} (${Math.round(cached.bytes / 1024)} KB)`);
      continue;
    }

    let gotReal = false;
    for (const query of spec.queries) {
      const candidates = await searchWikimediaCandidates(query);
      for (const candidate of candidates.slice(0, 6)) {
        const res = await fetchWithRetry(candidate.url, 2);
        if (!res) continue;
        const buf = Buffer.from(await res.arrayBuffer());
        if (!isValidImageBuffer(buf) || buf.byteLength > 4_500_000) continue;

        fs.writeFileSync(destPath, buf);
        usedUrls.add(candidate.url);
        manifest.push({
          target: spec.target,
          status: "downloaded",
          bytes: buf.byteLength,
          source: candidate.url,
        });
        console.log(`[DOWNLOADED] ${spec.target} (${Math.round(buf.byteLength / 1024)} KB)`);
        gotReal = true;
        break;
      }
      if (gotReal) break;
      await new Promise((r) => setTimeout(r, 450));
    }

    if (!gotReal && spec.fallbackLocal) {
      const fbPath = path.join(IMAGES_ROOT, spec.fallbackLocal);
      if (fs.existsSync(fbPath)) {
        const fbBuf = fs.readFileSync(fbPath);
        fs.writeFileSync(destPath, fbBuf);
        manifest.push({
          target: spec.target,
          status: "fallback",
          bytes: fbBuf.byteLength,
          source: `fallback:${spec.fallbackLocal}`,
        });
        console.log(`[FALLBACK] ${spec.target} (${Math.round(fbBuf.byteLength / 1024)} KB)`);
      }
    }

    await new Promise((r) => setTimeout(r, 550));
  }

  fs.writeFileSync(
    MANIFEST_PATH,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        totalAssets: manifest.length,
        downloaded: manifest.filter((m) => m.status === "downloaded").length,
        existing: manifest.filter((m) => m.status === "existing").length,
        fallback: manifest.filter((m) => m.status === "fallback").length,
        items: manifest,
      },
      null,
      2,
    ),
    "utf8",
  );

  const missing = IMAGE_SPECS.filter((s) => {
    const p = path.join(IMAGES_ROOT, s.target);
    return !fs.existsSync(p) || fs.statSync(p).size === 0;
  });
  if (missing.length > 0) {
    throw new Error(`Thiếu/rỗng ${missing.length} file ảnh: ${missing.map((m) => m.target).join(", ")}`);
  }

  console.log(`\nHoàn tất: ${manifest.length}/${IMAGE_SPECS.length} ảnh hợp lệ (>0KB) tại public/images/`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
