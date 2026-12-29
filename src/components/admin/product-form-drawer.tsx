"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Save, X } from "lucide-react";
import { toast } from "sonner";
import type { CategoryCode } from "@/generated/prisma/client";
import { CATEGORY_META } from "@/lib/specs-display";

const ALL_CATEGORIES: CategoryCode[] = [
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
];

interface SpecFieldDef {
  key: string;
  label: string;
  type: "text" | "number" | "array";
  placeholder: string;
}

const SPEC_FIELDS_BY_CATEGORY: Record<CategoryCode, SpecFieldDef[]> = {
  CPU: [
    { key: "socket", label: "Socket", type: "text", placeholder: "LGA1700 / LGA1851 / AM5" },
    { key: "cores", label: "Nhân / Luồng", type: "text", placeholder: "10C/16T" },
    { key: "boostClock", label: "Xung nhịp Boost", type: "text", placeholder: "4.7GHz" },
    { key: "tdp", label: "TDP (W)", type: "number", placeholder: "65" },
    { key: "ramSupport", label: "Chuẩn RAM hỗ trợ (phẩy)", type: "array", placeholder: "DDR4, DDR5" },
  ],
  MAINBOARD: [
    { key: "socket", label: "Socket", type: "text", placeholder: "LGA1700 / AM5" },
    { key: "chipset", label: "Chipset", type: "text", placeholder: "B760M" },
    { key: "ramType", label: "Chuẩn RAM", type: "text", placeholder: "DDR5 hoặc DDR4" },
    { key: "ramSlots", label: "Số khe RAM", type: "number", placeholder: "4" },
    { key: "formFactor", label: "Form Factor", type: "text", placeholder: "mATX / ATX / ITX" },
    { key: "m2Slots", label: "Số khe M.2", type: "number", placeholder: "2" },
  ],
  RAM: [
    { key: "ramType", label: "Chuẩn RAM", type: "text", placeholder: "DDR5 / DDR4" },
    { key: "capacity", label: "Dung lượng", type: "text", placeholder: "32GB (2x16GB)" },
    { key: "sticks", label: "Số thanh", type: "number", placeholder: "2" },
    { key: "bus", label: "Tốc độ Bus", type: "text", placeholder: "6000MHz" },
    { key: "cas", label: "Độ trễ (CAS)", type: "text", placeholder: "CL36" },
  ],
  VGA: [
    { key: "vram", label: "VRAM", type: "text", placeholder: "12GB GDDR6X" },
    { key: "tdp", label: "TDP (W)", type: "number", placeholder: "220" },
    { key: "recommendedPsu", label: "Nguồn khuyến nghị (W)", type: "number", placeholder: "650" },
    { key: "lengthMm", label: "Chiều dài (mm)", type: "number", placeholder: "285" },
  ],
  SSD: [
    { key: "interface", label: "Chuẩn giao tiếp", type: "text", placeholder: "M.2 NVMe PCIe 4.0" },
    { key: "capacity", label: "Dung lượng", type: "text", placeholder: "1TB" },
    { key: "readSpeed", label: "Tốc độ đọc", type: "text", placeholder: "7000MB/s" },
  ],
  PSU: [
    { key: "wattage", label: "Công suất thực (W)", type: "number", placeholder: "750" },
    { key: "efficiency", label: "Chuẩn hiệu suất", type: "text", placeholder: "80 Plus Gold" },
    { key: "standard", label: "Tiêu chuẩn", type: "text", placeholder: "ATX 3.0" },
    { key: "modular", label: "Kiểu dây", type: "text", placeholder: "Full Modular" },
  ],
  CASE: [
    { key: "supportedFormFactors", label: "Hỗ trợ Mainboard (phẩy)", type: "array", placeholder: "ATX, mATX, ITX" },
    { key: "style", label: "Kiểu dáng", type: "text", placeholder: "Dual Chamber Glass" },
    { key: "maxGpuMm", label: "VGA tối đa (mm)", type: "number", placeholder: "400" },
  ],
  COOLER: [
    { key: "type", label: "Loại tản nhiệt", type: "text", placeholder: "AIO 360mm / Air Dual Tower" },
    { key: "supportedSockets", label: "Socket tương thích (phẩy)", type: "array", placeholder: "LGA1700, LGA1851, AM5" },
    { key: "tdpRating", label: "Công suất tản TDP (W)", type: "number", placeholder: "280" },
  ],
  MONITOR: [
    { key: "size", label: "Kích thước", type: "text", placeholder: '27" 2K QHD' },
    { key: "refreshRate", label: "Tần số quét", type: "text", placeholder: "180Hz" },
    { key: "panel", label: "Tấm nền", type: "text", placeholder: "Fast IPS" },
  ],
  KEYBOARD: [
    { key: "size", label: "Layout", type: "text", placeholder: "75% / TKL / Fullsize" },
    { key: "switchType", label: "Loại Switch", type: "text", placeholder: "Linear Red" },
    { key: "connection", label: "Kết nối", type: "text", placeholder: "3 Mode Wireless" },
  ],
  MOUSE: [
    { key: "dpi", label: "Độ nhạy DPI", type: "text", placeholder: "26000 DPI" },
    { key: "connection", label: "Kết nối", type: "text", placeholder: "Wireless 2.4GHz" },
    { key: "size", label: "Trọng lượng / Form", type: "text", placeholder: "60g Ergonomic" },
  ],
};

