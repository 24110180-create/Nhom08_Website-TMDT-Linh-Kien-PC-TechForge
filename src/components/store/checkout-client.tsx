"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  QrCode,
  ShieldCheck,
  Tag,
} from "lucide-react";
import type { CatalogItem } from "@/components/store/products-catalog";

interface CartEntry {
  slug: string;
  qty: number;
}

interface CheckoutClientProps {
  items: CatalogItem[];
}

function formatVnd(amount: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(amount)}â‚«`;
}

function readCart(): CartEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem("techforge_cart");
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CartEntry[];
    return Array.isArray(parsed)
      ? parsed.filter((x) => x && typeof x.slug === "string" && Number(x.qty) > 0)
      : [];
  } catch {
    return [];
  }
}

export function CheckoutClient({ items }: CheckoutClientProps) {
  const router = useRouter();
  const [entries] = useState<CartEntry[]>(() => readCart());
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [voucher, setVoucher] = useState("");
  const [discountRate, setDiscountRate] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<"BANK_QR" | "COD">("BANK_QR");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const bySlug = useMemo(() => {
    const map = new Map<string, CatalogItem>();
    for (const item of items) map.set(item.slug, item);
    return map;
  }, [items]);

  const rows = useMemo(
    () =>
      entries
        .map((e) => {
          const item = bySlug.get(e.slug);
          if (!item) return null;
          const unitPrice = item.promoPrice ?? item.price;
          return { entry: e, item, unitPrice, lineTotal: unitPrice * e.qty };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x)),
    [entries, bySlug]
  );

  const subtotal = rows.reduce((sum, r) => sum + r.lineTotal, 0);
  const discountAmount = Math.round(subtotal * discountRate);
  const finalTotal = Math.max(0, subtotal - discountAmount);

  function applyVoucher() {
    const code = voucher.trim().toUpperCase();
    if (code === "TECHFORGE10") {
      setDiscountRate(0.1);
      setNotice("ÄÃ£ Ã¡p dá»¥ng mÃ£ TECHFORGE10 (-10%).");
      setError(null);
    } else if (!code) {
      setDiscountRate(0);
      setNotice(null);
    } else {
      setDiscountRate(0);
      setError("MÃ£ voucher khÃ´ng há»£p lá»‡ (thá»­ TECHFORGE10).");
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (rows.length === 0) {
      setError("Giá» hÃ ng Ä‘ang trá»‘ng, vui lÃ²ng thÃªm linh kiá»‡n trÆ°á»›c.");
      return;
    }

    setSubmitting(true);
    const orderPayload = {
      customerName: fullName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      paymentMethod,
      voucherCode: voucher.trim().toUpperCase() || null,
      subtotal,
      discountAmount,
      total: finalTotal,
      items: rows.map((r) => ({
        sku: r.item.sku,
        slug: r.item.slug,
        name: r.item.name,
        qty: r.entry.qty,
        unitPrice: r.unitPrice,
      })),
    };

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderPayload),
      });

      const localOrdersRaw = window.localStorage.getItem("techforge_local_orders");
      const localOrders = localOrdersRaw
        ? (JSON.parse(localOrdersRaw) as Array<Record<string, unknown>>)
        : [];

      const now = new Date();
      const suffix =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase()
          : String(now.getMilliseconds()).padStart(3, "0") + String(localOrders.length + 1).padStart(3, "0");
      const orderCode = `TF-ORD-${suffix}`;
      localOrders.unshift({
        id: orderCode,
        createdAt: now.toISOString(),
        status: res.ok ? "CREATED" : "DRAFT_LOCAL",
        ...orderPayload,
      });
      window.localStorage.setItem("techforge_local_orders", JSON.stringify(localOrders));
      window.localStorage.removeItem("techforge_cart");

      router.push(`/orders?created=${orderCode}`);
      router.refresh();
    } catch {
      setError("KhÃ´ng thá»ƒ gá»­i Ä‘Æ¡n hÃ ng. Vui lÃ²ng thá»­ láº¡i.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6 px-3 py-6 sm:px-5 lg:px-6">
      <div className="flex items-center justify-between">
        <Link
          href="/cart"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-rose-300"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay láº¡i giá» hÃ ng
        </Link>
        <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400">
          <ShieldCheck className="h-4 w-4" />
          Kiá»ƒm tra tÆ°Æ¡ng thÃ­ch miá»…n phÃ­
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-xs font-medium text-rose-200"
        >
          {error}
        </div>
      )}

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          {notice}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6 rounded-2xl border border-slate-800 bg-slate-900/75 p-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-rose-400">
              Checkout
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
              ThÃ´ng tin thanh toÃ¡n
            </h1>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="co-name" className="block text-xs font-semibold text-slate-200">
                Há» vÃ  tÃªn ngÆ°á»i nháº­n
              </label>
              <input
                id="co-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Tráº§n Minh Khoa"
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="co-phone" className="block text-xs font-semibold text-slate-200">
                Sá»‘ Ä‘iá»‡n thoáº¡i
              </label>
              <input
                id="co-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0901 234 567"
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white focus:border-rose-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="co-address" className="block text-xs font-semibold text-slate-200">
              Äá»‹a chá»‰ giao hÃ ng
            </label>
            <textarea
              id="co-address"
              rows={3}
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Sá»‘ nhÃ , Ä‘Æ°á»ng, phÆ°á»ng/xÃ£, quáº­n/huyá»‡n, tá»‰nh/thÃ nh phá»‘"
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white focus:border-rose-500 focus:outline-none"
            />
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold text-slate-200">PhÆ°Æ¡ng thá»©c thanh toÃ¡n</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPaymentMethod("BANK_QR")}
                className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                  paymentMethod === "BANK_QR"
                    ? "border-rose-500 bg-rose-500/10 text-white"
                    : "border-slate-800 bg-slate-950/60 text-slate-300"
                }`}
              >
                <QrCode className="h-5 w-5 text-rose-400" />
                <div>
                  <p className="text-xs font-bold">Chuyá»ƒn khoáº£n VietQR</p>
                  <p className="text-[11px] text-slate-400">XÃ¡c nháº­n nhanh, xuáº¥t VAT</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("COD")}
                className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                  paymentMethod === "COD"
                    ? "border-rose-500 bg-rose-500/10 text-white"
                    : "border-slate-800 bg-slate-950/60 text-slate-300"
                }`}
              >
                <CreditCard className="h-5 w-5 text-emerald-400" />
                <div>
                  <p className="text-xs font-bold">Thanh toÃ¡n khi nháº­n (COD)</p>
                  <p className="text-[11px] text-slate-400">Kiá»ƒm tra hÃ ng trÆ°á»›c khi tráº£</p>
                </div>
              </button>
            </div>
          </div>
        </div>

        <aside className="h-fit space-y-4 rounded-2xl border border-slate-800 bg-slate-900/85 p-6">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            ÄÆ¡n hÃ ng ({rows.reduce((s, r) => s + r.entry.qty, 0)} SP)
          </h2>

          <div className="max-h-60 space-y-2 overflow-y-auto border-y border-slate-800 py-3 text-xs">
            {rows.length === 0 ? (
              <p className="text-slate-400">ChÆ°a cÃ³ sáº£n pháº©m trong giá».</p>
            ) : (
              rows.map(({ entry, item, lineTotal }) => (
                <div key={item.slug} className="flex items-center justify-between gap-2">
                  <span className="truncate text-slate-200">
                    {entry.qty}Ã— {item.name}
                  </span>
                  <span className="shrink-0 font-mono tabular-nums text-slate-300">
                    {formatVnd(lineTotal)}
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="flex gap-2">
            <div className="relative flex-1">
              <Tag className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={voucher}
                onChange={(e) => setVoucher(e.target.value)}
                placeholder="TECHFORGE10"
                className="w-full rounded-xl border border-slate-700 bg-slate-950/75 py-2 pr-3 pl-8 text-xs uppercase text-white focus:border-rose-500 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={applyVoucher}
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-100 hover:border-rose-500/60"
            >
              Ãp dá»¥ng
            </button>
          </div>

          <dl className="space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-slate-400">Táº¡m tÃ­nh</dt>
              <dd className="font-mono tabular-nums text-white">{formatVnd(subtotal)}</dd>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-400">
                <dt>Giáº£m giÃ¡</dt>
                <dd className="font-mono tabular-nums">-{formatVnd(discountAmount)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-800 pt-3">
              <dt className="font-semibold text-slate-200">ThÃ nh tiá»n</dt>
              <dd className="font-mono text-xl font-bold tabular-nums text-rose-400">
                {formatVnd(finalTotal)}
              </dd>
            </div>
          </dl>

          <button
            type="submit"
            disabled={submitting || rows.length === 0}
            className="w-full rounded-xl bg-rose-600 px-4 py-3 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitting ? "Äang táº¡o Ä‘Æ¡n..." : "XÃ¡c nháº­n Ä‘áº·t hÃ ng"}
          </button>
        </aside>
      </form>
    </div>
  );
}