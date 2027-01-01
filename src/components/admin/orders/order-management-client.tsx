
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import OrderDetailDialog from "./order-detail-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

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

import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Eye,
} from "lucide-react";

const STATUS_LABELS: Record<string, string> = {
  ALL: "Tất cả trạng thái",
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  PROCESSING: "Đang xử lý",
  SHIPPED: "Đang giao hàng",
  DELIVERED: "Đã giao hàng",
  CANCELLED: "Đã hủy",
};

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  ALL: "Tất cả phương thức",
  COD: "COD",
  VNPAY: "VNPAY",
  INSTALLMENT: "Trả góp",
};

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  ALL: "Tất cả giao dịch",
  PENDING: "Chờ thanh toán",
  SUCCESS: "Thành công",
  FAILED: "Thất bại",
  REFUNDED: "Đã hoàn tiền",
};

const SOURCE_LABELS: Record<string, string> = {
  ALL: "Tất cả nguồn đơn",
  BUILD_PC: "Build PC",
  DIRECT: "Không qua Build PC",
};

const SORT_LABELS: Record<string, string> = {
  newest: "Mới nhất",
  oldest: "Cũ nhất",
  amount_desc: "Tổng tiền giảm dần",
  amount_asc: "Tổng tiền tăng dần",
};

const STATUS_COLORS: Record<string, string> = {
  PENDING:
    "border-yellow-500/30 bg-yellow-500/10 text-yellow-500",
  CONFIRMED:
    "border-blue-500/30 bg-blue-500/10 text-blue-500",
  PROCESSING:
    "border-purple-500/30 bg-purple-500/10 text-purple-500",
  SHIPPED:
    "border-cyan-500/30 bg-cyan-500/10 text-cyan-500",
  DELIVERED:
    "border-green-500/30 bg-green-500/10 text-green-500",
  CANCELLED:
    "border-red-500/30 bg-red-500/10 text-red-500",
};

interface Payment {
  id: string;
  status: string;
  amount: number;
  createdAt: string;
  paidAt: string | null;
}

interface Order {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  status: string;
  paymentMethod: string;
  totalAmount: number;
  source: string;
  itemCount: number;
  createdAt: string;
  payments: Payment[];
}

