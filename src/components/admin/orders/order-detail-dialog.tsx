
"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  PROCESSING: "Đang xử lý",
  SHIPPED: "Đang giao hàng",
  DELIVERED: "Đã giao hàng",
  CANCELLED: "Đã hủy",
};

const PAYMENT_LABELS: Record<string, string> = {
  PENDING: "Chờ thanh toán",
  SUCCESS: "Thành công",
  FAILED: "Thất bại",
  REFUNDED: "Đã hoàn tiền",
};

const NEXT_STATUS: Record<string, string[]> = {
  PENDING: ["CONFIRMED"],
  CONFIRMED: ["PROCESSING"],
  PROCESSING: ["SHIPPED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

interface OrderItem {
  id: string;
  quantity: number;
  unitPrice: number;
  unitCost?: number;
  lineRevenue: number;
  lineCost?: number;
  product: {
    id: string;
    sku: string;
    name: string;
    brand: string | null;
  };
}

interface Payment {
  id: string;
  txnRef: string;
  amount: number;
  status: string;
  checksumValid: boolean;
  paidAt: string | null;
  createdAt: string;
}

interface OrderDetail {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  shippingAddress: string;
  status: string;
  paymentMethod: string;
  installmentMonths: number | null;
  totalAmount: number;
  source: string;
  utmSource: string | null;
  utmCampaign: string | null;
  note: string | null;
  createdAt: string;
  updatedAt: string;
  build: {
    id: string;
    buildName: string;
    shareCode: string;
    totalWattage: number;
    isCompatible: boolean;
  } | null;
  items: OrderItem[];
  payments: Payment[];
  summary: {
    totalQuantity: number;
    totalRevenue: number;
    totalCost?: number;
    grossProfit?: number;
    grossMargin?: number;
  };
}

interface OrderDetailDialogProps {
  orderId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated: () => void;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(value);
}

function formatDate(value: string | null) {
  return value
    ? new Date(value).toLocaleString("vi-VN")
    : "—";
}

export default function OrderDetailDialog({
  orderId,
  open,
  onOpenChange,
  onUpdated,
}: OrderDetailDialogProps) {
  const [order, setOrder] =
    useState<OrderDetail | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [nextStatus, setNextStatus] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!open || !orderId) return;

    const controller = new AbortController();

    async function loadDetail() {
      setLoading(true);
      setError("");
      setOrder(null);
      setNextStatus("");

      try {
        const response = await fetch(
          `/api/admin/orders/${encodeURIComponent(
            orderId!
          )}`,
          {
            signal: controller.signal,
            cache: "no-store",
          }
        );

        const result = await response.json();

        if (
          !response.ok ||
          !result.success ||
          !result.data?.order
        ) {
          throw new Error(
            result.error ??
              "Không thể tải chi tiết đơn hàng."
          );
        }

        if (!controller.signal.aborted) {
          setOrder(result.data.order);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Đã xảy ra lỗi."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadDetail();

    return () => controller.abort();
  }, [open, orderId, refreshKey]);

  async function handleUpdateStatus() {
    if (!order || !nextStatus || saving) return;

    const allowed = NEXT_STATUS[order.status] ?? [];

    if (!allowed.includes(nextStatus)) {
      setError("Chuyển trạng thái không hợp lệ.");
      return;
    }

    const confirmed = window.confirm(
      `Xác nhận chuyển đơn ${order.orderCode} sang trạng thái "${
        STATUS_LABELS[nextStatus]
      }"?`
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/orders/${encodeURIComponent(
          order.id
        )}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: nextStatus,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error ??
            "Không thể cập nhật trạng thái."
        );
      }

      setMessage(
        "Cập nhật trạng thái đơn hàng thành công."
      );

      setNextStatus("");
      setRefreshKey((previous) => previous + 1);
      onUpdated();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Đã xảy ra lỗi."
      );
    } finally {
      setSaving(false);
    }
  }

  const allowedStatuses = order
    ? NEXT_STATUS[order.status] ?? []
    : [];

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (saving) return;

        if (!value) {
          setMessage("");
          setError("");
        }

        onOpenChange(value);
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle>
            Chi tiết đơn hàng
            {order ? ` — ${order.orderCode}` : ""}
          </DialogTitle>

          <DialogDescription>
            Thông tin khách hàng, linh kiện, thanh toán
            và trạng thái xử lý đơn hàng.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="rounded-md border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-500">
            {error}
          </div>
        )}

        {message && (
          <div className="rounded-md border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-500">
            {message}
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-muted-foreground">
            Đang tải chi tiết đơn hàng...
          </div>
        ) : order ? (
          <div className="space-y-6">
            <section className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2 rounded-lg border p-4">
                <h3 className="font-semibold">
                  Thông tin khách hàng
                </h3>

                <p className="text-sm">
                  Họ tên: {order.customerName}
                </p>

                <p className="text-sm">
                  SĐT: {order.customerPhone}
                </p>

                <p className="text-sm">
                  Email: {order.customerEmail ?? "—"}
                </p>

                <p className="text-sm">
                  Địa chỉ: {order.shippingAddress}
                </p>

                <p className="text-sm">
                  Ghi chú: {order.note ?? "—"}
                </p>
              </div>

              <div className="space-y-2 rounded-lg border p-4">
                <h3 className="font-semibold">
                  Thông tin đơn hàng
                </h3>

                <div className="flex items-center gap-2 text-sm">
                  Trạng thái:
                  <Badge variant="outline">
                    {STATUS_LABELS[order.status] ??
                      order.status}
                  </Badge>
                </div>

                <p className="text-sm">
                  Thanh toán: {order.paymentMethod}
                </p>

                {order.installmentMonths !== null && (
                  <p className="text-sm">
                    Kỳ hạn: {order.installmentMonths} tháng
                  </p>
                )}

                <p className="text-sm">
                  Nguồn:{" "}
                  {order.source === "BUILD_PC"
                    ? "Build PC"
                    : "Không qua Build PC"}
                </p>

                <p className="text-sm">
                  UTM Source: {order.utmSource ?? "—"}
                </p>

                <p className="text-sm">
                  UTM Campaign:{" "}
                  {order.utmCampaign ?? "—"}
                </p>

                <p className="text-sm">
                  Ngày tạo: {formatDate(order.createdAt)}
                </p>

                <p className="text-sm">
                  Cập nhật: {formatDate(order.updatedAt)}
                </p>
              </div>
            </section>

            {order.build && (
              <section className="space-y-2 rounded-lg border p-4">
                <h3 className="font-semibold">
                  Cấu hình Build PC
                </h3>

                <p className="text-sm">
                  Tên cấu hình: {order.build.buildName}
                </p>

                <p className="text-sm">
                  Mã chia sẻ: {order.build.shareCode}
                </p>

                <p className="text-sm">
                  Công suất: {order.build.totalWattage} W
                </p>

                <p className="text-sm">
                  Tương thích:{" "}
                  {order.build.isCompatible
                    ? "Có"
                    : "Không"}
                </p>
              </section>
            )}

            <section className="space-y-3">
              <h3 className="font-semibold">
                Danh sách linh kiện
              </h3>

              <div className="overflow-x-auto rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Sản phẩm</TableHead>
                      <TableHead>SKU</TableHead>
                      <TableHead className="text-right">
                        SL
                      </TableHead>
                      <TableHead className="text-right">
                        Đơn giá
                      </TableHead>
                      <TableHead className="text-right">
                        Thành tiền
                      </TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {order.items.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={5}
                          className="py-6 text-center text-muted-foreground"
                        >
                          Đơn hàng không có linh kiện.
                        </TableCell>
                      </TableRow>
                    ) : (
                      order.items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>
                            {item.product.name}
                          </TableCell>

                          <TableCell>
                            {item.product.sku}
                          </TableCell>

                          <TableCell className="text-right">
                            {item.quantity}
                          </TableCell>

                          <TableCell className="whitespace-nowrap text-right">
                            {formatCurrency(item.unitPrice)}
                          </TableCell>

                          <TableCell className="whitespace-nowrap text-right">
                            {formatCurrency(
                              item.lineRevenue
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </section>

            <section className="space-y-3 rounded-lg border p-4">
              <h3 className="font-semibold">
                Tổng hợp giá trị đơn hàng
              </h3>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <p className="text-xs text-muted-foreground">
                    Tổng số linh kiện
                  </p>

                  <p className="font-semibold">
                    {order.summary.totalQuantity}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">
                    Giá trị linh kiện
                  </p>

                  <p className="font-semibold">
                    {formatCurrency(
                      order.summary.totalRevenue
                    )}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">
                    Tổng tiền đơn hàng
                  </p>

                  <p className="font-semibold">
                    {formatCurrency(order.totalAmount)}
                  </p>
                </div>

                {typeof order.summary.totalCost ===
                  "number" && (
                  <div>
                    <p className="text-xs text-muted-foreground">
                      Tổng giá vốn
                    </p>

                    <p className="font-semibold">
                      {formatCurrency(
                        order.summary.totalCost
                      )}
                    </p>
                  </div>
                )}

                {typeof order.summary.grossProfit ===
                  "number" && (
                  <div>
                    <p className="text-xs text-muted-foreground">
                      Lợi nhuận gộp
                    </p>

                    <p className="font-semibold">
                      {formatCurrency(
                        order.summary.grossProfit
                      )}
                    </p>
                  </div>
                )}

                {typeof order.summary.grossMargin ===
                  "number" && (
                  <div>
                    <p className="text-xs text-muted-foreground">
                      Biên lợi nhuận gộp
                    </p>

                    <p className="font-semibold">
                      {order.summary.grossMargin.toFixed(
                        2
                      )}
                      %
                    </p>
                  </div>
                )}
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="font-semibold">
                Lịch sử thanh toán
              </h3>

              <div className="overflow-x-auto rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mã giao dịch</TableHead>
                      <TableHead>Số tiền</TableHead>
                      <TableHead>Trạng thái</TableHead>
                      <TableHead>Checksum</TableHead>
                      <TableHead>Thời gian</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {order.payments.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={5}
                          className="py-6 text-center text-muted-foreground"
                        >
                          Chưa có giao dịch thanh toán.
                        </TableCell>
                      </TableRow>
                    ) : (
                      order.payments.map((payment) => (
                        <TableRow key={payment.id}>
                          <TableCell>
                            {payment.txnRef}
                          </TableCell>

                          <TableCell className="whitespace-nowrap">
                            {formatCurrency(payment.amount)}
                          </TableCell>

                          <TableCell>
                            <Badge variant="outline">
                              {PAYMENT_LABELS[
                                payment.status
                              ] ?? payment.status}
                            </Badge>
                          </TableCell>

                          <TableCell>
                            {payment.checksumValid
                              ? "Hợp lệ"
                              : "Chưa xác thực"}
                          </TableCell>

                          <TableCell className="whitespace-nowrap">
                            {formatDate(
                              payment.paidAt ??
                                payment.createdAt
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </section>

            <section className="space-y-3 rounded-lg border p-4">
              <h3 className="font-semibold">
                Cập nhật trạng thái
              </h3>

              {allowedStatuses.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Đơn hàng đã ở trạng thái kết thúc,
                  không thể chuyển tiếp.
                </p>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  <Select
                    value={nextStatus}
                    onValueChange={(value) =>
                      setNextStatus(value ?? "")
                    }
                    disabled={saving}
                  >
                    <SelectTrigger className="w-full sm:w-64">
                      <SelectValue>
                        {nextStatus
                          ? STATUS_LABELS[nextStatus]
                          : "Chọn trạng thái tiếp theo"}
                      </SelectValue>
                    </SelectTrigger>

                    <SelectContent>
                      {allowedStatuses.map((status) => (
                        <SelectItem
                          key={status}
                          value={status}
                        >
                          {STATUS_LABELS[status]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Button
                    onClick={handleUpdateStatus}
                    disabled={!nextStatus || saving}
                  >
                    {saving
                      ? "Đang cập nhật..."
                      : "Cập nhật trạng thái"}
                  </Button>
                </div>
              )}
            </section>
          </div>
        ) : null}

        <div className="flex justify-end">
          <Button
            variant="outline"
            disabled={saving}
            onClick={() => {
              setMessage("");
              onOpenChange(false);
            }}
          >
            Đóng
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
