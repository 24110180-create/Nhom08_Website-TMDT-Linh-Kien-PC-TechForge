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
      className={`shrink-0 overflow-visible ${className}`}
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
          <stop offset="0%" stopColor="#e11d48" stopOpacity="0.45" />
          <stop offset="62%" stopColor="#e11d48" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#e11d48" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Breathing ambient turbine aura */}
      <circle
        cx="24"
        cy="24"
        r="21"
        fill={`url(#${glowId})`}
        style={{ transformOrigin: "24px 24px" }}
        className="ts-aura"
      />

      {/* Counter-rotating CNC outer segmented shroud ring */}
      <g style={{ transformOrigin: "24px 24px" }} className="ts-shroud">
        <circle
          cx="24"
          cy="24"
          r="20.6"
          stroke={isLight ? "#0f172a" : "#ffffff"}
          strokeOpacity={isLight ? "0.2" : "0.24"}
          strokeWidth="1.4"
          strokeDasharray="34 9.15"
          strokeLinecap="round"
        />
        {[0, 120, 240].map((deg) => (
          <g key={deg} transform={`rotate(${deg} 24 24)`}>
            <rect x="23.2" y="1.4" width="1.6" height="3.2" rx="0.8" fill="#e11d48" />
          </g>
        ))}
      </g>

      {/* Hairline inner bezel guide */}
      <circle
        cx="24"
        cy="24"
        r="18.2"
        stroke={isLight ? "#0f172a" : "#ffffff"}
        strokeOpacity={isLight ? "0.09" : "0.11"}
        strokeWidth="0.7"
      />

      {/* Living 3-blade rotor (quay êm liên tục -> tăng tốc mượt khi rê chuột!) */}
      <g style={{ transformOrigin: "24px 24px" }} className="ts-rotor">
        <path d={TURBO_BLADE_MAIN} fill={`url(#${roseId})`} />
        <path d={TURBO_BLADE_HIGHLIGHT} fill="#ffffff" fillOpacity="0.26" />

        <g transform="rotate(120 24 24)">
          <path d={TURBO_BLADE_MAIN} fill={`url(#${mainId})`} />
          <path
            d={TURBO_BLADE_HIGHLIGHT}
            fill="#ffffff"
            fillOpacity={isLight ? "0.18" : "0.38"}
          />
        </g>

        <g transform="rotate(240 24 24)">
          <path d={TURBO_BLADE_MAIN} fill={`url(#${subId})`} />
          <path d={TURBO_BLADE_HIGHLIGHT} fill="#ffffff" fillOpacity="0.18" />
        </g>

        {/* 3 rotor hub micro-bolts ("Tam" = 3) */}
        {[60, 180, 300].map((deg) => (
          <g key={deg} transform={`rotate(${deg} 24 24)`}>
            <circle cx="24" cy="18.6" r="0.95" fill={isLight ? "#0f172a" : "#ffffff"} fillOpacity="0.6" />
          </g>
        ))}
      </g>

      {/* Precision center hub bearing + pulsing crimson core */}
      <circle
        cx="24"
        cy="24"
        r="5.0"
        fill={isGlass ? "rgba(15,23,42,0.84)" : isLight ? "#f8fafc" : "#0b1120"}
        stroke={isLight ? "#0f172a" : "#ffffff"}
        strokeOpacity={isLight ? "0.22" : "0.3"}
        strokeWidth="1.2"
      />
      <circle cx="24" cy="24" r="2.4" fill="#e11d48" className="ts-core-dot" />
      <circle cx="23.2" cy="23.1" r="0.75" fill="#ffe4e6" />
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
      ? "text-[20px] leading-[1.35]"
      : wordmarkScale === "sm"
        ? "text-[14.5px] leading-[1.35]"
        : "text-[17px] leading-[1.35]";

  const badgeCls =
    wordmarkScale === "lg"
      ? "px-1.5 py-[2.5px] text-[9.5px]"
      : wordmarkScale === "sm"
        ? "px-1 py-[1.5px] text-[8px]"
        : "px-1.5 py-[2px] text-[8.5px]";

  const subCls =
    wordmarkScale === "lg"
      ? "mt-[1px] text-[9px] tracking-[0.23em]"
      : "mt-[1px] text-[8px] tracking-[0.19em]";

  return (
    <span className="group/logo inline-flex items-center gap-3 select-none">
      <span className="relative flex items-center justify-center transition-transform duration-300 group-hover/logo:scale-105">
        <TechForgeMark size={size + 2} surface={surface} />
      </span>

      {showWordmark && (
        <span className="flex min-w-0 flex-col justify-center">
          <span className="flex items-center gap-2">
            {/* Leading-[1.35] + padding top/right rộng rãi để dấu mũ & dấu sắc chữ Ê không bao giờ bị bg-clip-text cắt */}
            <span
              className={`relative flex items-center gap-1.5 font-black uppercase tracking-[0.02em] whitespace-nowrap italic ${wordmarkCls}`}
            >
              <span className={isDarkSurface ? "text-white" : "text-[#0F172A]"}>
                TAM
              </span>
              <span
                aria-hidden="true"
                className="inline-block h-3.5 w-[2.5px] skew-x-[-16deg] rounded-full bg-gradient-to-b from-rose-300 to-[#E11D48] transition-transform duration-300 group-hover/logo:scale-y-115"
              />
              <span
                className={`inline-block pr-1.5 pt-1 -mt-1 bg-clip-text text-transparent ${
                  isDarkSurface ? "ts-wordmark-dark" : "ts-wordmark-light"
                }`}
              >
                SÊN
              </span>
              {/* Speed-slash underline echoing airflow */}
              <span
                aria-hidden="true"
                className="absolute right-1 bottom-[1px] h-[2px] w-[38%] skew-x-[-18deg] rounded-full bg-gradient-to-r from-[#E11D48] via-rose-400 to-rose-200 opacity-90 shadow-[0_0_8px_rgba(225,29,72,0.5)] transition-all duration-300 group-hover/logo:w-[calc(100%-4px)]"
              />
            </span>
            <span
              className={`rounded-full border font-extrabold leading-none tracking-[0.08em] transition-all duration-300 ${badgeCls} ${
                badge === "OPS"
                  ? isDarkSurface
                    ? "border-white/20 bg-white/10 text-slate-200 group-hover/logo:border-white/40"
                    : "border-slate-300 bg-slate-100 text-slate-700 group-hover/logo:border-slate-400"
                  : isDarkSurface
                    ? "border-rose-500/45 bg-rose-500/15 text-rose-300 group-hover/logo:border-rose-400 group-hover/logo:shadow-[0_0_10px_rgba(225,29,72,0.35)]"
                    : "border-rose-200 bg-rose-50 text-[#E11D48] group-hover/logo:border-rose-300"
              }`}
            >
              {badge}
            </span>
          </span>
          {subtitle && (
            <span
              className={`truncate font-semibold uppercase leading-tight ${subCls} ${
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
