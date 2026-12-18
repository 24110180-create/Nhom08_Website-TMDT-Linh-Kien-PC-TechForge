export type CategorySlot =
  | "CPU"
  | "MAINBOARD"
  | "RAM"
  | "VGA"
  | "SSD"
  | "PSU"
  | "CASE"
  | "COOLER";

export type TargetSegment = "GAMING" | "WORKSTATION" | "OFFICE";

export interface PcComponentSpec {
  socket?: string | null;
  ramType?: string | null;
  ramSlots?: number | null;
  maxRamGb?: number | null;
  ramCapacityGb?: number | null;
  tdpWatt?: number | null;
  psuWattage?: number | null;
  formFactor?: string | null;
  vgaLengthMm?: number | null;
  caseMaxVgaMm?: number | null;
  specJson?: Record<string, unknown> | null;
}

export interface PcBuildComponentInput {
  slotRole: CategorySlot;
  quantity?: number;
  name?: string;
  salePrice?: number;
  spec?: PcComponentSpec | null;
}

export interface CompatibilityIssue {
  code:
    | "SOCKET_MISMATCH"
    | "RAM_TYPE_MISMATCH"
    | "RAM_SLOTS_EXCEEDED"
    | "RAM_CAPACITY_EXCEEDED"
    | "PSU_WATTAGE_INSUFFICIENT"
    | "VGA_LENGTH_EXCEEDED"
    | "FORM_FACTOR_MISMATCH"
    | "MISSING_CORE_COMPONENT";
  severity: "ERROR" | "WARNING";
  slots: CategorySlot[];
  message: string;
}

export interface CompatibilityResult {
  isCompatible: boolean;
  targetSegment: TargetSegment;
  estimatedSystemWatt: number;
  recommendedPsuWatt: number;
  totalRamGb: number;
  totalRamModules: number;
  errors: CompatibilityIssue[];
  warnings: CompatibilityIssue[];
}

const FORM_FACTOR_RANK: Record<string, number> = {
  ITX: 1,
  "MINI-ITX": 1,
  MATX: 2,
  "MICRO-ATX": 2,
  ATX: 3,
  EATX: 4,
  "E-ATX": 4,
};

function normalizeToken(value?: string | null): string | null {
  if (!value) return null;
  const normalized = value.trim().toUpperCase();
  return normalized.length > 0 ? normalized : null;
}

function getRamModulesCount(item: PcBuildComponentInput): number {
  const qty = Math.max(1, item.quantity ?? 1);
  const specModules = item.spec?.specJson?.modulesCount;
  const perUnitModules =
    typeof specModules === "number" && Number.isFinite(specModules) && specModules > 0
      ? Math.floor(specModules)
      : 1;
  return qty * perUnitModules;
}

function classifyTargetSegment(params: {
  cpuTdp: number;
  vgaTdp: number;
  hasDiscreteVga: boolean;
  totalRamGb: number;
}): TargetSegment {
  const { cpuTdp, vgaTdp, hasDiscreteVga, totalRamGb } = params;

  if (
    totalRamGb >= 64 ||
    (hasDiscreteVga && totalRamGb >= 32 && (vgaTdp >= 250 || cpuTdp >= 125))
  ) {
    return "WORKSTATION";
  }

  if (hasDiscreteVga && vgaTdp >= 100) {
    return "GAMING";
  }

  if (hasDiscreteVga && totalRamGb >= 16) {
    return "GAMING";
  }

  return "OFFICE";
}

/**
 * Kiểm tra tương thích phần cứng cho cấu hình PC và tự động phân loại phân khúc.
 * - CPU socket == Mainboard socket
 * - RAM type (DDR4/DDR5), số khe RAM <= ramSlots, tổng dung lượng <= maxRamGb
 * - PSU wattage >= 1.25 * (CPU TDP + VGA TDP + 100W)
 * - VGA length <= Case max VGA length
 * - Phân loại targetSegment: GAMING / WORKSTATION / OFFICE
 */
