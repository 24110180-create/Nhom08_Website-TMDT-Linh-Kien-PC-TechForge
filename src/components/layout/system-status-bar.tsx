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
      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs ${
        state.loading
          ? "border-slate-800 bg-slate-900/70 text-slate-300"
          : state.ok
            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
            : "border-amber-500/30 bg-amber-500/10 text-amber-300"
      }`}
    >
      <div className="flex items-center gap-2">
        {state.loading ? (
          <Activity className="h-4 w-4 animate-pulse text-cyan-400" />
        ) : state.ok ? (
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
        ) : (
          <AlertTriangle className="h-4 w-4 text-amber-400" />
        )}
        <span className="font-medium">{state.message}</span>
      </div>
      <span className="font-mono text-[11px] opacity-80">GET /api/health</span>
    </div>
  );
}
