import type { CategoryCode, TargetSegment } from "@/generated/prisma/enums";
import {
  checkPcCompatibility,
  type CompatibilityResult,
  type PcBuildComponentInput,
  type PcComponentSpec,
} from "@/lib/compatibility";
import prisma from "@/lib/prisma";

export interface CatalogProductForBuild {
  id: string;
  sku: string;
  name: string;
  slug: string;
  brand: string;
  imageUrl: string | null;
  salePrice: number;
  stockQty: number;
  ratingAvg: number;
  categoryCode: CategoryCode;
  spec: PcComponentSpec | null;
}

export interface AutoBuildRequest {
  budget: number;
  segment?: TargetSegment;
  priorities?: string[];
}

export interface AutoBuildSelectedItem {
  slotRole: CategoryCode;
  quantity: number;
  product: CatalogProductForBuild;
}

export interface AutoBuildResult {
  items: AutoBuildSelectedItem[];
  compatibility: CompatibilityResult;
  totalPrice: number;
  budget: number;
  withinBudget: boolean;
  targetSegment: TargetSegment;
  notes: string[];
}

const FORM_FACTOR_ORDER: Record<string, number> = {
  ITX: 1,
  "MINI-ITX": 1,
  MATX: 2,
  "MICRO-ATX": 2,
  ATX: 3,
  EATX: 4,
  "E-ATX": 4,
};

function norm(val?: string | null): string {
  return (val ?? "").trim().toUpperCase();
}

function getPreferredAllocations(
  segment: TargetSegment,
  priorities: string[],
): Record<CategoryCode, number> {
  const base: Record<CategoryCode, number> =
    segment === "WORKSTATION"
      ? {
          CPU: 0.23,
          MAINBOARD: 0.13,
          RAM: 0.14,
          VGA: 0.27,
          SSD: 0.08,
          PSU: 0.06,
          CASE: 0.05,
          COOLER: 0.04,
        }
      : segment === "OFFICE"
        ? {
            CPU: 0.22,
            MAINBOARD: 0.18,
            RAM: 0.10,
            VGA: 0.16,
            SSD: 0.11,
            PSU: 0.09,
            CASE: 0.08,
            COOLER: 0.06,
          }
        : {
            // GAMING
            CPU: 0.18,
            MAINBOARD: 0.12,
            RAM: 0.08,
            VGA: 0.39,
            SSD: 0.07,
            PSU: 0.06,
            CASE: 0.05,
            COOLER: 0.05,
          };

  const joined = priorities.join(" ").toLowerCase();
  if (joined.includes("psu") || joined.includes("nguồn")) {
    base.PSU += 0.03;
    base.CASE -= 0.015;
    base.SSD -= 0.015;
  }
  if (joined.includes("gpu") || joined.includes("vga") || joined.includes("đồ họa")) {
    base.VGA += 0.04;
    base.CPU -= 0.02;
    base.CASE -= 0.02;
  }
  if (joined.includes("cpu") || joined.includes("render")) {
    base.CPU += 0.04;
    base.RAM += 0.02;
    base.VGA -= 0.06;
  }
  if (joined.includes("ram")) {
    base.RAM += 0.04;
    base.VGA -= 0.04;
  }

  return base;
}

function closestToTarget(
  candidates: CatalogProductForBuild[],
  targetPrice: number,
  maxPrice?: number,
): CatalogProductForBuild | undefined {
  const filtered =
    maxPrice !== undefined
      ? candidates.filter((c) => c.salePrice <= maxPrice)
      : candidates;
  const pool = filtered.length > 0 ? filtered : candidates;
  if (pool.length === 0) return undefined;

  return [...pool].sort((a, b) => {
    const da = Math.abs(a.salePrice - targetPrice);
    const db = Math.abs(b.salePrice - targetPrice);
    if (da !== db) return da - db;
    return b.ratingAvg - a.ratingAvg;
  })[0];
}

