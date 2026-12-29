import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSessionUser } from "@/lib/auth";

async function AdminIndexRedirect() {
  await connection();
  const user = await getSessionUser();
  if (!user) return redirect("/login?next=/admin/dashboard");
  if (user.role === "ADMIN") return redirect("/admin/dashboard");
  if (user.role === "STAFF") return redirect("/admin/operations");
  return redirect("/account");
}

export default function AdminIndexPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-white" />}>
      <AdminIndexRedirect />
    </Suspense>
  );
}
