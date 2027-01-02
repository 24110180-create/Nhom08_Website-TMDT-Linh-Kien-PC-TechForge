"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Flame,
  Keyboard,
  Lock,
  Monitor,
  Mouse,
  Plus,
  ShoppingCart,
  Tag,
  Trash2,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { CopyableCode } from "@/components/shared/copyable-code";
import { ProductImage } from "@/components/shared/product-image";
import { formatVnd } from "@/lib/security";

const LOCAL_CART_KEY = "tf_local_cart_v1";

interface CartItemDTO {
  id: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  product: {
    id: string;
    sku: string;
    name: string;
    slug: string;
    brand: string;
    stock: number;
    imageUrl: string;
    categoryCode: string;
    isFlashSale: boolean;
  };
}

interface CartDTO {
  id: string | null;
  items: CartItemDTO[];
  subtotal: number;
  itemCount: number;
}

interface AddonProductDTO {
  id: string;
  sku: string;
  name: string;
  slug: string;
  brand: string;
  price: number;
  stock: number;
  imageUrl: string;
  category: { code: string; name: string };
}

type AddonTab = "ALL" | "MOUSE" | "KEYBOARD" | "MONITOR";

export function CartClient() {
  const [cart, setCart] = useState<CartDTO>({ id: null, items: [], subtotal: 0, itemCount: 0 });
  const [loading, setLoading] = useState(true);
  const [unauth, setUnauth] = useState(false);

  const [voucherCode, setVoucherCode] = useState("");
  const [discountAmount, setDiscountAmount] = useState(0);
  const [appliedCode, setAppliedCode] = useState<string | null>(null);
  const [addons, setAddons] = useState<AddonProductDTO[]>([]);
  const [addonTab, setAddonTab] = useState<AddonTab>("ALL");
  const [addingAddonId, setAddingAddonId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const initSelectedRef = useRef(false);
  const syncedRef = useRef(false);

  function syncSelectionDefaults(items: CartItemDTO[]) {
    if (!initSelectedRef.current) {
      initSelectedRef.current = true;
      setSelectedIds(items.map((i) => i.productId));
      return;
    }
    const valid = new Set(items.map((i) => i.productId));
    setSelectedIds((prev) => prev.filter((id) => valid.has(id)));
  }

  function toggleSelectItem(productId: string) {
    setSelectedIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId],
    );
    setAppliedCode(null);
    setDiscountAmount(0);
  }

  function toggleSelectAll() {
    if (selectedIds.length === cart.items.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(cart.items.map((i) => i.productId));
    }
    setAppliedCode(null);
    setDiscountAmount(0);
  }

  async function removeSelectedItems() {
    if (selectedIds.length === 0) return;
    await Promise.all(
      selectedIds.map((pid) =>
        fetch(`/api/cart?productId=${encodeURIComponent(pid)}`, {
          method: "DELETE",
          credentials: "include",
        }),
      ),
    );
    setSelectedIds([]);
    setAppliedCode(null);
    setDiscountAmount(0);
    await loadCart();
    toast.success("Đã xóa các sản phẩm đã chọn khỏi giỏ.");
  }

  async function loadCart() {
    setLoading(true);
    try {
      const initialRes = await fetch("/api/cart", { credentials: "include" });
      if (initialRes.status === 401) {
        setUnauth(true);
        return;
      }
      setUnauth(false);

      // Consume localStorage đúng 1 lần duy nhất (ngăn React Strict Mode / reload cộng trùng!)
      if (!syncedRef.current) {
        syncedRef.current = true;
        const rawLocal = localStorage.getItem(LOCAL_CART_KEY);
        const localItems = rawLocal
          ? (JSON.parse(rawLocal) as Array<{ productId: string; quantity: number }>)
          : [];

        if (localItems.length > 0) {
          localStorage.removeItem(LOCAL_CART_KEY);
          const syncRes = await fetch("/api/cart", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ items: localItems }),
          });
          if (syncRes.ok) {
            const syncJson = (await syncRes.json()) as { data?: { cart: CartDTO } };
            if (syncJson.data?.cart) {
              setCart(syncJson.data.cart);
              syncSelectionDefaults(syncJson.data.cart.items);
              window.dispatchEvent(new Event("tf-cart-updated"));
              return;
            }
          } else {
            // Khôi phục lại nếu request đồng bộ bị lỗi mạng
            localStorage.setItem(LOCAL_CART_KEY, rawLocal!);
          }
        }
      }

      const json = (await initialRes.json()) as { data?: { cart: CartDTO } };
      if (json.data?.cart) {
        setCart(json.data.cart);
        syncSelectionDefaults(json.data.cart.items);
        window.dispatchEvent(new Event("tf-cart-updated"));
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadCart();
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Tải danh sách sản phẩm phụ (Chuột, Bàn phím, Màn hình) để thêm nhanh ngay trong giỏ hàng
  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/products?category=MOUSE&limit=4").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/products?category=KEYBOARD&limit=4").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/products?category=MONITOR&limit=4").then((r) => (r.ok ? r.json() : null)),
    ])
      .then((results) => {
        if (!active) return;
        const merged: AddonProductDTO[] = [];
        for (const r of results as Array<{ data?: { items?: AddonProductDTO[] } } | null>) {
          if (r?.data?.items) merged.push(...r.data.items);
        }
        setAddons(merged.filter((p) => p.stock > 0));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  async function addAddonToCart(product: AddonProductDTO) {
    setAddingAddonId(product.id);
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ productId: product.id, quantity: 1 }),
      });
      const json = (await res.json()) as { success: boolean; data?: { cart: CartDTO } };
      if (res.ok && json.success && json.data?.cart) {
        setCart(json.data.cart);
        setSelectedIds((prev) =>
          prev.includes(product.id) ? prev : [...prev, product.id],
        );
        setAppliedCode(null);
        setDiscountAmount(0);
        window.dispatchEvent(new Event("tf-cart-updated"));
        toast.success(`Đã thêm & chọn ${product.name} trong giỏ hàng!`);
      } else {
        toast.error("Không thể thêm sản phẩm vào giỏ.");
      }
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setAddingAddonId(null);
    }
  }

  async function updateQty(productId: string, quantity: number) {
    const res = await fetch("/api/cart", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ productId, quantity }),
    });
    const json = (await res.json()) as { success: boolean; data?: { cart: CartDTO } };
    if (json.success && json.data?.cart) {
      setCart(json.data.cart);
      syncSelectionDefaults(json.data.cart.items);
      setAppliedCode(null);
      setDiscountAmount(0);
      window.dispatchEvent(new Event("tf-cart-updated"));
    }
  }

  const selectedItems = cart.items.filter((it) => selectedIds.includes(it.productId));
  const selectedSubtotal = selectedItems.reduce((s, i) => s + i.lineTotal, 0);
  const selectedQtyCount = selectedItems.reduce((s, i) => s + i.quantity, 0);
  const allChecked = cart.items.length > 0 && selectedItems.length === cart.items.length;

  async function applyVoucher(e: React.FormEvent) {
    e.preventDefault();
    if (!voucherCode.trim()) return;
    if (selectedSubtotal <= 0) {
      toast.warning("Vui lòng tick chọn ít nhất 1 sản phẩm trước khi áp mã.");
      return;
    }
    const res = await fetch("/api/vouchers/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: voucherCode.trim(), subtotal: selectedSubtotal }),
    });
    const json = (await res.json()) as {
      success: boolean;
      error?: string;
      data?: { voucher: { code: string }; discountAmount: number };
    };
    if (!res.ok || !json.success || !json.data) {
      setAppliedCode(null);
      setDiscountAmount(0);
      toast.error(json.error ?? "Mã giảm giá không hợp lệ.");
      return;
    }
    setAppliedCode(json.data.voucher.code);
    setDiscountAmount(json.data.discountAmount);
    toast.success(`Đã áp dụng mã ${json.data.voucher.code} (-${formatVnd(json.data.discountAmount)})`);
  }

  if (loading) {
    return <div className="h-72 animate-pulse rounded-2xl bg-white" />;
  }

  if (unauth) {
    return (
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center">
        <Lock className="mx-auto h-10 w-10 text-slate-400" />
        <h2 className="mt-3 text-lg font-extrabold text-[#0F172A]">
          Đăng nhập để quản lý Giỏ hàng &amp; Đặt hàng
        </h2>
        <p className="mt-1 text-xs text-[#475569]">
          Giỏ hàng được đồng bộ trực tiếp vào MySQL phục vụ Remarketing Abandoned Cart và áp Voucher an toàn.
        </p>
        <Link
          href="/login?next=/cart"
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#E11D48] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#BE123C]"
        >
          Đăng nhập ngay
        </Link>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-12 text-center">
        <ShoppingCart className="mx-auto h-10 w-10 text-slate-300" />
        <h2 className="mt-3 text-lg font-extrabold text-[#0F172A]">Giỏ hàng của bạn đang trống</h2>
        <p className="mt-1 text-xs text-[#475569]">
          Hãy chọn linh kiện từ danh mục hoặc dùng công cụ Build PC Tự động để lắp nguyên bộ.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link
            href="/products"
            className="rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-[#E11D48]"
          >
            Xem linh kiện PC
          </Link>
          <Link
            href="/build-pc"
            className="rounded-lg bg-[#E11D48] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#BE123C]"
          >
            Mở Build PC Studio
          </Link>
        </div>
      </div>
    );
  }

  const checkoutParams = new URLSearchParams();
  if (selectedIds.length > 0) checkoutParams.set("selected", selectedIds.join(","));
  if (appliedCode) checkoutParams.set("voucher", appliedCode);
  const checkoutHref = `/checkout?${checkoutParams.toString()}`;
  const selectedNetSubtotal = Math.max(0, selectedSubtotal - discountAmount);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-3 lg:col-span-8">
        {/* Shopee-style Select All Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-xs shadow-2xs">
          <label className="flex cursor-pointer items-center gap-2.5 font-bold text-[#0F172A]">
            <input
              type="checkbox"
              checked={allChecked}
              onChange={toggleSelectAll}
              className="h-4 w-4 cursor-pointer rounded accent-[#E11D48]"
            />
            <span>
              Chọn tất cả ({selectedItems.length}/{cart.items.length} sản phẩm)
            </span>
          </label>
          <div className="flex items-center gap-3">
            <span className="hidden text-[11px] text-[#475569] sm:inline">
              Món không chọn vẫn được giữ nguyên trong giỏ
            </span>
            {selectedItems.length > 0 && (
              <button
                type="button"
                onClick={() => void removeSelectedItems()}
                className="font-semibold text-slate-500 hover:text-[#E11D48]"
              >
                Xóa đã chọn ({selectedItems.length})
              </button>
            )}
          </div>
        </div>

        {cart.items.map((it) => {
          const checked = selectedIds.includes(it.productId);
          return (
          <div
            key={it.id}
            className={`flex flex-col gap-3 rounded-xl border bg-white p-4 transition-all sm:flex-row sm:items-center ${
              checked
                ? "border-rose-300 ring-1 ring-rose-100"
                : "border-[#E2E8F0] opacity-85 hover:opacity-100"
            }`}
          >
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggleSelectItem(it.productId)}
                aria-label={`Chọn thanh toán ${it.product.name}`}
                className="h-4 w-4 shrink-0 cursor-pointer rounded accent-[#E11D48]"
              />
              <Link
                href={`/products/${it.product.slug}`}
                className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-100 bg-[#F8FAFC]"
              >
                <ProductImage
                  src={it.product.imageUrl}
                  alt={it.product.name}
                  categoryCode={it.product.categoryCode}
                  className="h-full w-full object-cover"
                />
              </Link>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[10px] font-bold text-[#475569]">
                  {it.product.brand} · {it.product.categoryCode}
                </span>
                {it.product.isFlashSale && (
                  <span className="inline-flex items-center gap-0.5 rounded bg-amber-400 px-1.5 py-0.5 font-mono text-[9px] font-bold text-slate-950">
                    <Flame className="h-2.5 w-2.5" />
                    FLASH SALE
                  </span>
                )}
              </div>
              <Link
                href={`/products/${it.product.slug}`}
                className="mt-1 line-clamp-1 text-sm font-bold text-[#0F172A] hover:text-[#E11D48]"
              >
                {it.product.name}
              </Link>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <CopyableCode code={it.product.sku} variant="sku" prefix="SKU:" />
                <span className="text-xs text-[#475569] tabular-nums">
                  Đơn giá: {formatVnd(it.unitPrice)}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <div className="inline-flex items-center rounded-lg border border-slate-200 bg-[#F8FAFC]">
                <button
                  type="button"
                  onClick={() => void updateQty(it.productId, it.quantity - 1)}
                  className="px-2.5 py-1 text-sm font-bold text-slate-600 hover:text-[#E11D48]"
                >
                  −
                </button>
                <span className="w-8 text-center font-mono text-xs font-bold">{it.quantity}</span>
                <button
                  type="button"
                  onClick={() => void updateQty(it.productId, Math.min(it.product.stock, it.quantity + 1))}
                  className="px-2.5 py-1 text-sm font-bold text-slate-600 hover:text-[#E11D48]"
                >
                  +
                </button>
              </div>
              <span className="min-w-[100px] text-right font-mono text-sm font-extrabold text-[#E11D48]">
                {formatVnd(it.lineTotal)}
              </span>
              <button
                type="button"
                onClick={() => void updateQty(it.productId, 0)}
                aria-label="Xóa khỏi giỏ"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-[#E11D48]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
          );
        })}

        {/* Quick Peripheral Add-ons right inside /cart */}
        {addons.length > 0 && (
          <section className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold text-[#0F172A]">
                  Thêm nhanh Phụ kiện &amp; Ngoại vi vào giỏ
                </h2>
                <p className="text-[11px] text-[#475569]">
                  Bấm <strong>+ Thêm</strong> để mua kèm Chuột, Bàn phím, Màn hình mà không cần rời giỏ hàng.
                </p>
              </div>
              <div className="flex gap-1.5 overflow-x-auto">
                {(
                  [
                    { key: "ALL", label: "Tất cả", icon: Plus },
                    { key: "MOUSE", label: "Chuột", icon: Mouse },
                    { key: "KEYBOARD", label: "Bàn phím", icon: Keyboard },
                    { key: "MONITOR", label: "Màn hình", icon: Monitor },
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  const active = addonTab === t.key;
                  return (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => setAddonTab(t.key)}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                        active
                          ? "bg-[#E11D48] text-white"
                          : "bg-slate-100 text-[#475569] hover:text-[#0F172A]"
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {addons
                .filter((p) => addonTab === "ALL" || p.category.code === addonTab)
                .slice(0, addonTab === "ALL" ? 6 : 4)
                .map((p) => {
                  const inCart = cart.items.find((ci) => ci.productId === p.id);
                  return (
                    <div
                      key={p.id}
                      className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-2.5 transition-colors hover:border-rose-300 hover:bg-white"
                    >
                      <Link
                        href={`/products/${p.slug}`}
                        className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white"
                      >
                        <ProductImage
                          src={p.imageUrl}
                          alt={p.name}
                          categoryCode={p.category.code}
                          className="h-full w-full object-cover"
                        />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/products/${p.slug}`}
                          className="line-clamp-1 text-xs font-bold text-[#0F172A] hover:text-[#E11D48]"
                        >
                          {p.name}
                        </Link>
                        <p className="font-mono text-[11px] font-extrabold text-[#E11D48] tabular-nums">
                          {formatVnd(p.price)}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={addingAddonId === p.id}
                        onClick={() => void addAddonToCart(p)}
                        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-slate-900 px-2.5 text-[11px] font-bold text-white transition-all hover:bg-[#E11D48] active:scale-95 disabled:opacity-50"
                      >
                        <Plus className="h-3 w-3" />
                        {addingAddonId === p.id ? "..." : inCart ? `+1 (${inCart.quantity})` : "Thêm"}
                      </button>
                    </div>
                  );
                })}
            </div>
          </section>
        )}
      </div>

      <aside className="lg:col-span-4">
        <div className="sticky top-20 space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0F172A]">
            Tóm tắt đơn hàng
          </h2>

          <form onSubmit={applyVoucher} className="flex gap-2">
            <div className="relative flex-1">
              <Tag className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={voucherCode}
                onChange={(e) => setVoucherCode(e.target.value)}
                placeholder="Nhập mã Voucher..."
                className="h-9 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] pr-2 pl-8 font-mono text-xs uppercase focus:border-[#E11D48] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-3 text-xs font-bold text-white hover:bg-[#E11D48]"
            >
              Áp mã
            </button>
          </form>

          <div className="space-y-2 border-t border-slate-100 pt-3 text-xs">
            <div className="flex justify-between">
              <span className="text-[#475569]">Tạm tính ({selectedQtyCount} SP đã chọn):</span>
              <span className="font-mono font-bold text-[#0F172A] tabular-nums">
                {formatVnd(selectedSubtotal)}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#10B981]">
                <span>Giảm giá ({appliedCode}):</span>
                <span className="font-mono font-bold tabular-nums">-{formatVnd(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#475569]">
              <span>Phí vận chuyển:</span>
              <span className={selectedNetSubtotal >= 30_000_000 ? "font-bold text-emerald-700" : ""}>
                {selectedItems.length === 0
                  ? "Chưa chọn sản phẩm"
                  : selectedNetSubtotal >= 30_000_000
                    ? "MIỄN PHÍ"
                    : "Tính theo bản đồ ở bước sau"}
              </span>
            </div>
          </div>

          {selectedItems.length > 0 && selectedNetSubtotal < 30_000_000 && (
            <div className="rounded-xl bg-emerald-50/70 px-3 py-2 text-[11px] text-emerald-800 ring-1 ring-emerald-200/70">
              <p className="flex items-center gap-1.5 font-semibold">
                <Truck className="h-3.5 w-3.5 shrink-0" />
                Chọn thêm{" "}
                <strong className="font-mono tabular-nums">
                  {formatVnd(30_000_000 - selectedNetSubtotal)}
                </strong>{" "}
                để được miễn phí vận chuyển!
              </p>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-emerald-100">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{
                    width: `${Math.min(100, Math.round((selectedNetSubtotal / 30_000_000) * 100))}%`,
                  }}
                />
              </div>
            </div>
          )}

          <div className="flex items-baseline justify-between border-t border-slate-100 pt-3">
            <span className="text-sm font-bold text-[#0F172A]">Tổng thanh toán:</span>
            <span className="font-mono text-xl font-extrabold text-[#E11D48] tabular-nums">
              {formatVnd(selectedNetSubtotal)}
            </span>
          </div>

          {selectedItems.length === 0 ? (
            <button
              type="button"
              disabled
              className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg bg-slate-200 px-4 py-3 text-sm font-bold text-slate-500"
            >
              Hãy tick chọn sản phẩm muốn mua
            </button>
          ) : (
            <Link
              href={checkoutHref}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#E11D48] px-4 py-3 text-sm font-bold text-white transition-all hover:bg-[#BE123C] active:scale-95"
            >
              Mua hàng ({selectedQtyCount} SP)
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </aside>
    </div>
  );
}
