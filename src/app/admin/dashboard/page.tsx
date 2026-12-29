import { Suspense } from "react";
import { BarChart3 } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import prisma from "@/lib/prisma";

async function DashboardContent() {
  const user = await getSessionUser();
  const [orders, events, audits] = await Promise.all([
    prisma.order.count(),
    prisma.eventLog.count(),
    prisma.auditLog.count(),
  ]);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <BarChart3 className="h-6 w-6 text-[#E11D48]" />
            <div>
              <h1 className="text-xl font-extrabold text-[#0F172A]">
                Executive BI Dashboard (/admin/dashboard)
              </h1>
              <p className="text-xs text-[#475569]">
                Đăng nhập: <strong>{user?.fullName}</strong> ({user?.role}) — Đã bật bảo vệ RBAC chặn STAFF/CUSTOMER.
              </p>
            </div>
          </div>
          <span className="rounded-md bg-rose-50 px-2.5 py-1 font-mono text-[11px] font-bold text-rose-700 ring-1 ring-rose-200">
            ADMIN ONLY
          </span>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-100 bg-[#F8FAFC] p-4">
            <p className="text-xs text-[#475569]">Đơn hàng phân tích</p>
            <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-[#0F172A]">
              {orders}
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 bg-[#F8FAFC] p-4">
            <p className="text-xs text-[#475569]">Sự kiện tracking (Funnel)</p>
            <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-[#0F172A]">
              {events}
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 bg-[#F8FAFC] p-4">
            <p className="text-xs text-[#475569]">Nhật ký Audit Logs</p>
            <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-[#0F172A]">
              {audits}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 text-xs text-[#475569]">
        5 khu vực biểu đồ tương tác Apache ECharts (Network/Sankey, Biên lợi nhuận, Phễu UTM,
        Time-series &amp; Geo-map Leaflet, Giám sát an toàn &amp; Tab Data Summary 17 bảng) sẽ
        được hoàn thiện ở <strong>Bước 5</strong>.
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-white" />}>
        <DashboardContent />
      </Suspense>
    </div>
  );
}