export async function loadCatalogProductsForBuild(): Promise<CatalogProductForBuild[]> {
  const rows = await prisma.product.findMany({
    where: { isActive: true, stockQty: { gt: 0 } },
    include: { category: true, spec: true },
    orderBy: { salePrice: "asc" },
  });

  return rows.map((row) => ({
    id: row.id,
    sku: row.sku,
    name: row.name,
    slug: row.slug,
    brand: row.brand,
    imageUrl: row.imageUrl,
    salePrice: Number(row.salePrice),
    stockQty: row.stockQty,
    ratingAvg: row.ratingAvg,
    categoryCode: row.category.code,
    spec: row.spec
      ? {
          socket: row.spec.socket,
          ramType: row.spec.ramType,
          ramSlots: row.spec.ramSlots,
          maxRamGb: row.spec.maxRamGb,
          ramCapacityGb: row.spec.ramCapacityGb,
          tdpWatt: row.spec.tdpWatt,
          psuWattage: row.spec.psuWattage,
          formFactor: row.spec.formFactor,
          vgaLengthMm: row.spec.vgaLengthMm,
          caseMaxVgaMm: row.spec.caseMaxVgaMm,
          specJson: (row.spec.specJson as Record<string, unknown> | null) ?? null,
        }
      : null,
  }));
}

function tryBuildCombo(params: {
  cpu: CatalogProductForBuild;
  mb: CatalogProductForBuild;
  byCat: Record<CategoryCode, CatalogProductForBuild[]>;
  budget: number;
  alloc: Record<CategoryCode, number>;
  psuHeadroomFactor: number;
  wantHighRam: boolean;
}): { items: AutoBuildSelectedItem[]; totalPrice: number; compatibility: CompatibilityResult } | null {
  const { cpu, mb, byCat, budget, alloc, psuHeadroomFactor, wantHighRam } = params;

  const mbRamType = norm(mb.spec?.ramType);
  const mbRamSlots = mb.spec?.ramSlots ?? 2;
  const mbMaxRamGb = mb.spec?.maxRamGb ?? 64;
  const mbFormRank = FORM_FACTOR_ORDER[norm(mb.spec?.formFactor)] ?? 2;

  const ramCandidates = byCat.RAM.filter((r) => {
    if (mbRamType && norm(r.spec?.ramType) !== mbRamType) return false;
    const modules =
      typeof r.spec?.specJson?.modulesCount === "number"
        ? r.spec.specJson.modulesCount
        : 1;
    const cap = r.spec?.ramCapacityGb ?? 0;
    return modules <= mbRamSlots && cap <= mbMaxRamGb;
  });
  if (ramCandidates.length === 0) return null;

  const ramTarget = wantHighRam
    ? Math.max(alloc.RAM * budget, 2000000)
    : alloc.RAM * budget;
  const ram = closestToTarget(ramCandidates, ramTarget);
  if (!ram) return null;

  // Estimate remaining budget for VGA + SSD + PSU + CASE + COOLER
  const coreCost = cpu.salePrice + mb.salePrice + ram.salePrice;
  const remainingBudget = Math.max(budget - coreCost, 0);

  const vgaShare = alloc.VGA / (alloc.VGA + alloc.SSD + alloc.PSU + alloc.CASE + alloc.COOLER);
  const vgaTarget = remainingBudget * vgaShare;
  const vga = closestToTarget(
    byCat.VGA,
    vgaTarget,
    Math.max(remainingBudget * 0.65, byCat.VGA[0]?.salePrice ?? 0),
  );

  const ssd = closestToTarget(byCat.SSD, budget * alloc.SSD);
  const cooler = closestToTarget(byCat.COOLER, budget * alloc.COOLER);

  const cpuTdp = cpu.spec?.tdpWatt ?? 65;
  const vgaTdp = vga?.spec?.tdpWatt ?? 0;
  const requiredPsu = Math.ceil(psuHeadroomFactor * (cpuTdp + vgaTdp + 100));

  const psuCandidates = byCat.PSU.filter(
    (p) => (p.spec?.psuWattage ?? 0) >= requiredPsu,
  );
  const psu =
    closestToTarget(psuCandidates, budget * alloc.PSU) ??
    byCat.PSU[byCat.PSU.length - 1];
  if (!psu) return null;

  const vgaLen = vga?.spec?.vgaLengthMm ?? 0;
  const caseCandidates = byCat.CASE.filter((c) => {
    const caseRank = FORM_FACTOR_ORDER[norm(c.spec?.formFactor)] ?? 3;
    const maxVga = c.spec?.caseMaxVgaMm ?? 400;
    return caseRank >= mbFormRank && maxVga >= vgaLen;
  });
  const pcCase = closestToTarget(caseCandidates, budget * alloc.CASE);
  if (!pcCase) return null;

  const items: AutoBuildSelectedItem[] = [
    { slotRole: "CPU", quantity: 1, product: cpu },
    { slotRole: "MAINBOARD", quantity: 1, product: mb },
    { slotRole: "RAM", quantity: 1, product: ram },
    ...(vga ? [{ slotRole: "VGA" as CategoryCode, quantity: 1, product: vga }] : []),
    ...(ssd ? [{ slotRole: "SSD" as CategoryCode, quantity: 1, product: ssd }] : []),
    { slotRole: "PSU", quantity: 1, product: psu },
    { slotRole: "CASE", quantity: 1, product: pcCase },
    ...(cooler ? [{ slotRole: "COOLER" as CategoryCode, quantity: 1, product: cooler }] : []),
  ];

  const compatInput: PcBuildComponentInput[] = items.map((item) => ({
    slotRole: item.slotRole,
    quantity: item.quantity,
    name: item.product.name,
    salePrice: item.product.salePrice,
    spec: item.product.spec,
  }));

  const compatibility = checkPcCompatibility(compatInput);
  if (!compatibility.isCompatible) return null;

  const totalPrice = items.reduce(
    (sum, item) => sum + item.product.salePrice * item.quantity,
    0,
  );

  return { items, totalPrice, compatibility };
}

