
"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type ProductCategory = {
  code: string;
  name: string;
};

export type ProductSpec = {
  socket?: string | null;
  ramType?: string | null;
  formFactor?: string | null;
  ramSlots?: number | null;
  maxRamGb?: number | null;
  ramCapacityGb?: number | null;
  tdpWatt?: number | null;
  psuWattage?: number | null;
  vgaLengthMm?: number | null;
  caseMaxVgaMm?: number | null;
};

export type EditableProduct = {
  id: string;
  sku: string;
  name: string;
  slug: string;
  brand: string;
  description?: string | null;
  imageUrl?: string | null;
  costPrice: number;
  salePrice: number;
  stockQty: number;
  isActive: boolean;
  category: ProductCategory;
  spec?: ProductSpec | null;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: ProductCategory[];
  product?: EditableProduct | null;
  onSaved: () => void;
};

const textSpecFields = [
  { key: "socket", label: "Socket" },
  { key: "ramType", label: "Loại RAM" },
  { key: "formFactor", label: "Form Factor" },
] as const;

const numberSpecFields = [
  { key: "ramSlots", label: "Số khe RAM" },
  { key: "maxRamGb", label: "RAM tối đa (GB)" },
  { key: "ramCapacityGb", label: "Dung lượng RAM (GB)" },
  { key: "tdpWatt", label: "TDP (W)" },
  { key: "psuWattage", label: "Công suất PSU (W)" },
  { key: "vgaLengthMm", label: "Chiều dài VGA (mm)" },
  { key: "caseMaxVgaMm", label: "Case hỗ trợ VGA (mm)" },
] as const;

function createInitialForm(product?: EditableProduct | null) {
  return {
    sku: product?.sku ?? "",
    name: product?.name ?? "",
    slug: product?.slug ?? "",
    brand: product?.brand ?? "",
    description: product?.description ?? "",
    imageUrl: product?.imageUrl ?? "",
    costPrice: String(product?.costPrice ?? 0),
    salePrice: String(product?.salePrice ?? 0),
    stockQty: String(product?.stockQty ?? 0),
    categoryCode: product?.category.code ?? "",
    isActive: product?.isActive ?? false,
  };
}

function createInitialSpec(
  product?: EditableProduct | null
): Record<string, string> {
  const values: Record<string, string> = {};

  for (const field of [
    ...textSpecFields,
    ...numberSpecFields,
  ]) {
    values[field.key] = String(
      product?.spec?.[field.key] ?? ""
    );
  }

  return values;
}

