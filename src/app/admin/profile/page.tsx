import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ProfileClient } from "@/components/admin/profile-client";
import { getSessionUser } from "@/lib/auth";

async function ProfileContent() {
  await connection();
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/admin/profile");
  if (user.role !== "STAFF" && user.role !== "ADMIN") redirect("/account");
  return <ProfileClient />;
}

export default function AdminProfilePage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" />}>
      <ProfileContent />
    </Suspense>
  );
}
