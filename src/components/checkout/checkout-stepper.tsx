import Link from "next/link";
import { Check, CreditCard, MapPin, ShoppingCart } from "lucide-react";

export function CheckoutStepper({ active }: { active: 1 | 2 | 3 }) {
  const steps = [
    { num: 1 as const, label: "Giỏ hàng", desc: "Kiểm tra linh kiện", href: "/cart", icon: ShoppingCart },
    { num: 2 as const, label: "Giao hàng & Thanh toán", desc: "Địa chỉ, Voucher & VNPay", href: "/checkout", icon: MapPin },
    { num: 3 as const, label: "Hoàn tất đơn hàng", desc: "Xác nhận & Hóa đơn PDF", href: "/checkout", icon: CreditCard },
  ];

  return (
    <nav
      aria-label="Tiến trình đặt hàng"
      className="rounded-2xl border border-[#E2E8F0] bg-white px-4 py-3.5 shadow-2xs sm:px-6"
    >
      <div className="relative flex items-center justify-between">
        <div className="absolute right-8 left-8 top-4 h-0.5 bg-slate-200" />
        <div
          className="absolute left-8 top-4 h-0.5 bg-[#E11D48] transition-all duration-300"
          style={{
            width: active === 1 ? "0%" : active === 2 ? "50%" : "100%",
            maxWidth: "calc(100% - 4rem)",
          }}
        />
        {steps.map((s) => {
          const Icon = s.icon;
          const isCurrent = s.num === active;
          const isDone = s.num < active;
          return (
            <Link
              key={s.num}
              href={s.href}
              className="relative z-10 flex flex-col items-center gap-1.5 text-center sm:flex-row sm:gap-2.5 sm:bg-white sm:px-2 sm:text-left"
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-all ${
                  isCurrent
                    ? "bg-[#E11D48] text-white ring-4 ring-rose-100"
                    : isDone
                      ? "bg-emerald-500 text-white"
                      : "border border-slate-300 bg-white text-slate-400"
                }`}
              >
                {isDone ? <Check className="h-4 w-4" /> : <Icon className="h-3.5 w-3.5" />}
              </span>
              <div>
                <p
                  className={`text-[11px] font-bold whitespace-nowrap sm:text-xs ${
                    isCurrent
                      ? "text-[#E11D48]"
                      : isDone
                        ? "text-emerald-700"
                        : "text-slate-500"
                  }`}
                >
                  {s.label}
                </p>
                <p className="hidden text-[10.5px] text-slate-400 sm:block">{s.desc}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