export function checkPcCompatibility(
  items: PcBuildComponentInput[],
): CompatibilityResult {
  const errors: CompatibilityIssue[] = [];
  const warnings: CompatibilityIssue[] = [];

  const cpu = items.find((item) => item.slotRole === "CPU");
  const mainboard = items.find((item) => item.slotRole === "MAINBOARD");
  const rams = items.filter((item) => item.slotRole === "RAM");
  const vga = items.find((item) => item.slotRole === "VGA");
  const psu = items.find((item) => item.slotRole === "PSU");
  const pcCase = items.find((item) => item.slotRole === "CASE");

  // 1. Socket CPU == Mainboard
  const cpuSocket = normalizeToken(cpu?.spec?.socket);
  const mbSocket = normalizeToken(mainboard?.spec?.socket);
  if (cpuSocket && mbSocket && cpuSocket !== mbSocket) {
    errors.push({
      code: "SOCKET_MISMATCH",
      severity: "ERROR",
      slots: ["CPU", "MAINBOARD"],
      message: `Socket CPU (${cpuSocket}) không tương thích với Mainboard (${mbSocket}).`,
    });
  }

  // 2. RAM type, số khe RAM, dung lượng RAM tối đa
  const mbRamType = normalizeToken(mainboard?.spec?.ramType);
  let totalRamGb = 0;
  let totalRamModules = 0;

  for (const ram of rams) {
    const qty = Math.max(1, ram.quantity ?? 1);
    const ramType = normalizeToken(ram.spec?.ramType);

    if (mbRamType && ramType && ramType !== mbRamType) {
      errors.push({
        code: "RAM_TYPE_MISMATCH",
        severity: "ERROR",
        slots: ["RAM", "MAINBOARD"],
        message: `Chuẩn RAM (${ramType}) không tương thích với Mainboard (${mbRamType}).`,
      });
    }

    totalRamGb += (ram.spec?.ramCapacityGb ?? 0) * qty;
    totalRamModules += getRamModulesCount(ram);
  }

  const mbRamSlots = mainboard?.spec?.ramSlots;
  if (typeof mbRamSlots === "number" && totalRamModules > mbRamSlots) {
    errors.push({
      code: "RAM_SLOTS_EXCEEDED",
      severity: "ERROR",
      slots: ["RAM", "MAINBOARD"],
      message: `Tổng số thanh RAM (${totalRamModules}) vượt quá số khe RAM của Mainboard (${mbRamSlots} khe).`,
    });
  }

  const mbMaxRamGb = mainboard?.spec?.maxRamGb;
  if (typeof mbMaxRamGb === "number" && totalRamGb > mbMaxRamGb) {
    errors.push({
      code: "RAM_CAPACITY_EXCEEDED",
      severity: "ERROR",
      slots: ["RAM", "MAINBOARD"],
      message: `Tổng dung lượng RAM (${totalRamGb}GB) vượt quá mức hỗ trợ tối đa của Mainboard (${mbMaxRamGb}GB).`,
    });
  }

  // 3. Công suất PSU >= 1.25 * (CPU TDP + VGA TDP + 100W)
  const cpuTdp = Math.max(0, cpu?.spec?.tdpWatt ?? 0);
  const vgaTdp = Math.max(0, vga?.spec?.tdpWatt ?? 0);
  const estimatedSystemWatt = cpuTdp + vgaTdp + 100;
  const recommendedPsuWatt = Math.ceil(1.25 * estimatedSystemWatt);

  const psuWattage = psu?.spec?.psuWattage;
  if (typeof psuWattage === "number" && psuWattage < recommendedPsuWatt) {
    errors.push({
      code: "PSU_WATTAGE_INSUFFICIENT",
      severity: "ERROR",
      slots: ["PSU", "CPU", "VGA"],
      message: `Công suất nguồn (${psuWattage}W) thấp hơn mức khuyến nghị an toàn (${recommendedPsuWatt}W = 1.25 × [${cpuTdp}W CPU + ${vgaTdp}W VGA + 100W]).`,
    });
  }

  // 4. Chiều dài VGA <= giới hạn Case
  const vgaLengthMm = vga?.spec?.vgaLengthMm;
  const caseMaxVgaMm = pcCase?.spec?.caseMaxVgaMm;
  if (
    typeof vgaLengthMm === "number" &&
    typeof caseMaxVgaMm === "number" &&
    vgaLengthMm > caseMaxVgaMm
  ) {
    errors.push({
      code: "VGA_LENGTH_EXCEEDED",
      severity: "ERROR",
      slots: ["VGA", "CASE"],
      message: `Chiều dài VGA (${vgaLengthMm}mm) vượt quá giới hạn tối đa của Case (${caseMaxVgaMm}mm).`,
    });
  }

  // Kiểm tra phụ: Form factor Mainboard vs Case
  const mbForm = normalizeToken(mainboard?.spec?.formFactor);
  const caseForm = normalizeToken(pcCase?.spec?.formFactor);
  if (
    mbForm &&
    caseForm &&
    FORM_FACTOR_RANK[mbForm] &&
    FORM_FACTOR_RANK[caseForm] &&
    FORM_FACTOR_RANK[mbForm] > FORM_FACTOR_RANK[caseForm]
  ) {
    errors.push({
      code: "FORM_FACTOR_MISMATCH",
      severity: "ERROR",
      slots: ["MAINBOARD", "CASE"],
      message: `Kích thước Mainboard (${mbForm}) lớn hơn chuẩn tối đa mà Case (${caseForm}) hỗ trợ.`,
    });
  }

  // Cảnh báo nếu thiếu linh kiện cốt lõi
  const requiredSlots: CategorySlot[] = ["CPU", "MAINBOARD", "RAM", "PSU"];
  const missingSlots = requiredSlots.filter(
    (slot) => !items.some((item) => item.slotRole === slot),
  );
  if (missingSlots.length > 0) {
    warnings.push({
      code: "MISSING_CORE_COMPONENT",
      severity: "WARNING",
      slots: missingSlots,
      message: `Cấu hình hiện thiếu linh kiện cốt lõi: ${missingSlots.join(", ")}.`,
    });
  }

  const targetSegment = classifyTargetSegment({
    cpuTdp,
    vgaTdp,
    hasDiscreteVga: Boolean(vga),
    totalRamGb,
  });

  return {
    isCompatible: errors.length === 0,
    targetSegment,
    estimatedSystemWatt,
    recommendedPsuWatt,
    totalRamGb,
    totalRamModules,
    errors,
    warnings,
  };
}
