"use client";

import { useEffect, useState } from "react";
import { Activity, AlertTriangle, CheckCircle2 } from "lucide-react";

interface HealthState {
  loading: boolean;
  ok: boolean;
  message: string;
}

export function SystemStatusBar() {
  const [state, setState] = useState<HealthState>({
    loading: true,
    ok: false,
    message: "Đang kiểm tra kết nối MySQL 8.0...",
  });

  useEffect(() => {
    let active = true;
    fetch("/api/health")
      .then(async (res) => {
        const json = (await res.json()) as {
          success: boolean;
          data?: { database?: string };
          error?: { message?: string };
        };
        if (!active) return;
        if (res.ok && json.success) {
          setState({
            loading: false,
            ok: true,
            message: `MySQL 8.0 đã sẵn sàng (${json.data?.database ?? "connected"})`,
          });
        } else {
          setState({
            loading: false,
            ok: false,
            message:
              json.error?.message ??
              "Chưa kết nối được MySQL (hãy bật MYSQL80 và kiểm tra .env)",
          });
        }
      })
      .catch(() => {
        if (!active) return;
        setState({
          loading: false,
          ok: false,
          message: "Không gọi được /api/health",
        });
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-colors ${
        state.loading
          ? "border-white/10 bg-white/[0.03] text-slate-300"
          : state.ok
            ? "border-emerald-400/25 bg-emerald-400/[0.07] text-emerald-200"
            : "border-amber-400/25 bg-amber-400/[0.07] text-amber-200"
      }`}
    >
      <div className="flex items-center gap-2">
        {state.loading ? (
          <Activity className="h-3.5 w-3.5 animate-pulse text-sky-400" strokeWidth={1.8} />
        ) : state.ok ? (
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" strokeWidth={1.8} />
        ) : (
          <AlertTriangle className="h-3.5 w-3.5 text-amber-400" strokeWidth={1.8} />
        )}
        <span className="font-medium">{state.message}</span>
      </div>
      <span className="font-mono text-[11px] opacity-75">GET /api/health</span>
    </div>
  );
}
