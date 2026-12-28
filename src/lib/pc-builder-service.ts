import type { CategoryCode } from "@/generated/prisma/client";
import {
  checkPcCompatibility,
  type CategorySlot,
  type TargetSegment,
} from "@/lib/compatibility";
import {
  productIncludeWithSpec,
  type ProductWithCategoryAndSpec,
  serializeProduct,
  toCompatibilityInput,
} from "@/lib/product-serializer";
import prisma from "@/lib/prisma";

function normalizeToken(value?: string | null): string | null {
  return value ? value.trim().toUpperCase() : null;
}

const BUDGET_WEIGHTS: Record<TargetSegment, Record<CategorySlot, number>> = {
  GAMING: {
    CPU: 0.21,
    MAINBOARD: 0.13,
    RAM: 0.08,
    VGA: 0.36,
    SSD: 0.07,
    PSU: 0.06,
    CASE: 0.05,
    COOLER: 0.04,
  },
  WORKSTATION: {
    CPU: 0.28,
    MAINBOARD: 0.14,
    RAM: 0.13,
    VGA: 0.25,
    SSD: 0.08,
    PSU: 0.06,
    CASE: 0.03,
    COOLER: 0.03,
  },
  OFFICE: {
    CPU: 0.29,
    MAINBOARD: 0.2,
    RAM: 0.14,
    VGA: 0.0,
    SSD: 0.14,
    PSU: 0.1,
    CASE: 0.08,
    COOLER: 0.05,
  },
};

function pickClosestWithinTarget(
  candidates: ProductWithCategoryAndSpec[],
  targetPrice: number,
): ProductWithCategoryAndSpec | null {
  if (candidates.length === 0) return null;
  const underOrEqual = candidates
    .filter((p) => Number(p.salePrice) <= targetPrice * 1.15)
    .sort((a, b) => Number(b.salePrice) - Number(a.salePrice));

  if (underOrEqual.length > 0) return underOrEqual[0];
  return [...candidates].sort((a, b) => Number(a.salePrice) - Number(b.salePrice))[0];
}

export interface AutoBuildResult {
  items: Array<{
    slotRole: CategoryCode;
    quantity: number;
    product: ReturnType<typeof serializeProduct>;
  }>;
  totalPrice: number;
  compatibility: ReturnType<typeof checkPcCompatibility>;
  advisorSource: "gemini" | "deterministic";
  reasoning: string;
}

async function tryGeminiPick(params: {
  budgetVnd: number;
  purpose: TargetSegment;
  preference?: string;
  catalog: ProductWithCategoryAndSpec[];
}): Promise<Partial<Record<CategoryCode, string>> | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const compactCatalog = params.catalog.slice(0, 80).map((p) => ({
    id: p.id,
    slot: p.category.code,
    name: p.name,
    price: Number(p.salePrice),
    socket: p.spec?.socket ?? null,
    ramType: p.spec?.ramType ?? null,
    tdp: p.spec?.tdpWatt ?? null,
    psu: p.spec?.psuWattage ?? null,
  }));

  const prompt = [
    "Bạn là chuyên gia tư vấn PC TechForge.",
    `Hãy chọn đúng 1 product id cho mỗi slot (CPU, MAINBOARD, RAM, VGA, SSD, PSU, CASE, COOLER) phù hợp ngân sách ${params.budgetVnd} VND, mục đích ${params.purpose}${params.preference ? `, ghi chú: ${params.preference}` : ""}.`,
    "Bắt buộc tương thích CPU.socket === MAINBOARD.socket và RAM.ramType === MAINBOARD.ramType và PSU đủ công suất.",
    "Chỉ trả về JSON object thuần dạng {\"CPU\":\"id\",\"MAINBOARD\":\"id\",...}, không giải thích thêm.",
    `Danh sách sản phẩm: ${JSON.stringify(compactCatalog)}`,
  ].join("\n");

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
        }),
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;
    return JSON.parse(rawText) as Partial<Record<CategoryCode, string>>;
  } catch {
    return null;
  }
}

/**
 * Thuật toán dựng cấu hình 8 linh kiện thật trong MySQL theo ngân sách & mục đích,
 * hỗ trợ Gemini API và tự fallback thuật toán tương thích deterministic.
 */
