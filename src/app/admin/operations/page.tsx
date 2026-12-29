import { Suspense } from "react";
import { Package } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import prisma from "@/lib/prisma";

async function OperationsContent() {
  const user = await getSessionUser();
  const [products, lowStock, pendingOrders] = await Promise.all([
    prisma.product.count(),
    prisma.product.count({ where: { stock: { lte: 8 } } }),
    prisma.order.count({ where: { status: "PENDING" } }),
  ]);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Package className="h-6 w-6 text-[#E11D48]" />
            <div>
              <h1 className="text-xl font-extrabold text-[#0F172A]">
                Vận hành Kho &amp; Đơn hàng (/admin/operations)
              </h1>
              <p className="text-xs text-[#475569]">
                Đăng nhập: <strong>{user?.fullName}</strong> ({user?.role}) — STAFF bị ẩn BI Dashboard &amp; Lợi nhuận.
              </p>
            </div>
          </div>
          <span className="rounded-md bg-amber-50 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-800 ring-1 ring-amber-200">
            STAFF / ADMIN ONLY
          </span>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-100 bg-[#F8FAFC] p-4">
            <p className="text-xs text-[#475569]">Tổng sản phẩm</p>
            <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-[#0F172A]">
              {products}
            </p>
          </div>
          <div className="rounded-lg border border-amber-100 bg-amber-50/70 p-4">
            <p className="text-xs text-amber-800">Tồn kho thấp (≤ 8)</p>
            <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-amber-900">
              {lowStock}
            </p>
          </div>
          <div className="rounded-lg border border-rose-100 bg-rose-50/70 p-4">
            <p className="text-xs text-rose-700">Đơn chờ xử lý</p>
            <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-rose-900">
              {pendingOrders}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 text-xs text-[#475569]">
        Giao diện Sapo/Haravan Data Table đầy đủ (CRUD SP kèm thông số tương thích, duyệt đơn hàng,
        tra cứu chứng từ PDF) sẽ được hoàn thiện ở <strong>Bước 5</strong>.
      </div>
    </div>
  );
}

export default function AdminOperationsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-white" />}>
        <OperationsContent />
      </Suspense>
    </div>
  );
}
