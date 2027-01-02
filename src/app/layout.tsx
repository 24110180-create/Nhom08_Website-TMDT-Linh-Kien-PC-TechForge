import { Suspense } from "react";
import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { StorefrontChrome } from "@/components/layout/storefront-chrome";
import { AppThemeProvider } from "@/components/providers/theme-provider";
import { TrackingProvider } from "@/components/providers/tracking-provider";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, ""),
  ),
  title: {
    default: "TechForge PC — Linh kiện PC chính hãng & Build PC tự động",
    template: "%s | TechForge PC",
  },
  description:
    "Website TMĐT Linh kiện PC & Thiết bị công nghệ tích hợp công cụ Build PC tự động kiểm tra tương thích, báo giá PDF ký số QR và thanh toán VNPay Sandbox.",
  openGraph: {
    title: "TechForge PC — Linh kiện PC chính hãng & Build PC tự động",
    description:
      "Lắp ráp PC tự động kiểm tra tương thích CPU-Mainboard-RAM-Case-PSU, báo giá PDF ký số QR và thanh toán VNPay Sandbox an toàn.",
    type: "website",
    locale: "vi_VN",
    siteName: "TechForge PC",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F8FAFC] text-[#0F172A] selection:bg-rose-500/20 selection:text-rose-900">
        <AppThemeProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#E11D48] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
          >
            Chuyển đến nội dung chính
          </a>
          <Suspense fallback={null}>
            <TrackingProvider />
          </Suspense>
          <StorefrontChrome>
            <Suspense
              fallback={
                <header className="sticky top-0 z-40 h-16 border-b border-slate-800 bg-slate-900/90 backdrop-blur-md" />
              }
            >
              <Navbar />
            </Suspense>
          </StorefrontChrome>
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <StorefrontChrome>
            <Footer />
          </StorefrontChrome>
          <Toaster richColors position="top-right" />
        </AppThemeProvider>
      </body>
    </html>
  );
}
