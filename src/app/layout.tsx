import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { Navbar } from "@/components/layout/navbar";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "TechForge PC — Linh kiện PC & Build PC Studio",
    template: "%s | TechForge PC",
  },
  description:
    "Website TMĐT Linh kiện PC & Thiết bị Công nghệ tích hợp công cụ Build PC tự động (Nhóm 08 - Đề tài A-3).",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${plusJakarta.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="bg-tech-ambient min-h-full flex flex-col text-slate-900 selection:bg-blue-600/15 selection:text-blue-900">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-slate-900 focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
        >
          Chuyển đến nội dung chính
        </a>
        <div className="noise-overlay" aria-hidden="true" />
        <Suspense
          fallback={
            <div className="mx-auto mt-3 h-14 w-full max-w-7xl rounded-2xl border border-slate-200/80 bg-white/80 px-4" />
          }
        >
          <Navbar />
        </Suspense>
        <div id="main-content" className="relative z-10 flex-1">
          {children}
        </div>
      </body>
    </html>
  );
}
