import type { BuildSegment, CategoryCode } from "@/generated/prisma/client";

export const CORE_PC_SLOTS: CategoryCode[] = [
  "CPU",
  "MAINBOARD",
  "RAM",
  "VGA",
  "SSD",
  "PSU",
  "CASE",
  "COOLER",
];

export const PERIPHERAL_SLOTS: CategoryCode[] = ["MONITOR", "KEYBOARD", "MOUSE"];

export interface ProductSpecsJson {
  // CPU
  socket?: string;
  cores?: string;
  boostClock?: string;
  tdp?: number;
  ramSupport?: string[];
  // MAINBOARD
  chipset?: string;
  ramType?: string;
  ramSlots?: number;
  formFactor?: string;
  m2Slots?: number;
  // RAM
  capacity?: string;
  sticks?: number;
  bus?: string;
  cas?: string;
  // VGA
  vram?: string;
  recommendedPsu?: number;
  lengthMm?: number;
  // SSD
  interface?: string;
  readSpeed?: string;
  // PSU
  wattage?: number;
  efficiency?: string;
  standard?: string;
  modular?: string;
  // CASE
  supportedFormFactors?: string[];
  style?: string;
  maxGpuMm?: number;
  // COOLER
  type?: string;
  supportedSockets?: string[];
  tdpRating?: number;
  // Peripherals
  size?: string;
  refreshRate?: string;
  panel?: string;
  switchType?: string;
  dpi?: string;
  connection?: string;
}

export interface BuildItemInput {
  slotCode: CategoryCode;
  name?: string;
  price: number;
  quantity?: number;
  specs: ProductSpecsJson;
}

export interface CompatibilityIssue {
  rule: "SOCKET" | "RAM" | "FORM_FACTOR" | "PSU" | "GPU_CLEARANCE" | "COOLER_SOCKET";
  severity: "ERROR" | "WARNING";
  slots: CategoryCode[];
  message: string;
}

export type PsuLoadLevel = "SAFE" | "MODERATE" | "DANGER";

export interface CompatibilityCheckResult {
  isCompatible: boolean;
  segment: BuildSegment;
  totalPrice: number;
  cpuTdp: number;
  vgaTdp: number;
  estimatedTdp: number;
  requiredWattage: number;
  psuWattage: number | null;
  psuLoadPct: number;
  psuLevel: PsuLoadLevel;
  errors: CompatibilityIssue[];
  warnings: CompatibilityIssue[];
}

function norm(val?: string | null): string {
  return (val ?? "").trim().toUpperCase();
}

export function classifyBuildSegment(totalPriceVnd: number): BuildSegment {
  if (totalPriceVnd < 15_000_000) return "OFFICE";
  if (totalPriceVnd <= 30_000_000) return "GAMING";
  return "WORKSTATION";
}

/**
 * Thuật toán kiểm tra tương thích Build PC (4 luật chính + 2 kiểm tra phụ cho 8 linh kiện CORE_PC).
 * - Luật 1: CPU.specs.socket === MAINBOARD.specs.socket
 * - Luật 2: RAM.specs.ramType === MAINBOARD.specs.ramType & tổng số thanh (sticks * qty) <= ramSlots
 * - Luật 3: MAINBOARD.specs.formFactor ∈ CASE.specs.supportedFormFactors
 * - Luật 4: requiredWattage = (CPU.tdp + VGA.tdp + 100) * 1.25 <= PSU.specs.wattage
 *   Thanh đo PSU đa màu: Xanh < 70% | Vàng 70–90% | Đỏ > 90%
 */
