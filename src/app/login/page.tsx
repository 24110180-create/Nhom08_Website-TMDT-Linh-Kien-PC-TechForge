"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Cpu, Lock, Mail, ShieldCheck, UserCheck } from "lucide-react";

const DEMO_ACCOUNTS = [
  {
    label: "Demo Admin",
    email: "admin@pcstore.vn",
    password: "123456",
    badge: "ADMIN · BI Dashboard",
    cls: "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
  },
  {
    label: "Demo Staff",
    email: "staff@pcstore.vn",
    password: "123456",
    badge: "STAFF · Vận hành kho",
    cls: "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100",
  },
  {
    label: "Demo Customer",
    email: "customer@pcstore.vn",
    password: "123456",
    badge: "CUSTOMER · Mua hàng",
    cls: "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
  },
];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submitLogin(e?: React.FormEvent, override?: { email: string; password: string }) {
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
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E11D48] text-white">
            <Cpu className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#0F172A]">
              Đăng nhập TechForge PC
            </h1>
            <p className="text-xs text-[#475569]">
              Xác thực JWT HttpOnly Cookie · Bảo vệ chống brute-force
            </p>
          </div>
        </div>

        {/* 3 nút điền nhanh tài khoản Demo bảo vệ đồ án */}
        <div className="mt-6 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#475569]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#E11D48]" />
            Tài khoản Demo nhanh (mật khẩu: 123456)
          </p>
          <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={loading}
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.password);
                  void submitLogin(undefined, acc);
                }}
                className={`rounded-lg border px-2 py-2 text-center transition-all active:scale-95 ${acc.cls}`}
              >
                <span className="block text-xs font-bold">{acc.label}</span>
                <span className="mt-0.5 block font-mono text-[9px] opacity-80">
                  {acc.badge.split("·")[0].trim()}
                </span>
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={(e) => void submitLogin(e)} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-xs font-semibold text-[#0F172A]">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ten@pcstore.vn"
                className="w-full rounded-lg border border-[#E2E8F0] bg-white py-2.5 pr-3 pl-9 text-sm text-[#0F172A] outline-none transition focus:border-[#E11D48] focus:ring-2 focus:ring-rose-500/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-xs font-semibold text-[#0F172A]">
              Mật khẩu
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full rounded-lg border border-[#E2E8F0] bg-white py-2.5 pr-3 pl-9 text-sm text-[#0F172A] outline-none transition focus:border-[#E11D48] focus:ring-2 focus:ring-rose-500/20"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#E11D48] py-2.5 text-sm font-bold text-white transition-all hover:bg-[#BE123C] active:scale-95 disabled:opacity-60"
          >
            <UserCheck className="h-4 w-4" />
            {loading ? "Đang xác thực..." : "Đăng nhập"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[#475569]">
          Chưa có tài khoản?{" "}
          <Link href="/register" className="font-bold text-[#E11D48] hover:underline">
            Đăng ký khách hàng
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
        <div className="mx-auto max-w-md px-4 py-16">
          <div className="h-96 animate-pulse rounded-xl border border-[#E2E8F0] bg-white" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