/**
 * Automatically builds a 100% compatible PC configuration from real PostgreSQL products
 * tailored to a target budget, segment (GAMING/WORKSTATION/OFFICE), and user priorities.
 */
export async function autoBuildByBudget(
  request: AutoBuildRequest,
  preloadedProducts?: CatalogProductForBuild[],
): Promise<AutoBuildResult> {
  const budget = Math.max(8_000_000, Math.round(request.budget));
  const segment: TargetSegment =
    request.segment ?? (budget >= 38_000_000 ? "WORKSTATION" : budget >= 15_000_000 ? "GAMING" : "OFFICE");
  const priorities = request.priorities ?? [];
  const joinedPriorities = priorities.join(" ").toLowerCase();

  const prioritizePsuHeadroom =
    joinedPriorities.includes("psu") ||
    joinedPriorities.includes("nguồn") ||
    joinedPriorities.includes("dư tải");
  const psuHeadroomFactor = prioritizePsuHeadroom ? 1.45 : 1.25;
  const wantHighRam =
    segment === "WORKSTATION" ||
    joinedPriorities.includes("ram") ||
    joinedPriorities.includes("đồ họa");

  const products = preloadedProducts ?? (await loadCatalogProductsForBuild());
  const byCat: Record<CategoryCode, CatalogProductForBuild[]> = {
    CPU: [],
    MAINBOARD: [],
    RAM: [],
    VGA: [],
    SSD: [],
    PSU: [],
    CASE: [],
    COOLER: [],
  };

  for (const p of products) {
    byCat[p.categoryCode].push(p);
  }

  const alloc = getPreferredAllocations(segment, priorities);

  const candidates: Array<{
    items: AutoBuildSelectedItem[];
    totalPrice: number;
    compatibility: CompatibilityResult;
    score: number;
  }> = [];

  for (const cpu of byCat.CPU) {
    const cpuSocket = norm(cpu.spec?.socket);
    const matchingBoards = byCat.MAINBOARD.filter(
      (mb) => norm(mb.spec?.socket) === cpuSocket,
    );

    for (const mb of matchingBoards) {
      const built = tryBuildCombo({
        cpu,
        mb,
        byCat,
        budget,
        alloc,
        psuHeadroomFactor,
        wantHighRam,
      });

      if (!built) continue;

      const diffRatio = Math.abs(built.totalPrice - budget) / budget;
      const underBudgetBonus = built.totalPrice <= budget ? 0.35 : -0.5;
      const segmentBonus = built.compatibility.targetSegment === segment ? 0.25 : 0;
      const score = underBudgetBonus + segmentBonus - diffRatio;

      candidates.push({ ...built, score });
    }
  }

  if (candidates.length === 0) {
    throw new Error("Không tìm thấy tổ hợp linh kiện tương thích trong kho.");
  }

  candidates.sort((a, b) => b.score - a.score);
  const best = candidates[0];
  const withinBudget = best.totalPrice <= budget;

  const notes: string[] = [];
  if (prioritizePsuHeadroom) {
    notes.push("Đã ưu tiên công suất nguồn dư tải tối thiểu 1.45× tổng TDP hệ thống.");
  }
  if (!withinBudget) {
    notes.push(
      "Ngân sách yêu cầu thấp hơn mức tối thiểu của linh kiện hiện có; hệ thống đã chọn cấu hình tương thích tiết kiệm nhất.",
    );
  }

  return {
    items: best.items,
    compatibility: best.compatibility,
    totalPrice: best.totalPrice,
    budget,
    withinBudget,
    targetSegment: best.compatibility.targetSegment,
    notes,
  };
}
