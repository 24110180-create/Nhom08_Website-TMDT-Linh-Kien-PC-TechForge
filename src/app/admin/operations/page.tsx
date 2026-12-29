import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { OperationsConsole } from "@/components/admin/operations-console";
import { getSessionUser } from "@/lib/auth";

async function OpsContent() {
  await connection();
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/admin/operations");
  if (user.role !== "STAFF" && user.role !== "ADMIN") {
    redirect("/account");
  }
  return <OperationsConsole userName={user.fullName} userRole={user.role} />;
}

export default function AdminOperationsPage() {
  return (
    <div className="w-full space-y-5">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" />}>
        <OpsContent />
      </Suspense>
    </div>
  );
}
