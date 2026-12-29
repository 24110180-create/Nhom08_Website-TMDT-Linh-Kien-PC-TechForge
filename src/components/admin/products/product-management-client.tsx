
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ProductFormDialog, {
  type EditableProduct,
  type ProductCategory,
} from "./product-form-dialog";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(value);
}

const statusOptions = [
  { value: "ALL", label: "Tất cả trạng thái" },
  { value: "ACTIVE", label: "Đang bán" },
  { value: "INACTIVE", label: "Ngừng bán" },
];

export default function ProductManagementClient() {
  const [products, setProducts] = useState<EditableProduct[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [message, setMessage] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] =
    useState<EditableProduct | null>(null);

  const [busyId, setBusyId] = useState<string | null>(null);

  const limit = 10;

  useEffect(() => {
    const controller = new AbortController();

    async function loadProducts() {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(limit),
          q: search,
          category,
          status,
        });

        const response = await fetch(
          `/api/admin/products?${params.toString()}`,
          { signal: controller.signal }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.error || "Không thể tải danh sách sản phẩm."
          );
        }

        if (controller.signal.aborted) return;

        const pagination = result.data.pagination;
        const lastPage = Math.max(1, pagination.totalPages);

        if (page > lastPage) {
          setPage(lastPage);
          return;
        }

        setProducts(result.data.items);
        setCategories(result.data.categories);
        setTotal(pagination.total);
        setTotalPages(lastPage);
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(
            error instanceof Error
              ? error.message
              : "Đã xảy ra lỗi."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadProducts();

    return () => controller.abort();
  }, [page, search, category, status, refreshKey]);

  function refreshProducts() {
    setRefreshKey((previous) => previous + 1);
  }

  function resetFilters() {
    setSearchInput("");
    setSearch("");
    setCategory("ALL");
    setStatus("ALL");
    setPage(1);
  }

  function openCreateForm() {
    setEditingProduct(null);
    setActionError("");
    setMessage("");
    setFormOpen(true);
  }

  async function openEditForm(product: EditableProduct) {
    if (busyId) return;

    setBusyId(product.id);
    setActionError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/products/${product.id}`
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error || "Không thể tải chi tiết sản phẩm."
        );
      }

      setEditingProduct(result.data.product);
      setFormOpen(true);
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Không thể mở biểu mẫu chỉnh sửa."
      );
    } finally {
      setBusyId(null);
    }
  }

  function handleSaved() {
    setMessage(
      editingProduct
        ? "Cập nhật sản phẩm thành công."
        : "Thêm sản phẩm thành công."
    );

    if (!editingProduct) {
      resetFilters();
    }

    refreshProducts();
  }

  async function toggleProductStatus(product: EditableProduct) {
    if (busyId) return;

    const confirmed = window.confirm(
      product.isActive
        ? `Bạn có muốn ngừng bán "${product.name}" không?`
        : `Bạn có muốn kích hoạt lại "${product.name}" không?`
    );

    if (!confirmed) return;

    setBusyId(product.id);
    setActionError("");
    setMessage("");

    try {
      const url = `/api/admin/products/${product.id}`;

      const response = await fetch(
        url,
        product.isActive
          ? {
              method: "DELETE",
            }
          : {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                isActive: true,
              }),
            }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error || "Không thể thay đổi trạng thái."
        );
      }

      setMessage(
        product.isActive
          ? "Đã ngừng bán sản phẩm."
          : "Đã kích hoạt lại sản phẩm."
      );

      refreshProducts();
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Đã xảy ra lỗi."
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">
            Quản lý sản phẩm
          </h1>

          <p className="mt-2 text-muted-foreground">
            Quản lý linh kiện PC, giá bán, giá vốn,
            tồn kho và trạng thái kinh doanh.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/"
            className="rounded-lg border px-3 py-2 text-sm hover:bg-muted"
          >
            Về cửa hàng
          </Link>

          <Button
            disabled={
              loading ||
              Boolean(busyId) ||
              categories.length === 0
            }
            onClick={openCreateForm}
          >
            + Thêm sản phẩm
          </Button>
        </div>
      </div>

      {message && (
        <div
          role="status"
          className="rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-500"
        >
          {message}
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-500"
        >
          {actionError}
        </div>
      )}

      <div className="space-y-4 rounded-lg border p-4">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <form
            className="flex gap-2 lg:col-span-2"
            onSubmit={(event) => {
              event.preventDefault();
              setPage(1);
              setSearch(searchInput.trim());
            }}
          >
            <Input
              aria-label="Tìm kiếm sản phẩm"
              placeholder="Tìm tên, SKU, thương hiệu..."
              value={searchInput}
              maxLength={191}
              onChange={(event) =>
                setSearchInput(event.target.value)
              }
            />

            <Button type="submit">
              Tìm kiếm
            </Button>
          </form>

          <Select
            value={category}
            onValueChange={(value) => {
              setCategory(value ?? "ALL");
              setPage(1);
            }}
          >
            <SelectTrigger
              aria-label="Lọc danh mục"
              className="w-full"
            >
              <SelectValue>
                {category === "ALL"
                  ? "Tất cả danh mục"
                  : categories.find(
                      (item) => item.code === category
                    )?.name ?? category}
              </SelectValue>
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="ALL">
                Tất cả danh mục
              </SelectItem>

              {categories.map((item) => (
                <SelectItem
                  key={item.code}
                  value={item.code}
                >
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value ?? "ALL");
              setPage(1);
            }}
          >
            <SelectTrigger
              aria-label="Lọc trạng thái"
              className="w-full"
            >
              <SelectValue>
                {statusOptions.find(
                  (item) => item.value === status
                )?.label ?? "Tất cả trạng thái"}
              </SelectValue>
            </SelectTrigger>

            <SelectContent>
              {statusOptions.map((item) => (
                <SelectItem
                  key={item.value}
                  value={item.value}
                >
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={resetFilters}
          >
            Xóa bộ lọc
          </Button>

          <Button
            variant="outline"
            disabled={loading || Boolean(busyId)}
            onClick={refreshProducts}
          >
            Làm mới
          </Button>
        </div>
      </div>

      {loading ? (
        <p className="py-8 text-center text-muted-foreground">
          Đang tải dữ liệu...
        </p>
      ) : error ? (
        <div className="space-y-3 py-4">
          <p className="text-red-500">{error}</p>

          <Button
            variant="outline"
            onClick={refreshProducts}
          >
            Thử lại
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="font-medium">
            Tổng số sản phẩm: {total}
          </p>

          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Tên sản phẩm</TableHead>
                  <TableHead>Danh mục</TableHead>
                  <TableHead>Thương hiệu</TableHead>

                  <TableHead className="text-right">
                    Giá vốn
                  </TableHead>

                  <TableHead className="text-right">
                    Giá bán
                  </TableHead>

                  <TableHead className="text-right">
                    Tồn kho
                  </TableHead>

                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Thao tác</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {products.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={9}
                      className="py-8 text-center"
                    >
                      Không tìm thấy sản phẩm.
                    </TableCell>
                  </TableRow>
                ) : (
                  products.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell className="font-mono text-xs">
                        {product.sku}
                      </TableCell>

                      <TableCell className="font-medium">
                        {product.name}
                      </TableCell>

                      <TableCell>
                        {product.category.name}
                      </TableCell>

                      <TableCell>
                        {product.brand}
                      </TableCell>

                      <TableCell className="text-right whitespace-nowrap">
                        {formatCurrency(product.costPrice)}
                      </TableCell>

                      <TableCell className="text-right whitespace-nowrap">
                        {formatCurrency(product.salePrice)}
                      </TableCell>

                      <TableCell className="text-right">
                        {product.stockQty}
                      </TableCell>

                      <TableCell>
                        <Badge
                          variant={
                            product.isActive
                              ? "default"
                              : "secondary"
                          }
                        >
                          {product.isActive
                            ? "Đang bán"
                            : "Ngừng bán"}
                        </Badge>
                      </TableCell>

                      <TableCell>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={Boolean(busyId)}
                            onClick={() =>
                              void openEditForm(product)
                            }
                          >
                            Sửa
                          </Button>

                          <Button
                            size="sm"
                            variant="outline"
                            disabled={Boolean(busyId)}
                            className={
                              product.isActive
                                ? "text-red-500"
                                : "text-green-500"
                            }
                            onClick={() =>
                              void toggleProductStatus(product)
                            }
                          >
                            {product.isActive
                              ? "Ngừng bán"
                              : "Kích hoạt"}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Hiển thị{" "}
              {total === 0 ? 0 : (page - 1) * limit + 1}
              {" - "}
              {Math.min(page * limit, total)}
              {" / "}
              {total} sản phẩm
            </p>

            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                Trang trước
              </Button>

              <span className="text-sm font-medium">
                {page} / {totalPages}
              </span>

              <Button
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
              >
                Trang sau
              </Button>
            </div>
          </div>
        </div>
      )}

      <ProductFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        categories={categories}
        product={editingProduct}
        onSaved={handleSaved}
      />
    </main>
  );
}
