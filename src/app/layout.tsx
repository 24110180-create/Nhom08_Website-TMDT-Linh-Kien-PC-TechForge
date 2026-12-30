import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "sonner";
import { Navbar } from "@/components/layout/navbar";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "TechForge PC — Linh kiện PC & Build PC Studio",
    template: "%s | TechForge PC",
  },
  description:
    "Website TMĐT linh kiện PC và thiết bị công nghệ tích hợp công cụ Build PC tự động.",
};

export const viewport: Viewport = {
  themeColor: "#0F172A",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" className={`${inter.variable} h-full antialiased`}>
      <body className="bg-tech-ambient flex min-h-full flex-col font-sans text-[#0F172A] selection:bg-rose-600/15 selection:text-rose-900">
        <a
          href="#main-content"
          className="sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:not-sr-only focus:rounded-full focus:bg-slate-900 focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
        >
          Chuyển đến nội dung chính
        </a>
        <div className="noise-overlay" aria-hidden="true" />
        <Suspense
          fallback={
            <div className="mx-auto mt-3 h-14 w-full max-w-[1600px] rounded-2xl border border-[#E2E8F0] bg-white/80 px-3 sm:px-5 lg:px-6" />
          }
        >
          <Navbar />
        </Suspense>
        <div id="main-content" className="relative z-10 flex-1">
          {children}
        </div>
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}