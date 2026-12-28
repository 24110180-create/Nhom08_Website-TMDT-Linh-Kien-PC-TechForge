import { Suspense } from "react";
import { AdminSidebar } from "@/components/layout/admin-sidebar";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:py-8">
      <Suspense
        fallback={
          <div className="h-72 w-full shrink-0 rounded-[22px] ring-1 ring-white/[0.08] bg-white/[0.02] p-1.5 lg:w-64">
            <div className="h-full w-full rounded-[16px] border border-white/[0.06] bg-[#0c0e15]" />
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
