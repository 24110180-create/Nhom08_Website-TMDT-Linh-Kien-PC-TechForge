"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, LogIn, Mail, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/components/providers/app-providers";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshUser } = useAuth();
  const nextPath = searchParams.get("next") || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (targetEmail: string, targetPassword: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: { user: { role: string } };
      };
      if (!json.success) {
        toast.error(json.error || "Đăng nhập thất bại.");
        return;
      }
      await refreshUser();
      toast.success("Đăng nhập thành công!");
      if (nextPath && nextPath !== "/login") {
        router.push(nextPath);
      } else if (json.data?.user.role === "ADMIN") {
        router.push("/admin/dashboard");
      } else {
        router.push("/");
      }
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md border-cyan-500/30 bg-slate-900/85 shadow-[0_0_40px_rgba(6,182,212,0.12)]">
      <CardHeader className="space-y-2 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-500/40 bg-cyan-500/10 text-cyan-400">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <CardTitle className="text-lg font-bold text-slate-50">
          Nhóm08_Website-TMDT-Linh-Kien-PC-TechForge
        </CardTitle>
        <p className="text-xs text-slate-400">
          Bảo vệ bằng Bcrypt, JWT HttpOnly Cookie &amp; Rate Limiter (tối đa 5 lần sai / 5 phút)
        </p>
      </CardHeader>

      <CardContent className="space-y-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleLogin(email, password);
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="page-login-email">Email</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                id="page-login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@techforge.vn"
                className="border-slate-800 bg-slate-950 pl-9"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="page-login-password">Mật khẩu</Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                id="page-login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="border-slate-800 bg-slate-950 pl-9"
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full gap-2 bg-cyan-500 font-bold text-slate-950 hover:bg-cyan-400"
          >
            <LogIn className="h-4 w-4" />
            {loading ? "Đang xác thực..." : "Đăng nhập"}
          </Button>
        </form>

        <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-cyan-300">Tài khoản Demo (Chấm bài)</span>
            <Badge variant="outline" className="border-slate-700 font-mono text-[10px]">
              Pass: 123456
            </Badge>
          </div>
          <div className="space-y-1.5 text-slate-400">
            {[
              { role: "ADMIN", email: "admin@techforge.vn" },
              { role: "STAFF", email: "staff@techforge.vn" },
              { role: "CUSTOMER", email: "customer@techforge.vn" },
            ].map((acc) => (
              <div key={acc.email} className="flex items-center justify-between">
                <span>
                  <strong className="font-mono text-slate-200">{acc.role}:</strong>{" "}
                  {acc.email}
                </span>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  disabled={loading}
                  onClick={() => void handleLogin(acc.email, "123456")}
                  className="border-cyan-500/30 bg-slate-900 text-cyan-300 hover:bg-cyan-500/15"
                >
                  Dùng ngay
                </Button>
              </div>
            ))}
          </div>
        </div>

        <p className="text-center text-xs text-slate-400">
          Chưa có tài khoản?{" "}
          <Link href="/register" className="font-semibold text-cyan-400 hover:underline">
            Đăng ký tài khoản mới
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <div className="tech-grid-bg flex min-h-[calc(100vh-140px)] items-center justify-center px-4 py-12">
      <Suspense fallback={<div className="h-96 w-full max-w-md animate-pulse rounded-2xl bg-slate-900" />}>
        <LoginFormInner />
      </Suspense>
    </div>
  );
}