function ProductForm({
  categories,
  product,
  onOpenChange,
  onSaved,
}: Props) {
  const [form, setForm] = useState(
    () => createInitialForm(product)
  );

  const [spec, setSpec] = useState(
    () => createInitialSpec(product)
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const isEditing = Boolean(product);

  function updateField<
    K extends keyof typeof form
  >(key: K, value: (typeof form)[K]) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function updateSpec(key: string, value: string) {
    setSpec((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving) return;

    setError("");

    if (!form.categoryCode) {
      setError("Vui lòng chọn danh mục sản phẩm.");
      return;
    }

    if (
      !form.costPrice.trim() ||
      !form.salePrice.trim() ||
      !form.stockQty.trim()
    ) {
      setError("Vui lòng nhập đầy đủ giá và tồn kho.");
      return;
    }

    setSaving(true);

    try {
      const specPayload: ProductSpec = {};

      for (const field of textSpecFields) {
        specPayload[field.key] =
          spec[field.key].trim() || null;
      }

      for (const field of numberSpecFields) {
        const value = spec[field.key].trim();

        specPayload[field.key] =
          value === "" ? null : Number(value);
      }

      const hasSpec = Object.values(specPayload).some(
        (value) => value !== null
      );

      const payload = {
        sku: form.sku.trim(),
        name: form.name.trim(),
        slug: form.slug.trim(),
        brand: form.brand.trim(),
        description: form.description.trim() || null,
        imageUrl: form.imageUrl.trim() || null,
        costPrice: Number(form.costPrice),
        salePrice: Number(form.salePrice),
        stockQty: Number(form.stockQty),
        categoryCode: form.categoryCode,
        isActive: form.isActive,
        ...(hasSpec || product?.spec
          ? { spec: specPayload }
          : {}),
      };

      const url = product
        ? `/api/admin/products/${product.id}`
        : "/api/admin/products";

      const response = await fetch(url, {
        method: product ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error || "Không thể lưu sản phẩm."
        );
      }

      onSaved();
      onOpenChange(false);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Đã xảy ra lỗi khi lưu sản phẩm."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6"
    >
      <fieldset
        disabled={saving}
        className="space-y-6"
      >
        <section className="space-y-3">
          <h3 className="font-semibold">
            Thông tin cơ bản
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="product-sku">
                Mã SKU *
              </Label>
              <Input
                id="product-sku"
                required
                maxLength={100}
                value={form.sku}
                onChange={(event) =>
                  updateField("sku", event.target.value)
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="product-name">
                Tên sản phẩm *
              </Label>
              <Input
                id="product-name"
                required
                maxLength={191}
                value={form.name}
                onChange={(event) =>
                  updateField("name", event.target.value)
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="product-slug">
                Slug *
              </Label>
              <Input
                id="product-slug"
                required
                maxLength={191}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                placeholder="cpu-amd-ryzen"
                value={form.slug}
                onChange={(event) =>
                  updateField("slug", event.target.value)
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="product-brand">
                Thương hiệu *
              </Label>
              <Input
                id="product-brand"
                required
                maxLength={100}
                value={form.brand}
                onChange={(event) =>
                  updateField("brand", event.target.value)
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="product-category">
                Danh mục *
              </Label>

              <Select
                value={form.categoryCode || null}
                disabled={isEditing || saving}
                onValueChange={(value) =>
                  updateField(
                    "categoryCode",
                    value ?? ""
                  )
                }
              >
                <SelectTrigger
                  id="product-category"
                  className="w-full"
                >
                  <SelectValue>
                    {categories.find(
                      (item) =>
                        item.code === form.categoryCode
                    )?.name ?? "Chọn danh mục"}
                  </SelectValue>
                </SelectTrigger>

                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem
                      key={category.code}
                      value={category.code}
                    >
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {isEditing && (
                <p className="text-xs text-muted-foreground">
                  Không thay đổi danh mục sau khi tạo.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="product-image">
                Đường dẫn hình ảnh
              </Label>
              <Input
                id="product-image"
                maxLength={500}
                value={form.imageUrl}
                onChange={(event) =>
                  updateField(
                    "imageUrl",
                    event.target.value
                  )
                }
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="product-description">
              Mô tả sản phẩm
            </Label>

            <textarea
              id="product-description"
              rows={3}
              maxLength={5000}
              className="w-full rounded-lg border border-input bg-transparent p-3 text-sm outline-none focus:border-ring"
              value={form.description}
              onChange={(event) =>
                updateField(
                  "description",
                  event.target.value
                )
              }
            />
          </div>
        </section>

        <section className="space-y-3 border-t pt-4">
          <h3 className="font-semibold">
            Thông tin kinh doanh
          </h3>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="product-cost">
                Giá vốn (VNĐ) *
              </Label>
              <Input
                id="product-cost"
                type="number"
                min={0}
                max={999999999999.99}
                step="0.01"
                required
                value={form.costPrice}
                onChange={(event) =>
                  updateField(
                    "costPrice",
                    event.target.value
                  )
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="product-price">
                Giá bán (VNĐ) *
              </Label>
              <Input
                id="product-price"
                type="number"
                min={0}
                max={999999999999.99}
                step="0.01"
                required
                value={form.salePrice}
                onChange={(event) =>
                  updateField(
                    "salePrice",
                    event.target.value
                  )
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="product-stock">
                Tồn kho *
              </Label>
              <Input
                id="product-stock"
                type="number"
                min={0}
                max={2147483647}
                step={1}
                required
                value={form.stockQty}
                onChange={(event) =>
                  updateField(
                    "stockQty",
                    event.target.value
                  )
                }
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              id="product-active"
              type="checkbox"
              className="size-4 accent-cyan-500"
              checked={form.isActive}
              onChange={(event) =>
                updateField(
                  "isActive",
                  event.target.checked
                )
              }
            />

            <Label htmlFor="product-active">
              Đang kinh doanh
            </Label>
          </div>
        </section>

        <section className="space-y-3 border-t pt-4">
          <h3 className="font-semibold">
            Thông số kỹ thuật
          </h3>

          <p className="text-xs text-muted-foreground">
            Chỉ nhập thông số phù hợp với loại linh kiện.
            Các trường không áp dụng có thể để trống.
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            {textSpecFields.map((field) => (
              <div
                key={field.key}
                className="space-y-2"
              >
                <Label htmlFor={`spec-${field.key}`}>
                  {field.label}
                </Label>

                <Input
                  id={`spec-${field.key}`}
                  maxLength={100}
                  value={spec[field.key]}
                  onChange={(event) =>
                    updateSpec(
                      field.key,
                      event.target.value
                    )
                  }
                />
              </div>
            ))}

            {numberSpecFields.map((field) => (
              <div
                key={field.key}
                className="space-y-2"
              >
                <Label htmlFor={`spec-${field.key}`}>
                  {field.label}
                </Label>

                <Input
                  id={`spec-${field.key}`}
                  type="number"
                  min={1}
                  max={2147483647}
                  step={1}
                  value={spec[field.key]}
                  onChange={(event) =>
                    updateSpec(
                      field.key,
                      event.target.value
                    )
                  }
                />
              </div>
            ))}
          </div>
        </section>
      </fieldset>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-500"
        >
          {error}
        </div>
      )}

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          disabled={saving}
          onClick={() => onOpenChange(false)}
        >
          Hủy
        </Button>

        <Button type="submit" disabled={saving}>
          {saving
            ? "Đang lưu..."
            : isEditing
              ? "Lưu thay đổi"
              : "Thêm sản phẩm"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export default function ProductFormDialog(props: Props) {
  return (
    <Dialog
      open={props.open}
      onOpenChange={props.onOpenChange}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {props.product
              ? "Chỉnh sửa sản phẩm"
              : "Thêm sản phẩm"}
          </DialogTitle>

          <DialogDescription>
            Quản lý thông tin và thông số kỹ thuật
            của linh kiện PC.
          </DialogDescription>
        </DialogHeader>

        {props.open && (
          <ProductForm
            key={props.product?.id ?? "create"}
            {...props}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
