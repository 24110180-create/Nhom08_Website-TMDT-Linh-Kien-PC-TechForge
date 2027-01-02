import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AdminShell } from "@/components/admin/admin-shell";
import { getSessionUser } from "@/lib/auth";

async function AdminLayoutGuard({ children }: { children: React.ReactNode }) {
  await connection();
  const user = await getSessionUser();
  if (!user) {
    redirect("/login?next=/admin/operations");
  }
  if (user.role !== "STAFF" && user.role !== "ADMIN") {
    redirect("/account");
  }
  return (
    <AdminShell
      user={{
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      }}
    >
      {children}
    </AdminShell>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen gap-4 bg-[#F8FAFC] p-3">
          <div className="hidden w-[260px] rounded-2xl bg-slate-900/10 lg:block" />
          <div className="flex-1 space-y-5">
            <div className="h-14 animate-pulse rounded-2xl bg-white" />
            <div className="h-96 animate-pulse rounded-2xl bg-white" />
          </div>
        </div>
      }
    >
      <AdminLayoutGuard>{children}</AdminLayoutGuard>
    </Suspense>
  );
}
