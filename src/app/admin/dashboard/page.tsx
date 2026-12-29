import { Suspense } from "react";
import { redirect } from "next/navigation";
import { BiDashboardClient } from "@/components/admin/bi-dashboard-client";
import { getSessionUser } from "@/lib/auth";

async function DashboardContent() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/admin/dashboard");
  if (user.role !== "ADMIN") {
    redirect(user.role === "STAFF" ? "/admin/operations" : "/account");
  }
  return <BiDashboardClient adminName={user.fullName} />;
}

export default function AdminDashboardPage() {
  return (
    <div className="mx-auto w-full max-w-[1600px] px-3 py-6 sm:px-5 lg:px-6">
      <Suspense fallback={<div className="h-[600px] animate-pulse rounded-2xl bg-white" />}>
        <DashboardContent />
      </Suspense>
    </div>
  );
}
