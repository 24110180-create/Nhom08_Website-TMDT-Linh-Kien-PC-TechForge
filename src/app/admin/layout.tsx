import { Suspense } from "react";
import { AdminSidebar } from "@/components/layout/admin-sidebar";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:py-10">
      <Suspense
        fallback={
          <div className="h-72 w-full shrink-0 rounded-3xl bg-slate-900/[0.03] p-1.5 ring-1 ring-slate-900/[0.06] lg:w-64">
            <div className="h-full w-full rounded-[calc(1.5rem-0.375rem)] bg-white" />
          </div>
        }
      >
        <AdminSidebar />
      </Suspense>
      <main id="main-content" className="min-w-0 flex-1">
        {children}
      </main>
    </div>
  );
}
