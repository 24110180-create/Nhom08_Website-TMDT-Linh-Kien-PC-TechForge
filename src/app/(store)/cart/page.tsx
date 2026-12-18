"use client";

import React, { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Mail,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
  readPreferredSegment,
  useAuth,
  useCart,
} from "@/components/providers/app-providers";
import { formatVnd } from "@/lib/format";

function subscribeNoop() {
  return () => {};
}

export default function CartPage() {
  const { items, totalItems, totalAmount, updateQuantity, removeItem, clearCart } =
    useCart();
  const { user } = useAuth();

  const savedSegment = useSyncExternalStore(
    subscribeNoop,
    readPreferredSegment,
    () => null,
  );
  const segment = savedSegment ?? "GAMING";
  const voucherCode =
    segment === "WORKSTATION"
      ? "TF-WORK15"
      : segment === "OFFICE"
        ? "TF-OFFICE5"
        : "TF-GAMING10";

  const [emailPreview, setEmailPreview] = useState<string | null>(null);
  const [sendingEmail, setSendingEmail] = useState(false);

  const handlePreviewRemarketingEmail = async () => {
    setSendingEmail(true);
    try {
      const res = await fetch("/api/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "remarketing",
          to: user?.email || "customer@techforge.vn",
          customerName: user?.fullName || "Khách hàng TechForge PC",
          targetSegment: segment,
          voucherCode,
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: { sent: boolean; htmlPreview: string };
      };
      if (!json.success || !json.data) {
        toast.error(json.error || "Không thể tạo email remarketing.");
        return;
      }
      setEmailPreview(json.data.htmlPreview);
      toast.success(
        json.data.sent
          ? "Đã gửi email Remarketing qua Resend!"
          : "Đã tạo Email Remarketing Preview!",
      );
    } catch {
      toast.error("Lỗi kết nối máy chủ email.");
    } finally {
      setSendingEmail(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-50 sm:text-3xl">
            Giỏ hàng của bạn
          </h1>
          <p className="text-sm text-slate-400">
            Hiện có {totalItems} sản phẩm trong giỏ hàng
          </p>
        </div>

        {items.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={clearCart}
            className="gap-1.5 border-rose-500/30 bg-slate-900 text-rose-300 hover:bg-rose-500/10"
          >
            <Trash2 className="h-4 w-4" />
            Xóa giỏ hàng
          </Button>
        )}
      </div>

      {/* Remarketing Voucher Banner */}
      <Card className="border-emerald-500/35 bg-gradient-to-r from-emerald-950/35 via-slate-900 to-cyan-950/35">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="gap-1 border border-emerald-500/40 bg-emerald-500/15 text-emerald-300">
                <Sparkles className="h-3 w-3" />
                Voucher Remarketing • {segment}
              </Badge>
              <Badge className="border border-cyan-500/40 bg-cyan-500/15 font-mono text-cyan-300">
                {voucherCode}
              </Badge>
            </div>
            <p className="text-xs text-slate-300">
              Ưu đãi cá nhân hóa theo phân khúc cấu hình gần nhất của bạn. Miễn phí lắp ráp &amp; cân màu/test tải 12h.
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            disabled={sendingEmail}
            onClick={handlePreviewRemarketingEmail}
            className="shrink-0 gap-1.5 border-emerald-500/40 bg-slate-950 text-xs text-emerald-300 hover:bg-emerald-500/15"
          >
            <Mail className="h-3.5 w-3.5" />
            {sendingEmail ? "Đang tạo..." : "Xem Email Remarketing"}
          </Button>
        </CardContent>
      </Card>

      {items.length === 0 ? (
        <Card className="border-slate-800 bg-slate-900/60 py-14 text-center">
          <CardContent className="space-y-4">
            <ShoppingBag className="mx-auto h-12 w-12 text-slate-600" />
            <p className="text-lg font-semibold text-slate-200">
              Giỏ hàng đang trống
            </p>
            <p className="text-sm text-slate-400">
              Hãy chọn linh kiện hoặc lắp ráp cấu hình hoàn chỉnh trong Build PC Studio.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link href="/build-pc">
                <Button className="gap-2 bg-cyan-500 font-semibold text-slate-950 hover:bg-cyan-400">
                  <Wrench className="h-4 w-4" />
                  Mở Build PC Studio
                </Button>
              </Link>
              <Link href="/products">
                <Button variant="outline" className="border-slate-700 bg-slate-950">
                  Xem danh mục linh kiện
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            {items.map((item) => (
              <Card
                key={item.productId}
                className="border-slate-800/80 bg-slate-900/75"
              >
                <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      item.imageUrl ||
                      `/images/products/${item.categoryCode.toLowerCase()}.jpg`
                    }
                    alt={item.name}
                    className="h-20 w-28 shrink-0 rounded-lg border border-slate-800 object-cover"
                  />

                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge className="border border-cyan-500/30 bg-cyan-500/10 font-mono text-[10px] text-cyan-300">
                        {item.categoryCode}
                      </Badge>
                      <span className="font-mono text-xs text-slate-400">
                        {item.sku}
                      </span>
                    </div>
                    <Link
                      href={`/products/${item.slug}`}
                      className="line-clamp-2 text-sm font-semibold text-slate-100 hover:text-cyan-300"
                    >
                      {item.name}
                    </Link>
                    <p className="font-mono text-sm font-bold text-cyan-400">
                      {formatVnd(item.salePrice)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                    <div className="flex items-center rounded-lg border border-slate-800 bg-slate-950">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.productId, item.quantity - 1)
                        }
                        className="p-2 text-slate-300 hover:text-white"
                        aria-label="Giảm số lượng"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-8 text-center font-mono text-sm font-semibold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.productId, item.quantity + 1)
                        }
                        className="p-2 text-slate-300 hover:text-white"
                        aria-label="Tăng số lượng"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm font-bold text-emerald-400">
                        {formatVnd(item.salePrice * item.quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId)}
                        className="text-slate-500 hover:text-rose-400"
                        aria-label="Xóa sản phẩm"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="lg:col-span-4">
            <Card className="sticky top-24 border-cyan-500/30 bg-slate-900/80">
              <CardContent className="space-y-4 p-5">
                <h2 className="text-lg font-bold text-slate-50">
                  Tóm tắt đơn hàng
                </h2>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-slate-400">
                    <span>Số lượng linh kiện</span>
                    <span className="font-mono text-slate-200">{totalItems}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Phí lắp ráp &amp; test</span>
                    <span className="font-mono text-emerald-400">Miễn phí</span>
                  </div>
                </div>
                <Separator className="bg-slate-800" />
                <div className="flex items-baseline justify-between">
                  <span className="font-semibold text-slate-200">Tổng thanh toán</span>
                  <span className="font-mono text-2xl font-extrabold text-cyan-400">
                    {formatVnd(totalAmount)}
                  </span>
                </div>
                <Link href="/checkout" className="block">
                  <Button className="w-full gap-2 bg-cyan-500 font-bold text-slate-950 hover:bg-cyan-400">
                    Tiến hành thanh toán
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      <Dialog
        open={Boolean(emailPreview)}
        onOpenChange={(open) => !open && setEmailPreview(null)}
      >
        <DialogContent className="max-h-[85vh] overflow-hidden border-slate-800 bg-slate-950 text-slate-100 sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-emerald-400">
              Email Remarketing Preview ({segment})
            </DialogTitle>
          </DialogHeader>
          {emailPreview && (
            <iframe
              title="Remarketing Email Preview"
              srcDoc={emailPreview}
              className="h-[60vh] w-full rounded-xl border border-slate-800 bg-white"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