interface OrdersResponse {
  success: boolean;
  error?: string;
  data?: {
    items: Order[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

const PAGE_SIZE = 10;

function formatCurrency(value: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(value);
}

function formatDate(value: string) {
  return new Date(value).toLocaleString("vi-VN");
}

interface FilterSelectProps {
  value: string;
  labels: Record<string, string>;
  onChange: (value: string) => void;
}

function FilterSelect({
  value,
  labels,
  onChange,
}: FilterSelectProps) {
  return (
    <Select
      value={value}
      onValueChange={(nextValue) => {
        if (nextValue !== null) {
          onChange(nextValue);
        }
      }}
    >
      <SelectTrigger className="w-full">
        <SelectValue>
          {labels[value] ?? value}
        </SelectValue>
      </SelectTrigger>

      <SelectContent>
        {Object.entries(labels).map(([key, label]) => (
          <SelectItem key={key} value={key}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export default function OrderManagementClient() {
  const [orders, setOrders] = useState<Order[]>([]);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [status, setStatus] = useState("ALL");
  const [paymentMethod, setPaymentMethod] =
    useState("ALL");
  const [paymentStatus, setPaymentStatus] =
    useState("ALL");
  const [source, setSource] = useState("ALL");
  const [sort, setSort] = useState("newest");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedOrderId, setSelectedOrderId] =
    useState<string | null>(null);

  const [detailOpen, setDetailOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadOrders() {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_SIZE),
          q: search,
          status,
          paymentMethod,
          paymentStatus,
          source,
          sort,
        });

        const response = await fetch(
          `/api/admin/orders?${params.toString()}`,
          {
            signal: controller.signal,
            cache: "no-store",
          }
        );

        const result: OrdersResponse =
          await response.json();

        if (
          !response.ok ||
          !result.success ||
          !result.data
        ) {
          throw new Error(
            result.error ??
              "Không thể tải danh sách đơn hàng."
          );
        }

        if (controller.signal.aborted) {
          return;
        }

        const pagination = result.data.pagination;

        if (
          page > Math.max(1, pagination.totalPages)
        ) {
          setPage(
            Math.max(1, pagination.totalPages)
          );
          return;
        }

        setOrders(result.data.items);
        setTotal(pagination.total);
        setTotalPages(pagination.totalPages);
      } catch (err) {
        if (controller.signal.aborted) {
          return;
        }

        setOrders([]);
        setTotal(0);
        setTotalPages(0);

        setError(
          err instanceof Error
            ? err.message
            : "Đã xảy ra lỗi."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadOrders();

    return () => controller.abort();
  }, [
    page,
    search,
    status,
    paymentMethod,
    paymentStatus,
    source,
    sort,
    refreshKey,
  ]);

  function handleSearch() {
    setPage(1);
    setSearch(searchInput.trim());
  }

  function resetFilters() {
    setSearchInput("");
    setSearch("");
    setStatus("ALL");
    setPaymentMethod("ALL");
    setPaymentStatus("ALL");
    setSource("ALL");
    setSort("newest");
    setPage(1);
  }

  function refreshOrders() {
    setRefreshKey((previous) => previous + 1);
  }

  return (
    <main className="container mx-auto space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Quản lý đơn hàng
          </h1>

          <p className="mt-1 text-muted-foreground">
            Theo dõi và xử lý đơn hàng TechForge PC.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/">
            <Button variant="outline">
              Về cửa hàng
            </Button>
          </Link>

          <Button
            variant="outline"
            onClick={refreshOrders}
            disabled={loading}
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${
                loading ? "animate-spin" : ""
              }`}
            />
            Làm mới
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            Bộ lọc đơn hàng
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          <form
            className="flex flex-wrap gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              handleSearch();
            }}
          >
            <Input
              className="min-w-48 flex-1"
              placeholder="Tìm mã đơn, tên, SĐT, email..."
              value={searchInput}
              maxLength={191}
              onChange={(event) =>
                setSearchInput(event.target.value)
              }
            />

            <Button type="submit">
              <Search className="mr-2 h-4 w-4" />
              Tìm kiếm
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={resetFilters}
            >
              Đặt lại
            </Button>
          </form>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            <FilterSelect
              value={status}
              labels={STATUS_LABELS}
              onChange={(value) => {
                setStatus(value);
                setPage(1);
              }}
            />

            <FilterSelect
              value={paymentMethod}
              labels={PAYMENT_METHOD_LABELS}
              onChange={(value) => {
                setPaymentMethod(value);
                setPage(1);
              }}
            />

            <FilterSelect
              value={paymentStatus}
              labels={PAYMENT_STATUS_LABELS}
              onChange={(value) => {
                setPaymentStatus(value);
                setPage(1);
              }}
            />

            <FilterSelect
              value={source}
              labels={SOURCE_LABELS}
              onChange={(value) => {
                setSource(value);
                setPage(1);
              }}
            />

            <FilterSelect
              value={sort}
              labels={SORT_LABELS}
              onChange={(value) => {
                setSort(value);
                setPage(1);
              }}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            Danh sách đơn hàng ({total})
          </CardTitle>
        </CardHeader>

        <CardContent>
          {error && (
            <div className="mb-4 rounded-md border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-500">
              {error}
            </div>
          )}

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã đơn hàng</TableHead>
                  <TableHead>Khách hàng</TableHead>
                  <TableHead>Nguồn đơn</TableHead>
                  <TableHead>Thanh toán</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead className="text-right">
                    Tổng tiền
                  </TableHead>
                  <TableHead>Ngày tạo</TableHead>
                  <TableHead className="text-right">
                    Thao tác
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="h-32 text-center text-muted-foreground"
                    >
                      Đang tải danh sách đơn hàng...
                    </TableCell>
                  </TableRow>
                ) : orders.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="h-32 text-center text-muted-foreground"
                    >
                      Không tìm thấy đơn hàng.
                    </TableCell>
                  </TableRow>
                ) : (
                  orders.map((order) => {
                    const latestPayment =
                      order.payments[0];

                    return (
                      <TableRow key={order.id}>
                        <TableCell className="whitespace-nowrap font-medium">
                          {order.orderCode}

                          <div className="text-xs text-muted-foreground">
                            {order.itemCount} dòng sản phẩm
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="font-medium">
                            {order.customerName}
                          </div>

                          <div className="text-xs text-muted-foreground">
                            {order.customerPhone}
                          </div>
                        </TableCell>

                        <TableCell>
                          <Badge variant="outline">
                            {SOURCE_LABELS[order.source] ??
                              order.source}
                          </Badge>
                        </TableCell>

                        <TableCell>
                          <div>
                            {PAYMENT_METHOD_LABELS[
                              order.paymentMethod
                            ] ?? order.paymentMethod}
                          </div>

                          <div className="text-xs text-muted-foreground">
                            {latestPayment
                              ? PAYMENT_STATUS_LABELS[
                                  latestPayment.status
                                ] ?? latestPayment.status
                              : "Chưa có giao dịch"}
                          </div>
                        </TableCell>

                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              STATUS_COLORS[order.status] ??
                              ""
                            }
                          >
                            {STATUS_LABELS[order.status] ??
                              order.status}
                          </Badge>
                        </TableCell>

                        <TableCell className="whitespace-nowrap text-right font-medium">
                          {formatCurrency(
                            order.totalAmount
                          )}
                        </TableCell>

                        <TableCell className="whitespace-nowrap text-sm">
                          {formatDate(order.createdAt)}
                        </TableCell>

                        <TableCell className="text-right">
                          <Button
  size="sm"
  variant="outline"
  onClick={() => {
    setSelectedOrderId(order.id);
    setDetailOpen(true);
  }}
>
  <Eye className="mr-1 h-4 w-4" />
  Chi tiết
</Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {total > 0
                ? `Hiển thị ${
                    (page - 1) * PAGE_SIZE + 1
                  }–${Math.min(
                    page * PAGE_SIZE,
                    total
                  )} / ${total} đơn hàng`
                : "0 đơn hàng"}
            </p>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1 || loading}
                onClick={() =>
                  setPage((previous) => previous - 1)
                }
              >
                <ChevronLeft className="h-4 w-4" />
                Trước
              </Button>

              <span className="text-sm">
                {page} / {Math.max(1, totalPages)}
              </span>

              <Button
                variant="outline"
                size="sm"
                disabled={
                  page >= totalPages || loading
                }
                onClick={() =>
                  setPage((previous) => previous + 1)
                }
              >
                Sau
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
      <OrderDetailDialog
  orderId={selectedOrderId}
  open={detailOpen}
  onOpenChange={setDetailOpen}
  onUpdated={refreshOrders}
/>
    </main>
  );
}
