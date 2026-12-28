import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Navbar } from "@/components/layout/navbar";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="bg-tech-grid min-h-full flex flex-col bg-slate-950 text-slate-100">
        <Suspense fallback={<div className="h-16 border-b border-slate-800/80 bg-slate-950/90" />}>
          <Navbar />
        </Suspense>
        <div className="flex-1">{children}</div>
      </body>
    </html>
  );
}