export function evaluatePcBuild(items: BuildItemInput[]): CompatibilityCheckResult {
  const errors: CompatibilityIssue[] = [];
  const warnings: CompatibilityIssue[] = [];

  const coreItems = items.filter((item) => CORE_PC_SLOTS.includes(item.slotCode));
  const cpu = coreItems.find((i) => i.slotCode === "CPU");
  const mainboard = coreItems.find((i) => i.slotCode === "MAINBOARD");
  const rams = coreItems.filter((i) => i.slotCode === "RAM");
  const vga = coreItems.find((i) => i.slotCode === "VGA");
  const psu = coreItems.find((i) => i.slotCode === "PSU");
  const pcCase = coreItems.find((i) => i.slotCode === "CASE");
  const cooler = coreItems.find((i) => i.slotCode === "COOLER");

  // Luật 1: Khớp Socket CPU <-> MAINBOARD
  if (cpu?.specs.socket && mainboard?.specs.socket) {
    if (norm(cpu.specs.socket) !== norm(mainboard.specs.socket)) {
      errors.push({
        rule: "SOCKET",
        severity: "ERROR",
        slots: ["CPU", "MAINBOARD"],
        message: `Socket CPU (${cpu.specs.socket}) không khớp với Socket Mainboard (${mainboard.specs.socket}).`,
      });
    }
  }

  // Luật 2: Khớp ramType & tổng số thanh RAM <= ramSlots
  if (mainboard?.specs.ramType && rams.length > 0) {
    let totalSticks = 0;
    for (const ram of rams) {
      const qty = Math.max(1, ram.quantity ?? 1);
      totalSticks += (ram.specs.sticks ?? 1) * qty;
      if (ram.specs.ramType && norm(ram.specs.ramType) !== norm(mainboard.specs.ramType)) {
        errors.push({
          rule: "RAM",
          severity: "ERROR",
          slots: ["RAM", "MAINBOARD"],
          message: `RAM ${ram.specs.ramType} không tương thích với khe RAM ${mainboard.specs.ramType} trên Mainboard.`,
        });
      }
    }
    if (mainboard.specs.ramSlots && totalSticks > mainboard.specs.ramSlots) {
      errors.push({
        rule: "RAM",
        severity: "ERROR",
        slots: ["RAM", "MAINBOARD"],
        message: `Tổng số thanh RAM (${totalSticks}) vượt quá số khe trên Mainboard (${mainboard.specs.ramSlots} khe).`,
      });
    }
  }

  // Luật 3: Mainboard formFactor phải nằm trong Case supportedFormFactors
  if (mainboard?.specs.formFactor && pcCase?.specs.supportedFormFactors?.length) {
    const supported = pcCase.specs.supportedFormFactors.map(norm);
    if (!supported.includes(norm(mainboard.specs.formFactor))) {
      errors.push({
        rule: "FORM_FACTOR",
        severity: "ERROR",
        slots: ["MAINBOARD", "CASE"],
        message: `Mainboard chuẩn ${mainboard.specs.formFactor} không lắp vừa Case (hỗ trợ: ${pcCase.specs.supportedFormFactors.join(", ")}).`,
      });
    }
  }

  // Luật 4: Công suất PSU >= (CPU.tdp + VGA.tdp + 100) * 1.25
  const cpuTdp = Math.max(0, Number(cpu?.specs.tdp ?? 0));
  const vgaTdp = Math.max(0, Number(vga?.specs.tdp ?? 0));
  const estimatedTdp = cpuTdp + vgaTdp + 100;
  const requiredWattage = Math.ceil(estimatedTdp * 1.25);
  const psuWattage = psu?.specs.wattage ? Number(psu.specs.wattage) : null;

  let psuLoadPct = 0;
  let psuLevel: PsuLoadLevel = "SAFE";
  if (psuWattage && psuWattage > 0) {
    psuLoadPct = Math.round((estimatedTdp / psuWattage) * 100);
    if (psuLoadPct > 90 || psuWattage < requiredWattage) {
      psuLevel = "DANGER";
    } else if (psuLoadPct >= 70) {
      psuLevel = "MODERATE";
    } else {
      psuLevel = "SAFE";
    }

    if (psuWattage < requiredWattage) {
      errors.push({
        rule: "PSU",
        severity: "ERROR",
        slots: ["PSU", "CPU", "VGA"],
        message: `Nguồn ${psuWattage}W không đủ tải an toàn (khuyến nghị ≥ ${requiredWattage}W = 1.25 × [${cpuTdp}W + ${vgaTdp}W + 100W]).`,
      });
    }
  }

  // Kiểm tra phụ: Chiều dài VGA vs Case maxGpuMm & Cooler socket
  if (vga?.specs.lengthMm && pcCase?.specs.maxGpuMm && vga.specs.lengthMm > pcCase.specs.maxGpuMm) {
    warnings.push({
      rule: "GPU_CLEARANCE",
      severity: "WARNING",
      slots: ["VGA", "CASE"],
      message: `Chiều dài VGA (${vga.specs.lengthMm}mm) vượt mức tối đa của Case (${pcCase.specs.maxGpuMm}mm).`,
    });
  }

  if (cpu?.specs.socket && cooler?.specs.supportedSockets?.length) {
    const supported = cooler.specs.supportedSockets.map(norm);
    if (!supported.includes(norm(cpu.specs.socket))) {
      warnings.push({
        rule: "COOLER_SOCKET",
        severity: "WARNING",
        slots: ["COOLER", "CPU"],
        message: `Tản nhiệt có thể chưa kèm ngàm hỗ trợ socket ${cpu.specs.socket}.`,
      });
    }
  }

  const totalPrice = items.reduce(
    (sum, item) => sum + Number(item.price) * Math.max(1, item.quantity ?? 1),
    0,
  );

  return {
    isCompatible: errors.length === 0,
    segment: classifyBuildSegment(totalPrice),
    totalPrice,
    cpuTdp,
    vgaTdp,
    estimatedTdp,
    requiredWattage,
    psuWattage,
    psuLoadPct,
    psuLevel,
    errors,
    warnings,
  };
}

