"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Calculator,
  CheckCircle2,
  CreditCard,
  Loader2,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Truck,
  Wallet,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth, useCart } from "@/components/providers/app-providers";
import type { ShippingQuote } from "@/components/map/ShippingMap";
import { formatVnd } from "@/lib/format";
import { trackEvent } from "@/lib/tracker";

const ShippingMap = dynamic(() => import("@/components/map/ShippingMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-72 items-center justify-center rounded-xl border border-slate-800 bg-slate-950 text-xs text-slate-400">
      Đang tải bản đồ OpenStreetMap (Leaflet)...
    </div>
  ),
});

type PaymentMethodType = "VNPAY" | "COD" | "INSTALLMENT";

const INSTALLMENT_TERMS = [
  { months: 3, monthlyRate: 0.0 },
  { months: 6, monthlyRate: 0.008 },
  { months: 9, monthlyRate: 0.011 },
  { months: 12, monthlyRate: 0.013 },
];

export function CheckoutClient({
  initialPaymentStatus,
  initialOrderCode,
}: {
  initialPaymentStatus?: string;
  initialOrderCode?: string;
}) {
  const { items, totalAmount, clearCart } = useCart();
  const { user } = useAuth();

  const [customerName, setCustomerName] = useState<string | null>(null);
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState<string | null>(null);
  const effectiveCustomerName = customerName ?? user?.fullName ?? "";
  const effectiveCustomerEmail = customerEmail ?? user?.email ?? "";
  const [shippingAddress, setShippingAddress] = useState(
    "Quận 1, TP. Hồ Chí Minh",
  );
  const [note, setNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>("VNPAY");

  // Installment state
  const [installmentMonths, setInstallmentMonths] = useState(6);
  const [downPaymentPct, setDownPaymentPct] = useState(30);

  // Map shipping quote
  const [shippingQuote, setShippingQuote] = useState<ShippingQuote>({
    lat: 10.7769,
    lng: 106.7009,
    distanceKm: 11.2,
    shippingFee: 25000,
    estimatedEta: "Giao trong ngày (3 – 5 giờ)",
  });

  // Order / Payment flow state
  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<{
    orderCode: string;
    totalAmount: number;
    demoMode: boolean;
    txnRef: string;
    paid: boolean;
  } | null>(
    initialOrderCode
      ? {
          orderCode: initialOrderCode,
          totalAmount: 0,
          demoMode: false,
          txnRef: "",
          paid: initialPaymentStatus === "success",
        }
      : null,
  );
  const [emailPreviewHtml, setEmailPreviewHtml] = useState<string | null>(null);
  const [sendingEmail, setSendingEmail] = useState(false);

  useEffect(() => {
    if (items.length > 0 && !createdOrder) {
      trackEvent("begin_checkout", { metadata: { itemCount: items.length } });
    }
  }, [items.length, createdOrder]);

  const grandTotal = totalAmount + shippingQuote.shippingFee;

  const installmentPlan = useMemo(() => {
    const term =
      INSTALLMENT_TERMS.find((t) => t.months === installmentMonths) ??
      INSTALLMENT_TERMS[1];
    const downPayment = Math.round((grandTotal * downPaymentPct) / 100);
    const principal = Math.max(0, grandTotal - downPayment);
    const totalInterest = Math.round(principal * term.monthlyRate * term.months);
    const monthlyPayment = Math.round((principal + totalInterest) / term.months);
    return {
      downPayment,
      principal,
      monthlyRatePct: (term.monthlyRate * 100).toFixed(1),
      totalInterest,
      monthlyPayment,
      totalPayable: downPayment + principal + totalInterest,
    };
  }, [grandTotal, installmentMonths, downPaymentPct]);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) {
      toast.error("Giỏ hàng đang trống.");
      return;
    }

    setSubmitting(true);
    try {
      const utmSource =
        typeof window !== "undefined"
          ? sessionStorage.getItem("techforge_utm_source") || "direct"
          : "direct";
      const utmCampaign =
        typeof window !== "undefined"
          ? sessionStorage.getItem("techforge_utm_campaign")
          : null;

      const orderRes = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: effectiveCustomerName,
          customerPhone,
          customerEmail: effectiveCustomerEmail,
          shippingAddress,
          paymentMethod,
          installmentMonths:
            paymentMethod === "INSTALLMENT" ? installmentMonths : null,
          shippingFee: shippingQuote.shippingFee,
          utmSource,
          utmCampaign,
          note,
          items: items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
          })),
        }),
      });

      const orderJson = (await orderRes.json()) as {
        success: boolean;
        error?: string;
        data?: {
          order: { orderCode: string; totalAmount: number };
          payment: { txnRef: string };
        };
      };

      if (!orderJson.success || !orderJson.data) {
        toast.error(orderJson.error || "Không thể tạo đơn hàng.");
        return;
      }

      const orderCode = orderJson.data.order.orderCode;
      const orderTotal = orderJson.data.order.totalAmount;

      if (paymentMethod === "COD" || paymentMethod === "INSTALLMENT") {
        clearCart();
        trackEvent("purchase", {
          metadata: { orderCode, totalAmount: orderTotal, method: paymentMethod },
        });
        setCreatedOrder({
          orderCode,
          totalAmount: orderTotal,
          demoMode: false,
          txnRef: orderJson.data.payment.txnRef,
          paid: true,
        });
        toast.success(`Đặt hàng thành công (${orderCode})!`);
        return;
      }

      // VNPay Sandbox flow
      const vnpRes = await fetch("/api/payment/vnpay/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderCode }),
      });
      const vnpJson = (await vnpRes.json()) as {
        success: boolean;
        error?: string;
        data?: {
          demoMode: boolean;
          paymentUrl?: string;
          txnRef: string;
        };
      };

      if (!vnpJson.success || !vnpJson.data) {
        toast.error(vnpJson.error || "Không thể khởi tạo thanh toán VNPay.");
        return;
      }

      if (!vnpJson.data.demoMode && vnpJson.data.paymentUrl) {
        clearCart();
        window.location.href = vnpJson.data.paymentUrl;
        return;
      }

      setCreatedOrder({
        orderCode,
        totalAmount: orderTotal,
        demoMode: true,
        txnRef: vnpJson.data.txnRef,
        paid: false,
      });
      toast.info("Đơn hàng đã tạo. Vui lòng xác nhận thanh toán Demo VNPay bên dưới.");
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoPay = async (simulateChecksumError: boolean) => {
    if (!createdOrder) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/payment/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderCode: createdOrder.orderCode,
          simulateChecksumError,
        }),
      });
      const json = (await res.json()) as { success: boolean; error?: string };
      if (!json.success) {
        toast.error(json.error || "Thanh toán thất bại.");
        return;
      }
      clearCart();
      trackEvent("purchase", {
        metadata: { orderCode: createdOrder.orderCode, method: "VNPAY_DEMO" },
      });
      setCreatedOrder({ ...createdOrder, paid: true });
      toast.success("Thanh toán Demo VNPay thành công (Checksum Valid)!");
    } catch {
      toast.error("Lỗi khi xác thực thanh toán.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendConfirmEmail = async () => {
    if (!createdOrder) return;
    setSendingEmail(true);
    try {
      const res = await fetch("/api/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "order_confirm",
          to: effectiveCustomerEmail || "customer@techforge.vn",
          customerName: effectiveCustomerName || "Khách hàng TechForge PC",
          orderCode: createdOrder.orderCode,
          totalAmount: createdOrder.totalAmount || grandTotal,
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: { sent: boolean; mode: string; htmlPreview: string };
      };
      if (!json.success || !json.data) {
        toast.error(json.error || "Không thể gửi email.");
        return;
      }
      setEmailPreviewHtml(json.data.htmlPreview);
      toast.success(
        json.data.sent
          ? "Đã gửi email xác nhận qua Resend!"
          : "Đã tạo Email Preview (chưa cấu hình RESEND_API_KEY).",
      );
    } catch {
      toast.error("Lỗi khi gửi email.");
    } finally {
      setSendingEmail(false);
    }
  };

  return (
    <div className="space-y-6">
      {initialPaymentStatus === "checksum_error" && (
        <Card className="border-rose-500/50 bg-rose-950/35">
          <CardContent className="flex items-center gap-3 p-5 text-sm text-rose-200">
            <ShieldAlert className="h-6 w-6 shrink-0 text-rose-400" />
            <div>
              <p className="font-bold text-rose-100">
                Cảnh báo bảo mật: Sai chữ ký checksum / số tiền VNPay!
              </p>
              <p className="text-xs">
                Giao dịch cho đơn hàng <code>{initialOrderCode}</code> đã bị từ chối và ghi nhận vào SecurityLog.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {createdOrder ? (
        <Card className="border-cyan-500/40 bg-slate-900/85">
          <CardContent className="space-y-5 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {createdOrder.paid ? (
                  <CheckCircle2 className="h-8 w-8 text-emerald-400" />
                ) : (
                  <CreditCard className="h-8 w-8 text-cyan-400" />
                )}
                <div>
                  <h2 className="text-xl font-bold text-slate-50">
                    {createdOrder.paid
                      ? "Đơn hàng đã được xác nhận!"
                      : "Chế độ Demo Checkout — Cổng VNPay Sandbox"}
                  </h2>
                  <p className="font-mono text-xs text-slate-400">
                    Mã đơn: <strong className="text-cyan-300">{createdOrder.orderCode}</strong>
                    {createdOrder.txnRef && ` • TxnRef: ${createdOrder.txnRef}`}
                  </p>
                </div>
              </div>

              {createdOrder.totalAmount > 0 && (
                <span className="font-mono text-2xl font-extrabold text-emerald-400">
                  {formatVnd(createdOrder.totalAmount)}
                </span>
              )}
            </div>

            {!createdOrder.paid && createdOrder.demoMode && (
              <div className="space-y-3 rounded-xl border border-amber-500/30 bg-slate-950/80 p-4">
                <p className="text-xs text-amber-200">
                  Chưa cấu hình <code>VNPAY_TMN_CODE</code> / <code>VNPAY_HASH_SECRET</code> trong <code>.env</code>. Bạn có thể hoàn tất luồng thanh toán demo hoặc giả lập tấn công sai chữ ký để kiểm chứng SecurityLog:
                </p>
                <div className="flex flex-wrap gap-3">
                  <Button
                    disabled={submitting}
                    onClick={() => void handleDemoPay(false)}
                    className="gap-2 bg-emerald-500 font-bold text-slate-950 hover:bg-emerald-400"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Thanh toán Demo Thành công
                  </Button>
                  <Button
                    variant="outline"
                    disabled={submitting}
                    onClick={() => void handleDemoPay(true)}
                    className="gap-2 border-rose-500/40 bg-rose-950/40 text-rose-300 hover:bg-rose-900/50"
                  >
                    <ShieldAlert className="h-4 w-4" />
                    Giả lập sai Checksum (Test SecurityLog)
                  </Button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <Button
                variant="outline"
                disabled={sendingEmail}
                onClick={handleSendConfirmEmail}
                className="gap-2 border-cyan-500/40 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20"
              >
                {sendingEmail ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Mail className="h-4 w-4" />
                )}
                Gửi / Xem Email Xác nhận (Resend)
              </Button>
              <Link href="/products">
                <Button variant="outline" className="border-slate-700 bg-slate-950">
                  Tiếp tục mua sắm
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <form onSubmit={handlePlaceOrder} className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            {/* Customer Info */}
            <Card className="border-slate-800 bg-slate-900/75">
              <CardContent className="space-y-4 p-5">
                <h2 className="text-lg font-bold text-slate-50">
                  1. Thông tin người nhận
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="co-name">Họ và tên *</Label>
                    <Input
                      id="co-name"
                      required
                      value={effectiveCustomerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Nguyễn Văn An"
                      className="border-slate-800 bg-slate-950"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="co-phone">Số điện thoại *</Label>
                    <Input
                      id="co-phone"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="0901234567"
                      className="border-slate-800 bg-slate-950"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="co-email">Email nhận hóa đơn &amp; bảo hành</Label>
                  <Input
                    id="co-email"
                    type="email"
                    value={effectiveCustomerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="customer@techforge.vn"
                    className="border-slate-800 bg-slate-950"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="co-address">Địa chỉ giao hàng chi tiết *</Label>
                  <Input
                    id="co-address"
                    required
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="Số nhà, đường, phường/xã, quận/huyện..."
                    className="border-slate-800 bg-slate-950"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="co-note">Ghi chú lắp ráp / giao hàng</Label>
                  <Input
                    id="co-note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Cài sẵn Windows 11, test Stress FurMark trước khi giao..."
                    className="border-slate-800 bg-slate-950"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Leaflet Map */}
            <Card className="border-slate-800 bg-slate-900/75">
              <CardContent className="space-y-4 p-5">
                <h2 className="flex items-center gap-2 text-lg font-bold text-slate-50">
                  <Truck className="h-5 w-5 text-cyan-400" />
                  2. Định vị giao hàng &amp; Tính phí vận chuyển (OpenStreetMap)
                </h2>
                <ShippingMap
                  selectedCoords={{ lat: shippingQuote.lat, lng: shippingQuote.lng }}
                  onChangeQuote={setShippingQuote}
                />
              </CardContent>
            </Card>

            {/* Payment Method & Installment */}
            <Card className="border-slate-800 bg-slate-900/75">
              <CardContent className="space-y-4 p-5">
                <h2 className="text-lg font-bold text-slate-50">
                  3. Phương thức thanh toán
                </h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    {
                      id: "VNPAY" as const,
                      title: "VNPay Sandbox",
                      desc: "HMAC-SHA512 / Demo",
                      icon: CreditCard,
                    },
                    {
                      id: "COD" as const,
                      title: "Thanh toán COD",
                      desc: "Kiểm tra máy khi nhận",
                      icon: Wallet,
                    },
                    {
                      id: "INSTALLMENT" as const,
                      title: "Trả góp 0%–1.3%",
                      desc: "3 / 6 / 9 / 12 tháng",
                      icon: Calculator,
                    },
                  ].map((m) => {
                    const Icon = m.icon;
                    const active = paymentMethod === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPaymentMethod(m.id)}
                        className={`flex flex-col items-start gap-1.5 rounded-xl border p-3.5 text-left transition ${
                          active
                            ? "border-cyan-400 bg-cyan-500/15 text-slate-50"
                            : "border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-700"
                        }`}
                      >
                        <Icon
                          className={`h-5 w-5 ${active ? "text-cyan-400" : "text-slate-500"}`}
                        />
                        <span className="text-sm font-bold">{m.title}</span>
                        <span className="text-[11px] opacity-80">{m.desc}</span>
                      </button>
                    );
                  })}
                </div>

                {paymentMethod === "INSTALLMENT" && (
                  <div className="space-y-4 rounded-xl border border-cyan-500/30 bg-slate-950/80 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-cyan-300">
                        Bảng tính trả góp mô phỏng
                      </span>
                      <Badge variant="outline" className="border-cyan-500/30 font-mono text-xs text-cyan-300">
                        Lãi suất: {installmentPlan.monthlyRatePct}%/tháng
                      </Badge>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-xs text-slate-400">Chọn kỳ hạn (tháng)</Label>
                      <div className="flex gap-2">
                        {INSTALLMENT_TERMS.map((t) => (
                          <Button
                            key={t.months}
                            type="button"
                            size="sm"
                            variant={installmentMonths === t.months ? "default" : "outline"}
                            onClick={() => setInstallmentMonths(t.months)}
                            className={
                              installmentMonths === t.months
                                ? "bg-cyan-500 font-bold text-slate-950"
                                : "border-slate-800 bg-slate-900 text-slate-300"
                            }
                          >
                            {t.months} tháng
                          </Button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-400">Tỷ lệ trả trước</span>
                        <span className="font-mono font-bold text-emerald-400">
                          {downPaymentPct}% ({formatVnd(installmentPlan.downPayment)})
                        </span>
                      </div>
                      <Slider
                        min={20}
                        max={50}
                        step={5}
                        value={[downPaymentPct]}
                        onValueChange={(v) => {
                          if (Array.isArray(v) && typeof v[0] === "number") {
                            setDownPaymentPct(v[0]);
                          }
                        }}
                      />
                    </div>

                    <Table>
                      <TableHeader>
                        <TableRow className="border-slate-800">
                          <TableHead className="text-xs text-slate-400">Khoản mục</TableHead>
                          <TableHead className="text-right text-xs text-slate-400">Số tiền</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody className="font-mono text-xs">
                        <TableRow className="border-slate-800">
                          <TableCell>Trả trước ({downPaymentPct}%)</TableCell>
                          <TableCell className="text-right text-slate-200">
                            {formatVnd(installmentPlan.downPayment)}
                          </TableCell>
                        </TableRow>
                        <TableRow className="border-slate-800">
                          <TableCell>Góp mỗi tháng ({installmentMonths} kỳ)</TableCell>
                          <TableCell className="text-right font-bold text-cyan-400">
                            {formatVnd(installmentPlan.monthlyPayment)} / tháng
                          </TableCell>
                        </TableRow>
                        <TableRow className="border-slate-800">
                          <TableCell>Tổng chênh lệch lãi suất</TableCell>
                          <TableCell className="text-right text-amber-300">
                            +{formatVnd(installmentPlan.totalInterest)}
                          </TableCell>
                        </TableRow>
                        <TableRow className="border-slate-800">
                          <TableCell>Tổng thanh toán sau kỳ hạn</TableCell>
                          <TableCell className="text-right font-bold text-emerald-400">
                            {formatVnd(installmentPlan.totalPayable)}
                          </TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-5">
            <Card className="sticky top-24 border-cyan-500/30 bg-slate-900/85">
              <CardContent className="space-y-4 p-5">
                <h2 className="text-lg font-bold text-slate-50">
                  Đơn hàng của bạn ({items.length} mặt hàng)
                </h2>

                {items.length === 0 ? (
                  <p className="py-6 text-center text-sm text-slate-400">
                    Giỏ hàng trống.{" "}
                    <Link href="/products" className="text-cyan-400 underline">
                      Chọn linh kiện ngay
                    </Link>
                  </p>
                ) : (
                  <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1 text-xs">
                    {items.map((item) => (
                      <div
                        key={item.productId}
                        className="flex items-start justify-between gap-2 border-b border-slate-800/80 pb-2"
                      >
                        <div>
                          <p className="font-medium text-slate-200">{item.name}</p>
                          <p className="font-mono text-[11px] text-slate-400">
                            {item.quantity} × {formatVnd(item.salePrice)}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono font-semibold text-cyan-300">
                          {formatVnd(item.salePrice * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <Separator className="bg-slate-800" />

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-slate-400">
                    <span>Tạm tính</span>
                    <span className="font-mono text-slate-200">{formatVnd(totalAmount)}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Phí vận chuyển ({shippingQuote.distanceKm} km)</span>
                    <span className="font-mono text-emerald-400">
                      {shippingQuote.shippingFee === 0
                        ? "Miễn phí"
                        : formatVnd(shippingQuote.shippingFee)}
                    </span>
                  </div>
                </div>

                <Separator className="bg-slate-800" />

                <div className="flex items-baseline justify-between">
                  <span className="font-semibold text-slate-200">Tổng thanh toán</span>
                  <span className="font-mono text-2xl font-extrabold text-cyan-400">
                    {formatVnd(grandTotal)}
                  </span>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={submitting || items.length === 0}
                  className="w-full gap-2 bg-cyan-500 font-bold text-slate-950 hover:bg-cyan-400"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" />
                  )}
                  {submitting ? "Đang tạo đơn hàng..." : "Xác nhận & Đặt hàng"}
                </Button>
              </CardContent>
            </Card>
          </div>
        </form>
      )}

      <Dialog
        open={Boolean(emailPreviewHtml)}
        onOpenChange={(open) => !open && setEmailPreviewHtml(null)}
      >
        <DialogContent className="max-h-[85vh] overflow-hidden border-slate-800 bg-slate-950 text-slate-100 sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-cyan-400">
              Xem trước Email Xác nhận Đơn hàng (React Email)
            </DialogTitle>
          </DialogHeader>
          {emailPreviewHtml && (
            <iframe
              title="Email Preview"
              srcDoc={emailPreviewHtml}
              className="h-[60vh] w-full rounded-xl border border-slate-800 bg-white"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
