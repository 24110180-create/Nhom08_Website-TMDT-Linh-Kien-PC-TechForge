import Link from "next/link";
import { CheckCircle2, CreditCard, MapPin, ShoppingCart } from "lucide-react";

export function CheckoutStepper({ active }: { active: 1 | 2 | 3 }) {
  const steps = [
    { num: 1 as const, label: "Giỏ hàng", href: "/cart", icon: ShoppingCart },
    { num: 2 as const, label: "Thông tin giao hàng", href: "/checkout", icon: MapPin },
    { num: 3 as const, label: "Thanh toán & Xác nhận", href: "/checkout", icon: CreditCard },
  ];

  return (
    <nav aria-label="Tiến trình đặt hàng" className="grid grid-cols-3 gap-2 sm:gap-3">
      {steps.map((s) => {
        const Icon = s.icon;
        const isCurrent = s.num === active;
        const isDone = s.num < active;
        return (
          <Link
            key={s.num}
            href={s.href}
            className={`flex items-center justify-center gap-2 rounded-xl border px-2.5 py-3 text-center text-xs font-bold transition-all sm:px-4 sm:text-sm ${
              isCurrent
                ? "border-[#E11D48] bg-rose-50 text-[#E11D48] ring-1 ring-[#E11D48]/30"
                : isDone
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-[#E2E8F0] bg-white text-slate-400"
            }`}
          >
            {isDone ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
            ) : (
              <Icon className="h-4 w-4 shrink-0" />
            )}
            <span className="truncate">
              <span className="hidden sm:inline">{s.num}. </span>
              {s.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
