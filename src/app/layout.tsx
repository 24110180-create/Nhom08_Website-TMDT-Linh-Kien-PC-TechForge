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
      <body className="bg-tech-ambient min-h-full flex flex-col text-slate-100 selection:bg-sky-400/25 selection:text-sky-200">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-sky-400 focus:px-3 focus:py-1.5 focus:text-xs focus:font-semibold focus:text-slate-950"
        >
          Chuyển đến nội dung chính
        </a>
        <div className="noise-overlay" aria-hidden="true" />
        <Suspense
          fallback={
            <div className="mx-auto mt-3 h-14 w-full max-w-7xl rounded-2xl border border-white/10 bg-[#0c0e15]/80 px-4" />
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
