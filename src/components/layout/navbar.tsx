"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Cpu,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  ShoppingCart,
  User as UserIcon,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth, useCart } from "@/components/providers/app-providers";

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { totalItems } = useCart();
  const { user, authModalOpen, setAuthModalOpen, refreshUser, logout } = useAuth();

  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
  };

  const submitLogin = async (email: string, password: string) => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = (await res.json()) as { success: boolean; error?: string };
      if (!json.success) {
        toast.error(json.error || "Đăng nhập thất bại.");
        return;
      }
      await refreshUser();
      setAuthModalOpen(false);
      toast.success("Đăng nhập thành công!");
    } catch {
      toast.error("Không thể kết nối máy chủ.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: regName,
          email: regEmail,
          phone: regPhone,
          password: regPassword,
        }),
      });
      const json = (await res.json()) as { success: boolean; error?: string };
      if (!json.success) {
        toast.error(json.error || "Đăng ký thất bại.");
        return;
      }
      await refreshUser();
      setAuthModalOpen(false);
      toast.success("Tạo tài khoản thành công!");
    } catch {
      toast.error("Không thể kết nối máy chủ.");
    } finally {
      setSubmitting(false);
    }
  };

  const navLinks = [
    { href: "/products", label: "Linh kiện PC", icon: Cpu },
    { href: "/build-pc", label: "Build PC Studio", icon: Wrench },
    { href: "/verify-quote", label: "Xác thực báo giá", icon: ShieldCheck },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-500/40 bg-cyan-500/10 text-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.2)] transition group-hover:border-cyan-400">
                <Cpu className="h-5 w-5" />
              </div>
              <div className="leading-tight">
                <span className="text-base font-bold tracking-tight text-slate-50">
                  Tech<span className="text-cyan-400">Forge</span> PC
                </span>
                <p className="hidden text-[10px] font-mono tracking-wider text-slate-400 sm:block">
                  Nhóm08 • TMĐT Linh Kiện PC
                </p>
              </div>
            </Link>

            <nav className="hidden items-center gap-1 lg:flex">
              {navLinks.map((link) => {
                const active = pathname.startsWith(link.href);
                const Icon = link.icon;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      active
                        ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30"
                        : "text-slate-300 hover:bg-slate-900 hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <form
            onSubmit={handleSearch}
            className="hidden max-w-sm flex-1 items-center md:flex"
          >
            <div className="relative w-full">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm CPU, RTX 4070, B760M, DDR5..."
                className="h-9 border-slate-800 bg-slate-900/90 pl-9 text-sm text-slate-100 placeholder:text-slate-500 focus-visible:border-cyan-500"
              />
            </div>
          </form>

          <div className="flex items-center gap-2">
            {user?.role === "ADMIN" && (
              <Link
                href="/admin/dashboard"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                Admin Dashboard
              </Link>
            )}

            <Link
              href="/cart"
              className="relative inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/90 px-3 text-sm font-medium text-slate-200 transition hover:border-cyan-500/40 hover:text-cyan-300"
            >
              <ShoppingCart className="h-4 w-4" />
              <span className="hidden sm:inline">Giỏ hàng</span>
              {totalItems > 0 && (
                <Badge className="ml-0.5 h-5 min-w-5 rounded-full bg-cyan-500 px-1.5 text-[11px] font-bold text-slate-950">
                  {totalItems}
                </Badge>
              )}
            </Link>

            {user ? (
              <div className="hidden items-center gap-2 sm:flex">
                <div className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5 text-xs">
                  <UserIcon className="h-3.5 w-3.5 text-cyan-400" />
                  <span className="max-w-[110px] truncate font-medium text-slate-200">
                    {user.fullName}
                  </span>
                  <Badge
                    variant="outline"
                    className="border-cyan-500/30 text-[10px] text-cyan-300"
                  >
                    {user.role}
                  </Badge>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    void logout();
                    toast.success("Đã đăng xuất.");
                  }}
                  title="Đăng xuất"
                  className="h-9 w-9 text-slate-400 hover:text-rose-400"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <Button
                size="sm"
                onClick={() => setAuthModalOpen(true)}
                className="hidden h-9 gap-1.5 bg-cyan-500 font-semibold text-slate-950 hover:bg-cyan-400 sm:inline-flex"
              >
                <LogIn className="h-4 w-4" />
                Đăng nhập
              </Button>
            )}

            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-9 w-9 border-slate-800 bg-slate-900 lg:hidden"
                    aria-label="Mở menu"
                  />
                }
              >
                <Menu className="h-4 w-4" />
              </SheetTrigger>
              <SheetContent side="right" className="border-slate-800 bg-slate-950 text-slate-100">
                <SheetHeader>
                  <SheetTitle className="text-left text-sm text-cyan-400">
                    Nhóm08 • TechForge PC
                  </SheetTitle>
                </SheetHeader>
                <div className="mt-6 flex flex-col gap-3">
                  <form
                    onSubmit={(e) => {
                      handleSearch(e);
                      setMobileMenuOpen(false);
                    }}
                  >
                    <Input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Tìm kiếm linh kiện..."
                      className="border-slate-800 bg-slate-900"
                    />
                  </form>
                  {navLinks.map((link) => {
                    const Icon = link.icon;
                    return (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg border border-slate-800/80 bg-slate-900/60 px-3 py-2.5 text-sm font-medium text-slate-200"
                      >
                        <Icon className="h-4 w-4 text-cyan-400" />
                        {link.label}
                      </Link>
                    );
                  })}
                  {user?.role === "ADMIN" && (
                    <Link
                      href="/admin/dashboard"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2.5 text-sm font-semibold text-emerald-300"
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      Admin Dashboard
                    </Link>
                  )}
                  {user ? (
                    <Button
                      variant="outline"
                      onClick={() => {
                        void logout();
                        setMobileMenuOpen(false);
                      }}
                      className="mt-2 border-rose-500/30 text-rose-300"
                    >
                      Đăng xuất ({user.email})
                    </Button>
                  ) : (
                    <Button
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setAuthModalOpen(true);
                      }}
                      className="mt-2 bg-cyan-500 font-semibold text-slate-950"
                    >
                      Đăng nhập / Đăng ký
                    </Button>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <Dialog open={authModalOpen} onOpenChange={setAuthModalOpen}>
        <DialogContent className="border-slate-800 bg-slate-950 text-slate-100 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg text-cyan-400">
              Nhóm08_Website-TMDT-Linh-Kien-PC-TechForge
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Đăng nhập để lưu cấu hình, xuất báo giá ký số và theo dõi đơn hàng.
            </DialogDescription>
          </DialogHeader>

          <Tabs defaultValue="login" className="mt-2">
            <TabsList className="grid w-full grid-cols-2 bg-slate-900">
              <TabsTrigger value="login">Đăng nhập</TabsTrigger>
              <TabsTrigger value="register">Đăng ký</TabsTrigger>
            </TabsList>

            <TabsContent value="login" className="space-y-4 pt-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void submitLogin(loginEmail, loginPassword);
                }}
                className="space-y-3"
              >
                <div className="space-y-1.5">
                  <Label htmlFor="login-email">Email</Label>
                  <Input
                    id="login-email"
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="customer@techforge.vn"
                    className="border-slate-800 bg-slate-900"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="login-password">Mật khẩu</Label>
                  <Input
                    id="login-password"
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••"
                    className="border-slate-800 bg-slate-900"
                  />
                </div>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-cyan-500 font-semibold text-slate-950 hover:bg-cyan-400"
                >
                  {submitting ? "Đang xử lý..." : "Đăng nhập"}
                </Button>
              </form>

              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3">
                <p className="mb-2 text-xs font-medium text-slate-400">
                  Đăng nhập nhanh tài khoản Demo (mật khẩu: 123456):
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: "Admin", email: "admin@techforge.vn" },
                    { label: "Staff", email: "staff@techforge.vn" },
                    { label: "Customer", email: "customer@techforge.vn" },
                  ].map((acc) => (
                    <Button
                      key={acc.email}
                      type="button"
                      size="xs"
                      variant="outline"
                      disabled={submitting}
                      onClick={() => void submitLogin(acc.email, "123456")}
                      className="border-cyan-500/30 bg-slate-950 text-cyan-300 hover:bg-cyan-500/10"
                    >
                      {acc.label}
                    </Button>
                  ))}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="register" className="pt-3">
              <form onSubmit={handleRegister} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="reg-name">Họ và tên</Label>
                  <Input
                    id="reg-name"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Nguyễn Văn An"
                    className="border-slate-800 bg-slate-900"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-email">Email</Label>
                  <Input
                    id="reg-email"
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="an.nguyen@gmail.com"
                    className="border-slate-800 bg-slate-900"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-phone">Số điện thoại</Label>
                  <Input
                    id="reg-phone"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="0901234567"
                    className="border-slate-800 bg-slate-900"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-pass">Mật khẩu</Label>
                  <Input
                    id="reg-pass"
                    type="password"
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự"
                    className="border-slate-800 bg-slate-900"
                  />
                </div>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-emerald-500 font-semibold text-slate-950 hover:bg-emerald-400"
                >
                  {submitting ? "Đang tạo tài khoản..." : "Đăng ký tài khoản"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </>
  );
}
