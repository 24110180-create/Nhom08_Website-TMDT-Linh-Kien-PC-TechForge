import { Suspense } from "react";
import { ShieldCheck, User } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import prisma from "@/lib/prisma";

async function AccountContent() {
  const user = await getSessionUser();
  if (!user) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        Bạn chưa đăng nhập. Vui lòng quay lại trang Đăng nhập.
      </div>
    );
  }

  const [ordersCount, buildsCount] = await Promise.all([
    prisma.order.count({ where: { userId: user.id } }),
    prisma.pcBuild.count({ where: { userId: user.id } }),
  ]);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 text-white">
              <User className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-xl font-extrabold text-[#0F172A]">{user.fullName}</h1>
              <p className="text-xs text-[#475569]">{user.email}</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 font-mono text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            Role: {user.role}
          </span>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-100 bg-[#F8FAFC] p-4">
            <p className="text-xs text-[#475569]">Đơn hàng của bạn</p>
            <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-[#0F172A]">
              {ordersCount}
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 bg-[#F8FAFC] p-4">
            <p className="text-xs text-[#475569]">Cấu hình PC đã lưu</p>
            <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-[#0F172A]">
              {buildsCount}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 text-xs text-[#475569]">
        Giao diện đầy đủ 4 tab (Hồ sơ, Đơn hàng + Hóa đơn PDF + Đánh giá, Cấu hình PC đã lưu,
        Kho Voucher) sẽ được hoàn thiện ở <strong>Bước 4</strong>.
      </div>
    </div>
  );
}

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-white" />}>
        <AccountContent />
      </Suspense>
    </div>
  );
}
