"use client";

import { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { TechForgeMark } from "@/components/shared/techforge-logo";

const DEMO_ACCOUNTS = [
  {
    label: "Admin",
    roleHint: "BI Dashboard",
    email: "admin@pcstore.vn",
    password: "123456",
    icon: ShieldCheck,
    iconTint: "text-rose-300",
    glowHover: "hover:border-rose-300/70 hover:bg-rose-500/20",
  },
  {
    label: "Staff",
    roleHint: "Vận hành kho",
    email: "staff@pcstore.vn",
    password: "123456",
    icon: Briefcase,
    iconTint: "text-amber-300",
    glowHover: "hover:border-amber-300/70 hover:bg-amber-500/20",
  },
  {
    label: "Customer",
    roleHint: "Mua hàng",
    email: "customer@pcstore.vn",
    password: "123456",
    icon: User,
    iconTint: "text-emerald-300",
    glowHover: "hover:border-emerald-300/70 hover:bg-emerald-500/20",
  },
];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submitLogin(
    e?: React.FormEvent,
    override?: { email: string; password: string },
  ) {
    if (e) e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: override?.email ?? email,
          password: override?.password ?? password,
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: { user?: { role: string } };
      };
      if (!res.ok || !json.success) {
        setError(json.error || "Đăng nhập thất bại.");
        setLoading(false);
        return;
      }

      const role = json.data?.user?.role;
      if (nextPath) {
        router.push(nextPath);
      } else if (role === "ADMIN") {
        router.push("/admin/dashboard");
      } else if (role === "STAFF") {
        router.push("/admin/operations");
      } else {
        router.push("/account");
      }
      router.refresh();
    } catch {
      setError("Không kết nối được tới máy chủ.");
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-[calc(100svh-4rem)] w-full items-center justify-center overflow-hidden bg-slate-950 px-4 py-10 sm:py-12">
      {/* Full-bleed dark moody mechanical keyboard / PC desk backdrop */}
      <Image
        src="/images/banners/login-glass-bg.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        aria-hidden="true"
        className="pointer-events-none scale-[1.03] object-cover object-center"
      />

      {/* Cinematic dual-tone blue/rose tech vignette for crisp frosted glass */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/45 via-slate-950/25 to-slate-950/65"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 22% 28%, rgba(56,189,248,0.28), transparent 46%), radial-gradient(circle at 80% 62%, rgba(225,29,72,0.30), transparent 48%)",
        }}
      />

      {/* Back to Store Floating Glass Pill */}
      <Link
        href="/"
        className="absolute top-4 left-4 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md transition-all hover:border-white/50 hover:bg-white/20 sm:top-6 sm:left-6"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Về trang chủ
      </Link>

      {/* Centered Frosted Glassmorphism Card */}
      <div className="relative z-10 w-full max-w-[420px] overflow-hidden rounded-[30px] border border-white/30 bg-white/[0.13] p-7 text-white shadow-[0_28px_90px_-14px_rgba(15,23,42,0.72)] ring-1 ring-inset ring-white/20 backdrop-blur-2xl sm:p-9">
        {/* Top inner glass specular highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/75 to-transparent"
        />

        {/* Brand Mark & Greeting */}
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/25 bg-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] backdrop-blur-md">
            <TechForgeMark size={44} tone="glass" />
          </div>
          <h1 className="mt-4 text-[28px] font-bold tracking-[-0.025em] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.22)] sm:text-[31px]">
            Welcome Back
          </h1>
          <p className="mt-1 text-[13.5px] text-white/80">
            Đăng nhập để tiếp tục hành trình Build PC cùng TechForge.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={(e) => void submitLogin(e)} className="mt-7 space-y-3.5">
          <div className="relative">
            <label htmlFor="email" className="sr-only">
              Địa chỉ email
            </label>
            <Mail className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-white/75" />
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Địa chỉ email"
              className="w-full rounded-xl border border-white/25 bg-white/[0.08] py-3 pr-4 pl-11 text-[14px] text-white placeholder:text-white/65 outline-none backdrop-blur-md transition-all focus:border-white/65 focus:bg-white/[0.16] focus:ring-2 focus:ring-white/20"
            />
          </div>

          <div className="relative">
            <label htmlFor="password" className="sr-only">
              Mật khẩu
            </label>
            <Lock className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-white/75" />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mật khẩu"
              className="w-full rounded-xl border border-white/25 bg-white/[0.08] py-3 pr-11 pl-11 text-[14px] text-white placeholder:text-white/65 outline-none backdrop-blur-md transition-all focus:border-white/65 focus:bg-white/[0.16] focus:ring-2 focus:ring-white/20"
            />
            <button
              type="button"
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1 text-white/75 transition-colors hover:bg-white/10 hover:text-white"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {/* Remember Me & Forgot Password */}
          <div className="flex items-center justify-between pt-0.5 text-[12.5px]">
            <label className="group flex cursor-pointer items-center gap-2 select-none text-white/85">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="sr-only"
              />
              <span
                className={`flex h-4 w-4 items-center justify-center rounded border transition-all ${
                  rememberMe
                    ? "border-white bg-white text-[#0F172A]"
                    : "border-white/45 bg-white/10 text-transparent group-hover:border-white/80"
                }`}
              >
                <Check className="h-3 w-3 stroke-[3]" />
              </span>
              Ghi nhớ đăng nhập
            </label>
            <button
              type="button"
              onClick={() =>
                toast.info("Tài khoản Demo dùng chung mật khẩu: 123456 (chọn nhanh bên dưới).")
              }
              className="text-white/85 transition-colors hover:text-white hover:underline"
            >
              Quên mật khẩu?
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-300/45 bg-rose-950/55 px-3.5 py-2.5 text-xs font-medium text-rose-100 backdrop-blur-md">
              {error}
            </div>
          )}

          {/* Solid White Pill Primary Button */}
          <button
            type="submit"
            disabled={loading}
            className="group relative mt-1 flex h-12 w-full items-center justify-center rounded-full bg-white px-6 text-[14.5px] font-semibold text-[#0F172A] shadow-[0_12px_32px_rgba(0,0,0,0.28)] transition-all duration-200 hover:bg-white/95 hover:shadow-[0_16px_40px_rgba(255,255,255,0.24)] active:scale-[0.98] disabled:opacity-65"
          >
            <span className="inline-flex items-center gap-2">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Đang xác thực..." : "Đăng nhập"}
            </span>
            {!loading && (
              <ArrowRight className="absolute right-5 h-4 w-4 text-[#0F172A] transition-transform duration-200 group-hover:translate-x-1" />
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="mt-6 flex items-center gap-3 text-[11.5px] text-white/75">
          <span className="h-px flex-1 bg-white/25" />
          <span>Hoặc đăng nhập Demo nhanh</span>
          <span className="h-px flex-1 bg-white/25" />
        </div>

        {/* 3 Frosted Glass Quick-Demo Buttons */}
        <div className="mt-3.5 grid grid-cols-3 gap-2.5">
          {DEMO_ACCOUNTS.map((acc) => {
            const Icon = acc.icon;
            return (
              <button
                key={acc.email}
                type="button"
                disabled={loading}
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.password);
                  void submitLogin(undefined, acc);
                }}
                title={`${acc.email} / ${acc.password} — ${acc.roleHint}`}
                className={`group flex flex-col items-center justify-center gap-1 rounded-2xl border border-white/25 bg-white/[0.10] px-2 py-2.5 text-white backdrop-blur-md transition-all duration-150 active:scale-[0.96] disabled:opacity-60 ${acc.glowHover}`}
              >
                <Icon className={`h-4 w-4 transition-transform group-hover:scale-110 ${acc.iconTint}`} />
                <span className="text-[12px] font-semibold leading-none">{acc.label}</span>
                <span className="text-[9.5px] leading-none text-white/70">{acc.roleHint}</span>
              </button>
            );
          })}
        </div>

        {/* Switch to Register */}
        <p className="mt-6 text-center text-[13px] text-white/80">
          Chưa có tài khoản?{" "}
          <Link
            href="/register"
            className="font-semibold text-white underline-offset-4 transition-colors hover:underline"
          >
            Đăng ký ngay
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[calc(100svh-4rem)] items-center justify-center bg-slate-950 px-4">
          <div className="h-[520px] w-full max-w-[420px] animate-pulse rounded-[30px] border border-white/20 bg-white/10 backdrop-blur-xl" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
