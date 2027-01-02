"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Cpu,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  User,
} from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, phone, password }),
      });
      const json = (await res.json()) as { success: boolean; error?: string };
      if (!res.ok || !json.success) {
        setError(json.error || "Không thể đăng ký.");
        setLoading(false);
        return;
      }
      router.push("/account");
      router.refresh();
    } catch {
      setError("Không kết nối được tới máy chủ.");
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-[calc(100svh-4rem)] w-full items-center justify-center overflow-hidden bg-slate-950 px-4 py-10 sm:py-12">
      {/* Full-bleed custom RGB gaming PC backdrop (softly blurred into aurora glass glow) */}
      <Image
        src="/images/banners/register-glass-bg.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        aria-hidden="true"
        className="pointer-events-none scale-[1.06] object-cover object-center blur-[2px] brightness-[0.82]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/50 via-slate-950/30 to-slate-950/70"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 20% 25%, rgba(56,189,248,0.22), transparent 45%), radial-gradient(circle at 82% 70%, rgba(225,29,72,0.26), transparent 48%)",
        }}
      />

      <Link
        href="/"
        className="absolute top-4 left-4 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md transition-all hover:border-white/50 hover:bg-white/20 sm:top-6 sm:left-6"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Về trang chủ
      </Link>

      <div className="relative z-10 w-full max-w-[430px] overflow-hidden rounded-[30px] border border-white/30 bg-white/[0.13] p-7 text-white shadow-[0_28px_90px_-14px_rgba(15,23,42,0.72)] ring-1 ring-inset ring-white/20 backdrop-blur-2xl sm:p-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/75 to-transparent"
        />

        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/35 bg-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] backdrop-blur-md">
            <Cpu className="h-6 w-6 stroke-[1.9] text-white" />
          </div>
          <h1 className="mt-4 text-[26px] font-bold tracking-[-0.025em] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.22)] sm:text-[29px]">
            Tạo tài khoản mới
          </h1>
          <p className="mt-1 text-[13.5px] text-white/80">
            Lưu cấu hình Build PC, theo dõi đơn hàng &amp; nhận ưu đãi Voucher.
          </p>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-7 space-y-3.5">
          <div className="relative">
            <label htmlFor="fullName" className="sr-only">
              Họ và tên
            </label>
            <User className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-white/75" />
            <input
              id="fullName"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Họ và tên"
              className="w-full rounded-xl border border-white/25 bg-white/[0.08] py-3 pr-4 pl-11 text-[14px] text-white placeholder:text-white/65 outline-none backdrop-blur-md transition-all focus:border-white/65 focus:bg-white/[0.16] focus:ring-2 focus:ring-white/20"
            />
          </div>

          <div className="relative">
            <label htmlFor="reg-email" className="sr-only">
              Địa chỉ email
            </label>
            <Mail className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-white/75" />
            <input
              id="reg-email"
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
            <label htmlFor="phone" className="sr-only">
              Số điện thoại
            </label>
            <Phone className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-white/75" />
            <input
              id="phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Số điện thoại (tùy chọn)"
              className="w-full rounded-xl border border-white/25 bg-white/[0.08] py-3 pr-4 pl-11 text-[14px] text-white placeholder:text-white/65 outline-none backdrop-blur-md transition-all focus:border-white/65 focus:bg-white/[0.16] focus:ring-2 focus:ring-white/20"
            />
          </div>

          <div className="relative">
            <label htmlFor="reg-password" className="sr-only">
              Mật khẩu
            </label>
            <Lock className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-white/75" />
            <input
              id="reg-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mật khẩu (tối thiểu 6 ký tự)"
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

          {error && (
            <div className="rounded-xl border border-rose-300/45 bg-rose-950/55 px-3.5 py-2.5 text-xs font-medium text-rose-100 backdrop-blur-md">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="group relative mt-1 flex h-12 w-full items-center justify-center rounded-full bg-white px-6 text-[14.5px] font-semibold text-[#0F172A] shadow-[0_12px_32px_rgba(0,0,0,0.28)] transition-all duration-200 hover:bg-white/95 hover:shadow-[0_16px_40px_rgba(255,255,255,0.24)] active:scale-[0.98] disabled:opacity-65"
          >
            <span className="inline-flex items-center gap-2">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Đang tạo tài khoản..." : "Đăng ký"}
            </span>
            {!loading && (
              <ArrowRight className="absolute right-5 h-4 w-4 text-[#0F172A] transition-transform duration-200 group-hover:translate-x-1" />
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-[13px] text-white/80">
          Đã có tài khoản?{" "}
          <Link
            href="/login"
            className="font-semibold text-white underline-offset-4 transition-colors hover:underline"
          >
            Đăng nhập ngay
          </Link>
        </p>
      </div>
    </div>
  );
}