/**
 * Kiểm tra 1 sản phẩm ứng viên có tương thích với các linh kiện đã chọn trong Drawer Build PC không.
 */
export function isCandidateCompatible(
  slotCode: CategoryCode,
  candidateSpecs: ProductSpecsJson,
  selected: Partial<Record<CategoryCode, ProductSpecsJson>>,
): boolean {
  if (!CORE_PC_SLOTS.includes(slotCode)) return true;

  const cpu = slotCode === "CPU" ? candidateSpecs : selected.CPU;
  const mb = slotCode === "MAINBOARD" ? candidateSpecs : selected.MAINBOARD;
  const ram = slotCode === "RAM" ? candidateSpecs : selected.RAM;
  const vga = slotCode === "VGA" ? candidateSpecs : selected.VGA;
  const psu = slotCode === "PSU" ? candidateSpecs : selected.PSU;
  const pcCase = slotCode === "CASE" ? candidateSpecs : selected.CASE;

  if (cpu?.socket && mb?.socket && norm(cpu.socket) !== norm(mb.socket)) return false;
  if (mb?.ramType && ram?.ramType && norm(mb.ramType) !== norm(ram.ramType)) return false;
  if (mb?.ramSlots && ram?.sticks && ram.sticks > mb.ramSlots) return false;
  if (
    mb?.formFactor &&
    pcCase?.supportedFormFactors?.length &&
    !pcCase.supportedFormFactors.map(norm).includes(norm(mb.formFactor))
  ) {
    return false;
  }
  if (psu?.wattage && (cpu?.tdp || vga?.tdp)) {
    const req = Math.ceil(((cpu?.tdp ?? 0) + (vga?.tdp ?? 0) + 100) * 1.25);
    if (psu.wattage < req) return false;
  }
  return true;
}

/**
 * Trích xuất 3–4 thông số tóm tắt hiển thị trên Product Card từ cột JSON specs.
 */
export function extractSpecHighlights(code: CategoryCode, specs: ProductSpecsJson): string[] {
  switch (code) {
    case "CPU":
      return [specs.socket, specs.cores, specs.boostClock, specs.tdp ? `${specs.tdp}W` : null].filter(
        Boolean,
      ) as string[];
    case "MAINBOARD":
      return [specs.socket, specs.chipset, specs.ramType, specs.formFactor].filter(
        Boolean,
      ) as string[];
    case "RAM":
      return [specs.ramType, specs.capacity, specs.bus, specs.cas].filter(Boolean) as string[];
    case "VGA":
      return [
        specs.vram,
        specs.tdp ? `${specs.tdp}W` : null,
        specs.recommendedPsu ? `PSU ${specs.recommendedPsu}W` : null,
        specs.lengthMm ? `${specs.lengthMm}mm` : null,
      ].filter(Boolean) as string[];
    case "SSD":
      return [specs.capacity, specs.interface, specs.readSpeed].filter(Boolean) as string[];
    case "PSU":
      return [
        specs.wattage ? `${specs.wattage}W` : null,
        specs.efficiency,
        specs.standard,
        specs.modular,
      ].filter(Boolean) as string[];
    case "CASE":
      return [
        specs.style,
        specs.supportedFormFactors?.join("/"),
        specs.maxGpuMm ? `GPU ≤${specs.maxGpuMm}mm` : null,
      ].filter(Boolean) as string[];
    case "COOLER":
      return [
        specs.type,
        specs.tdpRating ? `TDP ${specs.tdpRating}W` : null,
        specs.supportedSockets?.slice(0, 3).join("/"),
      ].filter(Boolean) as string[];
    case "MONITOR":
      return [specs.size, specs.panel, specs.refreshRate].filter(Boolean) as string[];
    case "KEYBOARD":
      return [specs.switchType, specs.connection, specs.size].filter(Boolean) as string[];
    case "MOUSE":
      return [specs.dpi, specs.connection, specs.size].filter(Boolean) as string[];
  }
}
