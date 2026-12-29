import { Suspense } from "react";
import { redirect } from "next/navigation";
import { OperationsConsole } from "@/components/admin/operations-console";
import { getSessionUser } from "@/lib/auth";

async function OpsContent() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/admin/operations");
  if (user.role !== "STAFF" && user.role !== "ADMIN") {
    redirect("/account");
  }
  return <OperationsConsole userName={user.fullName} userRole={user.role} />;
}

export default function AdminOperationsPage() {
  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5 px-3 py-6 sm:px-5 lg:px-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A]">
          Cổng Vận hành Kho &amp; Đơn hàng
        </h1>
        <p className="text-xs text-[#475569]">
          Quản trị tồn kho, cập nhật thông số linh kiện chuẩn tương thích, duyệt đơn hàng và tra cứu chứng từ PDF.
        </p>
      </div>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" />}>
        <OpsContent />
      </Suspense>
    </div>
  );
}
