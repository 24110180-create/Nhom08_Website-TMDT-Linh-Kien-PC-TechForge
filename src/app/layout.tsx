import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { RouteTracker } from "@/components/layout/route-tracker";
import { AppProviders } from "@/components/providers/app-providers";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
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
    default: "TechForge PC — Linh kiện PC & Build PC tự động",
    template: "%s | TechForge PC",
  },
  description:
    "Website TMĐT Linh kiện PC & Thiết bị công nghệ tích hợp công cụ Build PC tự động, kiểm tra tương thích phần cứng, AI Advisor và báo giá PDF ký số RSA/SHA-256.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`dark ${geistSans.variable} ${geistMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-slate-950 text-slate-100">
        <AppProviders>
          <TooltipProvider>
            <Suspense
              fallback={
                <header className="h-16 border-b border-slate-800/80 bg-slate-950/85" />
              }
            >
              <RouteTracker />
              <Navbar />
            </Suspense>
            <main className="flex-1">{children}</main>
            <Footer />
            <Toaster richColors position="top-right" />
          </TooltipProvider>
        </AppProviders>
      </body>
    </html>
  );
}
