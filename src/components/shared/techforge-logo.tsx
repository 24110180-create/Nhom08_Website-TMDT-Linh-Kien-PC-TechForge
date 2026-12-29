import { useId } from "react";

interface TechForgeMarkProps {
  size?: number;
  tone?: "brand" | "glass";
  className?: string;
}

/**
 * Biểu tượng "Forged Core" — Lục giác Silicon vát cạnh kết hợp chữ lồng TF góc cạnh.
 * Thiết kế sắc nét ở mọi kích thước (24px–64px), dùng useId() tránh trùng gradient.
 */
export function TechForgeMark({
  size = 36,
  tone = "brand",
  className = "",
}: TechForgeMarkProps) {
  const uid = useId().replace(/:/g, "");
  const rimId = `tf-rim-${uid}`;
  const coreId = `tf-core-${uid}`;
  const bladeId = `tf-blade-${uid}`;

  const isGlass = tone === "glass";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={rimId} x1="5" y1="3" x2="35" y2="37" gradientUnits="userSpaceOnUse">
          {isGlass ? (
            <>
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="55%" stopColor="#fecdd3" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#fb7185" stopOpacity="0.88" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#fb7185" />
              <stop offset="48%" stopColor="#e11d48" />
              <stop offset="100%" stopColor="#881337" />
            </>
          )}
        </linearGradient>
        <linearGradient id={coreId} x1="9" y1="8" x2="31" y2="32" gradientUnits="userSpaceOnUse">
          {isGlass ? (
            <>
              <stop offset="0%" stopColor="#0f172a" stopOpacity="0.62" />
              <stop offset="100%" stopColor="#090d16" stopOpacity="0.8" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#090d16" />
            </>
          )}
        </linearGradient>
        <linearGradient id={bladeId} x1="21" y1="19" x2="29" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fda4af" />
          <stop offset="100%" stopColor="#f43f5e" />
        </linearGradient>
      </defs>

      {/* Outer precision-machined silicon hexagon */}
      <path
        d="M20 2.2 L35.4 11.1 V28.9 L20 37.8 L4.6 28.9 V11.1 Z"
        fill={`url(#${rimId})`}
      />
      {/* Subtle 3D top specular facet */}
      <path
        d="M20 2.2 L35.4 11.1 L20 14.4 L4.6 11.1 Z"
        fill="#ffffff"
        fillOpacity="0.2"
      />
      {/* Subtle bottom-right bevel shadow */}
      <path
        d="M35.4 11.1 V28.9 L20 37.8 V25.8 Z"
        fill="#4c0519"
        fillOpacity="0.2"
      />

      {/* Inner dark carbon die core */}
      <path
        d="M20 6.6 L31.6 13.3 V26.7 L20 33.4 L8.4 26.7 V13.3 Z"
        fill={`url(#${coreId})`}
      />

      {/* Forged geometric "T" blade (pure crisp white) */}
      <path
        d="M11.6 13.5 H28.4 L26.5 16.9 H20.9 V27.5 L17.3 25.5 V16.9 H11.6 Z"
        fill="#ffffff"
      />
      {/* Precision "F" forged slash (signature rose accent) */}
      <path
        d="M22.3 19.6 H27.7 L25.9 22.9 H22.3 Z"
        fill={`url(#${bladeId})`}
      />
      {/* Micro silicon die pin dot */}
      <rect x="22.3" y="24.4" width="2.6" height="2.6" rx="0.6" fill="#ffffff" fillOpacity="0.88" />
    </svg>
  );
}

interface TechForgeLogoProps {
  /** "dark" = đặt trên nền tối (Navbar); "light" = nền sáng (Footer/Light Sidebar) */
  surface?: "dark" | "light";
  /** "PC" cho cửa hàng, "OPS" cho Admin/Staff */
  badge?: "PC" | "OPS";
  subtitle?: string;
  size?: number;
  wordmarkScale?: "sm" | "md" | "lg";
  showWordmark?: boolean;
}

export function TechForgeLogo({
  surface = "dark",
  badge = "PC",
  subtitle,
  size = 36,
  wordmarkScale = "md",
  showWordmark = true,
}: TechForgeLogoProps) {
  const isDarkSurface = surface === "dark";

  const wordmarkCls =
    wordmarkScale === "lg"
      ? "text-[18.5px] leading-none"
      : wordmarkScale === "sm"
        ? "text-[14px] leading-none"
        : "text-[16px] leading-none";

  const badgeCls =
    wordmarkScale === "lg"
      ? "px-1.5 py-[3px] text-[10.5px]"
      : wordmarkScale === "sm"
        ? "px-1.5 py-[2px] text-[9px]"
        : "px-1.5 py-[2px] text-[9.5px]";

  const subCls =
    wordmarkScale === "lg"
      ? "mt-1.5 text-[9.5px] tracking-[0.2em]"
      : "mt-1 text-[8.5px] tracking-[0.18em]";

  return (
    <span className="group/logo inline-flex items-center gap-3 select-none">
      <span className="relative flex items-center justify-center transition-transform duration-200 group-hover/logo:scale-105">
        <TechForgeMark size={size} />
      </span>

      {showWordmark && (
        <span className="flex min-w-0 flex-col justify-center leading-none">
          <span className="flex items-center gap-2">
            <span
              className={`font-black tracking-[-0.035em] ${wordmarkCls} ${
                isDarkSurface ? "text-white" : "text-[#0F172A]"
              }`}
            >
              TECH<span className={isDarkSurface ? "text-slate-300" : "text-slate-500"}>FORGE</span>
            </span>
            <span
              className={`rounded-[5px] border font-black leading-none tracking-[0.1em] ${badgeCls} ${
                badge === "OPS"
                  ? isDarkSurface
                    ? "border-white/20 bg-white/10 text-slate-200"
                    : "border-slate-300 bg-slate-100 text-slate-700"
                  : isDarkSurface
                    ? "border-rose-500/45 bg-rose-500/15 text-rose-400"
                    : "border-rose-200 bg-rose-50 text-[#E11D48]"
              }`}
            >
              {badge}
            </span>
          </span>
          {subtitle && (
            <span
              className={`truncate font-semibold uppercase ${subCls} ${
                isDarkSurface ? "text-slate-400" : "text-slate-500"
              }`}
            >
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