export async function buildRecommendedConfiguration(params: {
  budgetVnd: number;
  purpose: TargetSegment;
  preference?: string;
  useAi?: boolean;
}): Promise<AutoBuildResult> {
  const allProducts = await prisma.product.findMany({
    where: { isActive: true, stockQty: { gt: 0 } },
    include: productIncludeWithSpec,
    orderBy: { salePrice: "asc" },
  });

  const bySlot = new Map<CategoryCode, ProductWithCategoryAndSpec[]>();
  for (const p of allProducts) {
    const list = bySlot.get(p.category.code) ?? [];
    list.push(p);
    bySlot.set(p.category.code, list);
  }

  let advisorSource: "gemini" | "deterministic" = "deterministic";
  const selected = new Map<CategoryCode, ProductWithCategoryAndSpec>();

  if (params.useAi) {
    const geminiIds = await tryGeminiPick({
      budgetVnd: params.budgetVnd,
      purpose: params.purpose,
      preference: params.preference,
      catalog: allProducts,
    });
    if (geminiIds) {
      for (const [slot, id] of Object.entries(geminiIds) as Array<[CategoryCode, string]>) {
        const found = allProducts.find((p) => p.id === id && p.category.code === slot);
        if (found) selected.set(slot, found);
      }
      if (selected.size >= 5) {
        const check = checkPcCompatibility(
          Array.from(selected.entries()).map(([slotRole, p]) =>
            toCompatibilityInput(p, slotRole, 1),
          ),
        );
        if (check.isCompatible) {
          advisorSource = "gemini";
        } else {
          selected.clear();
        }
      } else {
        selected.clear();
      }
    }
  }

  if (selected.size === 0) {
    const weights = BUDGET_WEIGHTS[params.purpose];
    const cpus = bySlot.get("CPU") ?? [];
    const mainboards = bySlot.get("MAINBOARD") ?? [];
    const rams = bySlot.get("RAM") ?? [];
    const vgas = bySlot.get("VGA") ?? [];
    const ssds = bySlot.get("SSD") ?? [];
    const psus = bySlot.get("PSU") ?? [];
    const cases = bySlot.get("CASE") ?? [];
    const coolers = bySlot.get("COOLER") ?? [];

    const cpu = pickClosestWithinTarget(cpus, params.budgetVnd * weights.CPU);
    if (cpu) selected.set("CPU", cpu);

    const cpuSocket = normalizeToken(cpu?.spec?.socket);
    const compatMbs = cpuSocket
      ? mainboards.filter((m) => !m.spec?.socket || normalizeToken(m.spec.socket) === cpuSocket)
      : mainboards;
    const mb = pickClosestWithinTarget(
      compatMbs.length > 0 ? compatMbs : mainboards,
      params.budgetVnd * weights.MAINBOARD,
    );
    if (mb) selected.set("MAINBOARD", mb);

    const mbRamType = normalizeToken(mb?.spec?.ramType);
    const compatRams = mbRamType
      ? rams.filter((r) => !r.spec?.ramType || normalizeToken(r.spec.ramType) === mbRamType)
      : rams;
    const ram = pickClosestWithinTarget(
      compatRams.length > 0 ? compatRams : rams,
      params.budgetVnd * weights.RAM,
    );
    if (ram) selected.set("RAM", ram);

    if (weights.VGA > 0 && vgas.length > 0) {
      const vga = pickClosestWithinTarget(vgas, params.budgetVnd * weights.VGA);
      if (vga) selected.set("VGA", vga);
    }

    const ssd = pickClosestWithinTarget(ssds, params.budgetVnd * weights.SSD);
    if (ssd) selected.set("SSD", ssd);

    const cooler = pickClosestWithinTarget(coolers, params.budgetVnd * weights.COOLER);
    if (cooler) selected.set("COOLER", cooler);

    const chosenVga = selected.get("VGA");
    const minPsuWatt = Math.ceil(
      1.25 * ((cpu?.spec?.tdpWatt ?? 65) + (chosenVga?.spec?.tdpWatt ?? 0) + 100),
    );
    const compatPsus = psus.filter((p) => (p.spec?.psuWattage ?? 0) >= minPsuWatt);
    const psu = pickClosestWithinTarget(
      compatPsus.length > 0 ? compatPsus : psus,
      params.budgetVnd * weights.PSU,
    );
    if (psu) selected.set("PSU", psu);

    const vgaLength = chosenVga?.spec?.vgaLengthMm ?? 0;
    const compatCases = cases.filter(
      (c) => !vgaLength || !c.spec?.caseMaxVgaMm || c.spec.caseMaxVgaMm >= vgaLength,
    );
    const pcCase = pickClosestWithinTarget(
      compatCases.length > 0 ? compatCases : cases,
      params.budgetVnd * weights.CASE,
    );
    if (pcCase) selected.set("CASE", pcCase);
  }

  const orderedSlots: CategoryCode[] = [
    "CPU",
    "MAINBOARD",
    "RAM",
    "VGA",
    "SSD",
    "PSU",
    "CASE",
    "COOLER",
  ];

  const items = orderedSlots
    .map((slot) => {
      const product = selected.get(slot);
      if (!product) return null;
      return {
        slotRole: slot,
        quantity: 1,
        product: serializeProduct(product, false),
        rawProduct: product,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const compatibility = checkPcCompatibility(
    items.map((item) => toCompatibilityInput(item.rawProduct, item.slotRole, item.quantity)),
  );

  const totalPrice = items.reduce(
    (sum, item) => sum + Number(item.rawProduct.salePrice) * item.quantity,
    0,
  );

  const reasoning =
    advisorSource === "gemini"
      ? `Gemini AI đã đề xuất cấu hình ${params.purpose} tối ưu trong ngân sách ${new Intl.NumberFormat("vi-VN").format(params.budgetVnd)} ₫ và đã qua kiểm tra tương thích.`
      : `Hệ thống đề xuất cấu hình ${params.purpose} cân bằng hiệu năng/chi phí trong ngân sách ${new Intl.NumberFormat("vi-VN").format(params.budgetVnd)} ₫ với công suất nguồn khuyến nghị ≥ ${compatibility.recommendedPsuWatt}W.`;

  return {
    items: items.map(({ slotRole, quantity, product }) => ({
      slotRole,
      quantity,
      product,
    })),
    totalPrice,
    compatibility,
    advisorSource,
    reasoning,
  };
}
