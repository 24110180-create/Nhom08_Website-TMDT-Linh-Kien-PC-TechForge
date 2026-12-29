"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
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
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-xl font-extrabold tracking-tight text-[#0F172A]">
          Tạo tài khoản Khách hàng
        </h1>
        <p className="mt-1 text-xs text-[#475569]">
          Lưu cấu hình Build PC, theo dõi đơn hàng &amp; nhận ưu đãi Voucher.
        </p>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#0F172A]">Họ và tên</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nguyễn Văn A"
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-[#E11D48] focus:ring-2 focus:ring-rose-500/20"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#0F172A]">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-[#E11D48] focus:ring-2 focus:ring-rose-500/20"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#0F172A]">Số điện thoại</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0901234567"
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-[#E11D48] focus:ring-2 focus:ring-rose-500/20"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#0F172A]">Mật khẩu</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tối thiểu 6 ký tự"
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-[#E11D48] focus:ring-2 focus:ring-rose-500/20"
            />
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
            <UserPlus className="h-4 w-4" />
            {loading ? "Đang tạo tài khoản..." : "Đăng ký"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[#475569]">
          Đã có tài khoản?{" "}
          <Link href="/login" className="font-bold text-[#E11D48] hover:underline">
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
}
