import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { BiDashboardClient } from "@/components/admin/bi-dashboard-client";
import { getSessionUser } from "@/lib/auth";

async function DashboardContent() {
  await connection();
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/admin/dashboard");
  if (user.role !== "ADMIN") {
    redirect(user.role === "STAFF" ? "/admin/operations" : "/account");
  }
  return <BiDashboardClient adminName={user.fullName} currentAdminId={user.id} />;
}

export default function AdminDashboardPage() {
  return (
    <div className="w-full">
      <Suspense fallback={<div className="h-[600px] animate-pulse rounded-2xl bg-white" />}>
        <DashboardContent />
      </Suspense>
    </div>
  );
}