export interface EditableProductDTO {
  id: string;
  sku: string;
  name: string;
  slug: string;
  brand: string;
  costPrice?: number;
  price: number;
  originalPrice: number;
  stock: number;
  imageUrl: string;
  description: string;
  specs: Record<string, unknown>;
  isActive: boolean;
  categoryCode: CategoryCode;
  categoryName: string;
}

export function ProductFormDrawer({
  open,
  onClose,
  userRole,
  editing,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  userRole: "STAFF" | "ADMIN";
  editing: EditableProductDTO | null;
  onSaved: () => void;
}) {
  const isAdmin = userRole === "ADMIN";
  const isEdit = Boolean(editing);

  const [categoryCode, setCategoryCode] = useState<CategoryCode>("CPU");
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [price, setPrice] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");
  const [stock, setStock] = useState("10");
  const [imageUrl, setImageUrl] = useState("/images/products/cpu.jpg");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [specValues, setSpecValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      if (editing) {
        setCategoryCode(editing.categoryCode);
        setSku(editing.sku);
        setName(editing.name);
        setBrand(editing.brand);
        setCostPrice(editing.costPrice !== undefined ? String(editing.costPrice) : "");
        setPrice(String(editing.price));
        setOriginalPrice(String(editing.originalPrice));
        setStock(String(editing.stock));
        setImageUrl(editing.imageUrl);
        setDescription(editing.description);
        setIsActive(editing.isActive);
        const nextSpecs: Record<string, string> = {};
        for (const [k, v] of Object.entries(editing.specs ?? {})) {
          nextSpecs[k] = Array.isArray(v) ? v.join(", ") : String(v ?? "");
        }
        setSpecValues(nextSpecs);
      } else {
        setCategoryCode("CPU");
        setSku("");
        setName("");
        setBrand("Intel");
        setCostPrice("");
        setPrice("");
        setOriginalPrice("");
        setStock("10");
        setImageUrl("/images/products/cpu.jpg");
        setDescription("Linh kiện chính hãng bảo hành 36 tháng tại TechForge PC.");
        setIsActive(true);
        setSpecValues({
          socket: "LGA1700",
          cores: "10C/16T",
          boostClock: "4.7GHz",
          tdp: "65",
          ramSupport: "DDR4, DDR5",
        });
      }
    }, 0);
    return () => clearTimeout(t);
  }, [open, editing]);

  const fields = SPEC_FIELDS_BY_CATEGORY[categoryCode];

  function buildSpecsPayload(): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const def of fields) {
      const raw = (specValues[def.key] ?? "").trim();
      if (!raw) continue;
      if (def.type === "number") {
        const num = Number(raw);
        if (Number.isFinite(num)) out[def.key] = num;
      } else if (def.type === "array") {
        out[def.key] = raw
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
      } else {
        out[def.key] = raw;
      }
    }
    return out;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const priceNum = Number(price);
    const stockNum = Number(stock);
    if (!name.trim() || !brand.trim() || !Number.isFinite(priceNum) || priceNum <= 0) {
      toast.error("Vui lòng nhập đầy đủ Tên, Hãng và Giá bán hợp lệ.");
      return;
    }

    const specsObj = buildSpecsPayload();
    setSaving(true);
    try {
      const bodyPayload: Record<string, unknown> = isEdit
        ? {
            id: editing!.id,
            name: name.trim(),
            brand: brand.trim(),
            price: priceNum,
            originalPrice: originalPrice ? Number(originalPrice) : undefined,
            stock: Number.isFinite(stockNum) ? stockNum : 0,
            imageUrl: imageUrl.trim() || undefined,
            description: description.trim() || undefined,
            isActive,
            specs: specsObj,
            ...(isAdmin && costPrice ? { costPrice: Number(costPrice) } : {}),
          }
        : {
            categoryCode,
            sku: sku.trim().toUpperCase(),
            name: name.trim(),
            brand: brand.trim(),
            price: priceNum,
            originalPrice: originalPrice ? Number(originalPrice) : undefined,
            stock: Number.isFinite(stockNum) ? stockNum : 0,
            imageUrl: imageUrl.trim() || undefined,
            description: description.trim(),
            isActive,
            specs: specsObj,
            ...(isAdmin && costPrice ? { costPrice: Number(costPrice) } : {}),
          };

      const res = await fetch("/api/admin/operations/products", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(bodyPayload),
      });
      const json = (await res.json()) as { success: boolean; error?: string };
      if (!res.ok || !json.success) {
        toast.error(json.error ?? "Không thể lưu linh kiện.");
        return;
      }
      toast.success(
        isEdit
          ? `Đã lưu thay đổi & specs cho ${editing!.sku}.`
          : `Đã thêm linh kiện mới ${sku.trim().toUpperCase()}.`,
      );
      onSaved();
      onClose();
    } catch {
      toast.error("Lỗi kết nối máy chủ khi lưu sản phẩm.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="no-print fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 34 }}
            className="relative z-10 flex h-full w-full max-w-xl flex-col bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h3 className="text-base font-extrabold text-[#0F172A]">
                  {isEdit ? `Chỉnh sửa linh kiện · ${editing!.sku}` : "Thêm linh kiện mới"}
                </h3>
                <p className="text-xs text-slate-500">
                  {isAdmin
                    ? "Admin có quyền điều chỉnh cả giá vốn (cost_price) và thông số kỹ thuật."
                    : "Form tự đổi theo danh mục để đảm bảo JSON specs chuẩn cho Build PC."}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <form onSubmit={handleSubmit} className="flex-1 space-y-5 overflow-y-auto p-5">
              {/* Section 1: Thông tin chung */}
              <div className="space-y-3 rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-4">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                  1. Thông tin chung
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                      Danh mục
                    </label>
                    <select
                      disabled={isEdit}
                      value={categoryCode}
                      onChange={(e) => {
                        const next = e.target.value as CategoryCode;
                        setCategoryCode(next);
                        setImageUrl(CATEGORY_META[next].fallbackImg);
                        setSpecValues({});
                      }}
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold outline-none focus:border-[#E11D48] disabled:bg-slate-100"
                    >
                      {ALL_CATEGORIES.map((code) => (
                        <option key={code} value={code}>
                          {CATEGORY_META[code].label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                      Mã SKU
                    </label>
                    <input
                      required
                      disabled={isEdit}
                      value={sku}
                      onChange={(e) => setSku(e.target.value.toUpperCase())}
                      placeholder="VD: CPU-I5-14500"
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold uppercase outline-none focus:border-[#E11D48] disabled:bg-slate-100 tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                    Tên sản phẩm
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="VD: Intel Core i5-14500 Box Chính Hãng"
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none focus:border-[#E11D48]"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                      Hãng sản xuất
                    </label>
                    <input
                      required
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      placeholder="Intel / ASUS / Corsair..."
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none focus:border-[#E11D48]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                      Tồn kho hiện tại
                    </label>
                    <input
                      required
                      type="number"
                      min={0}
                      value={stock}
                      onChange={(e) => setStock(e.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold outline-none focus:border-[#E11D48] tabular-nums"
                    />
                  </div>
                </div>

                <div className={`grid gap-3 ${isAdmin ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
                  {isAdmin && (
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-rose-700">
                        Giá vốn (Chỉ Admin)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={costPrice}
                        onChange={(e) => setCostPrice(e.target.value)}
                        placeholder="Mặc định 82%"
                        className="h-9 w-full rounded-lg border border-rose-200 bg-rose-50/40 px-3 text-xs font-semibold outline-none focus:border-[#E11D48] tabular-nums"
                      />
                    </div>
                  )}
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                      Giá bán (VNĐ)
                    </label>
                    <input
                      required
                      type="number"
                      min={1000}
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold outline-none focus:border-[#E11D48] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                      Giá niêm yết gốc
                    </label>
                    <input
                      type="number"
                      min={1000}
                      value={originalPrice}
                      onChange={(e) => setOriginalPrice(e.target.value)}
                      placeholder="Tự cộng +10%"
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none focus:border-[#E11D48] tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                    Đường dẫn ảnh sản phẩm
                  </label>
                  <input
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="/images/products/..."
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none focus:border-[#E11D48]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                    Mô tả ngắn
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs outline-none focus:border-[#E11D48]"
                  />
                </div>
              </div>

              {/* Section 2: Dynamic JSON specs */}
              <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                    2. Thông số kỹ thuật ({categoryCode})
                  </p>
                  <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    Khớp Build PC
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {fields.map((def) => (
                    <div key={def.key}>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                        {def.label}
                      </label>
                      <input
                        type={def.type === "number" ? "number" : "text"}
                        value={specValues[def.key] ?? ""}
                        onChange={(e) =>
                          setSpecValues((prev) => ({ ...prev, [def.key]: e.target.value }))
                        }
                        placeholder={def.placeholder}
                        className="h-9 w-full rounded-lg border border-emerald-200 bg-white px-3 text-xs outline-none focus:border-emerald-500"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer Actions */}
              <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t border-slate-200 bg-white pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#E11D48] px-5 text-xs font-bold text-white transition-all hover:bg-[#BE123C] disabled:opacity-50 active:scale-95"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving ? "Đang lưu..." : isEdit ? "Lưu thay đổi" : "Tạo sản phẩm"}
                </button>
              </div>
            </form>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
