import { useId } from "react";

interface TechForgeMarkProps {
  size?: number;
  tone?: "brand" | "glass";
  surface?: "dark" | "light";
  className?: string;
}

/**
 * Một cánh tuabin xoắn ốc Fibonacci (rotate 0° / 120° / 240° -> 3 cánh "Tam" + xoáy "Sên")
 * Kèm đường gân bắt sáng tạo khối 3D như quạt tản nhiệt VGA flagship.
 */
const TURBO_BLADE_MAIN =
  "M24 6.2 C32.6 6.2 39.6 12.1 40.6 20.5 C35.2 15.0 29.7 13.0 24.4 14.9 C22.1 15.7 20.7 17.5 20.7 19.7 C17.3 18.7 15.2 15.4 16.3 11.7 C17.4 8.2 20.5 6.2 24 6.2 Z";

const TURBO_BLADE_HIGHLIGHT =
  "M24.2 6.8 C31.4 7.0 37.3 11.6 39.4 18.2 C35.2 13.5 30.0 11.4 24.4 12.6 C21.8 13.2 19.7 14.9 18.5 17.0 C18.1 13.0 20.4 8.1 24.2 6.8 Z";

export function TechForgeMark({
  size = 40,
  tone = "brand",
  surface = "dark",
  className = "",
}: TechForgeMarkProps) {
  const uid = useId().replace(/:/g, "");
  const roseId = `ts-rose-${uid}`;
  const mainId = `ts-main-${uid}`;
  const subId = `ts-sub-${uid}`;
  const glowId = `ts-glow-${uid}`;

  const isGlass = tone === "glass";
  const isLight = surface === "light" && !isGlass;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={roseId} x1="15" y1="6" x2="41" y2="21" gradientUnits="userSpaceOnUse">
          {isGlass ? (
            <>
              <stop offset="0%" stopColor="#ffe4e6" />
              <stop offset="55%" stopColor="#fb7185" />
              <stop offset="100%" stopColor="#e11d48" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#fda4af" />
              <stop offset="45%" stopColor="#e11d48" />
              <stop offset="100%" stopColor="#881337" />
            </>
          )}
        </linearGradient>

        <linearGradient id={mainId} x1="15" y1="6" x2="41" y2="21" gradientUnits="userSpaceOnUse">
          {isLight ? (
            <>
              <stop offset="0%" stopColor="#475569" />
              <stop offset="100%" stopColor="#0f172a" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#cbd5e1" />
            </>
          )}
        </linearGradient>

        <linearGradient id={subId} x1="15" y1="6" x2="41" y2="21" gradientUnits="userSpaceOnUse">
          {isGlass ? (
            <>
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#cbd5e1" stopOpacity="0.42" />
            </>
          ) : isLight ? (
            <>
              <stop offset="0%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#475569" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#334155" />
            </>
          )}
        </linearGradient>

        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e11d48" stopOpacity="0.34" />
          <stop offset="68%" stopColor="#e11d48" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#e11d48" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Subtle crimson turbine aura */}
      <circle cx="24" cy="24" r="20" fill={`url(#${glowId})`} />

      {/* Stationary CNC-machined outer shroud ring (3 segmented air-intake arcs) */}
      <circle
        cx="24"
        cy="24"
        r="20.6"
        stroke={isLight ? "#0f172a" : "#ffffff"}
        strokeOpacity={isLight ? "0.18" : "0.22"}
        strokeWidth="1.4"
        strokeDasharray="34 9.15"
        strokeLinecap="round"
        transform="rotate(-18 24 24)"
      />
      {/* Hairline inner bezel guide */}
      <circle
        cx="24"
        cy="24"
        r="18.2"
        stroke={isLight ? "#0f172a" : "#ffffff"}
        strokeOpacity={isLight ? "0.08" : "0.1"}
        strokeWidth="0.7"
      />
      {/* 3 crimson intake markers at 120° spacing ("Tam") */}
      {[0, 120, 240].map((deg) => (
        <g key={deg} transform={`rotate(${deg} 24 24)`}>
          <rect x="23.2" y="1.6" width="1.6" height="3.2" rx="0.8" fill="#e11d48" />
        </g>
      ))}

      {/* Spinning 3-blade rotor group (rotates smoothly 360° inside shroud on logo hover) */}
      <g
        style={{ transformOrigin: "24px 24px" }}
        className="transition-transform duration-700 ease-out group-hover/logo:rotate-[360deg]"
      >
        {/* Blade 1 (0°): Signature Crimson-Rose blade + specular ridge */}
        <path d={TURBO_BLADE_MAIN} fill={`url(#${roseId})`} />
        <path d={TURBO_BLADE_HIGHLIGHT} fill="#ffffff" fillOpacity="0.22" />

        {/* Blade 2 (120°): Obsidian / Platinum White blade + bevel ridge */}
        <g transform="rotate(120 24 24)">
          <path d={TURBO_BLADE_MAIN} fill={`url(#${mainId})`} />
          <path
            d={TURBO_BLADE_HIGHLIGHT}
            fill="#ffffff"
            fillOpacity={isLight ? "0.18" : "0.35"}
          />
        </g>

        {/* Blade 3 (240°): Brushed Titanium blade + rim ridge */}
        <g transform="rotate(240 24 24)">
          <path d={TURBO_BLADE_MAIN} fill={`url(#${subId})`} />
          <path d={TURBO_BLADE_HIGHLIGHT} fill="#ffffff" fillOpacity="0.16" />
        </g>

        {/* 3 rotor hub micro-bolts ("Tam" = 3) */}
        {[60, 180, 300].map((deg) => (
          <g key={deg} transform={`rotate(${deg} 24 24)`}>
            <circle cx="24" cy="18.6" r="0.9" fill={isLight ? "#0f172a" : "#ffffff"} fillOpacity="0.55" />
          </g>
        ))}
      </g>

      {/* Precision center hub bearing */}
      <circle
        cx="24"
        cy="24"
        r="5.0"
        fill={isGlass ? "rgba(15,23,42,0.8)" : isLight ? "#f8fafc" : "#0b1120"}
        stroke={isLight ? "#0f172a" : "#ffffff"}
        strokeOpacity={isLight ? "0.22" : "0.28"}
        strokeWidth="1.2"
      />
      <circle cx="24" cy="24" r="2.3" fill="#e11d48" />
      <circle cx="23.2" cy="23.1" r="0.7" fill="#ffe4e6" />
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
  size = 40,
  wordmarkScale = "md",
  showWordmark = true,
}: TechForgeLogoProps) {
  const isDarkSurface = surface === "dark";

  const wordmarkCls =
    wordmarkScale === "lg"
      ? "text-[21px] leading-none"
      : wordmarkScale === "sm"
        ? "text-[15px] leading-none"
        : "text-[17.5px] leading-none";

  const badgeCls =
    wordmarkScale === "lg"
      ? "px-1.5 py-[2.5px] text-[9.5px]"
      : wordmarkScale === "sm"
        ? "px-1 py-[1.5px] text-[8px]"
        : "px-1.5 py-[2px] text-[8.5px]";

  const subCls =
    wordmarkScale === "lg"
      ? "mt-1.5 text-[9px] tracking-[0.23em]"
      : "mt-1 text-[8px] tracking-[0.19em]";

  return (
    <span className="group/logo inline-flex items-center gap-3 select-none">
      <span className="relative flex items-center justify-center transition-transform duration-200 group-hover/logo:scale-105">
        <TechForgeMark size={size + 2} surface={surface} />
      </span>

      {showWordmark && (
        <span className="flex min-w-0 flex-col justify-center leading-none">
          <span className="flex items-center gap-2">
            <span
              className={`relative flex items-center gap-1.5 font-black uppercase tracking-[0.02em] whitespace-nowrap italic ${wordmarkCls}`}
            >
              <span className={isDarkSurface ? "text-white" : "text-[#0F172A]"}>
                TAM
              </span>
              <span
                aria-hidden="true"
                className="inline-block h-3.5 w-[2.5px] skew-x-[-16deg] rounded-full bg-gradient-to-b from-rose-300 to-[#E11D48]"
              />
              <span
                className={
                  isDarkSurface
                    ? "bg-gradient-to-r from-rose-300 via-rose-400 to-[#E11D48] bg-clip-text text-transparent"
                    : "bg-gradient-to-r from-[#E11D48] to-rose-700 bg-clip-text text-transparent"
                }
              >
                SÊN
              </span>
              <span
                aria-hidden="true"
                className="absolute right-0 -bottom-[3px] h-[2px] w-[38%] skew-x-[-18deg] rounded-full bg-gradient-to-r from-[#E11D48] to-rose-400 opacity-90 transition-all duration-300 group-hover/logo:w-full"
              />
            </span>
            <span
              className={`rounded-full border font-extrabold leading-none tracking-[0.08em] ${badgeCls} ${
                badge === "OPS"
                  ? isDarkSurface
                    ? "border-white/20 bg-white/10 text-slate-200"
                    : "border-slate-300 bg-slate-100 text-slate-700"
                  : isDarkSurface
                    ? "border-rose-500/45 bg-rose-500/15 text-rose-300"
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
