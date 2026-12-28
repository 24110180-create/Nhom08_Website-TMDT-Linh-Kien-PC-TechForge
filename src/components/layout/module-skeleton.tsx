import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckSquare,
  Code2,
  FileCode2,
  Layers,
  Server,
} from "lucide-react";

export type MemberRole = "SV1" | "SV2" | "SV3";

export interface RoleAssignment {
  role: MemberRole;
  task: string;
}

export interface ApiContractItem {
  method: "GET" | "POST" | "PATCH" | "DELETE";
  endpoint: string;
  note: string;
}

export interface WireframeBlock {
  title: string;
  description: string;
  span?: "full" | "half";
}

export interface ModuleSkeletonProps {
  route: string;
  title: string;
  subtitle: string;
  filePath: string;
  owners: RoleAssignment[];
  requirements: string[];
  apis: ApiContractItem[];
  resources: string[];
  wireframeBlocks: WireframeBlock[];
  prevLink?: { href: string; label: string };
  nextLink?: { href: string; label: string };
}

const ROLE_STYLES: Record<MemberRole, string> = {
  SV1: "border-cyan-500/40 bg-cyan-500/10 text-cyan-300",
  SV2: "border-violet-500/40 bg-violet-500/10 text-violet-300",
  SV3: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
};

const METHOD_STYLES: Record<ApiContractItem["method"], string> = {
  GET: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  POST: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  PATCH: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  DELETE: "bg-rose-500/15 text-rose-300 border-rose-500/30",
};

export function ModuleSkeleton({
  route,
  title,
  subtitle,
  filePath,
  owners,
  requirements,
  apis,
  resources,
  wireframeBlocks,
  prevLink,
  nextLink,
}: ModuleSkeletonProps) {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      {/* Header banner */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-amber-300">
              KHUNG CHỜ · CHƯA ĐIỀN UI THẬT
            </span>
            <span className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-0.5 font-mono text-xs text-slate-300">
              Route: {route}
            </span>
          </div>
          <Link
            href="/"
            className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
          >
            ← Về bảng điều phối
          </Link>
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          {title}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">
          {subtitle}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5 text-xs">
          <FileCode2 className="h-4 w-4 text-cyan-400" />
          <span className="text-slate-400">File cần thay thế khi code:</span>
          <code className="font-mono text-cyan-300">{filePath}</code>
        </div>
      </div>

      {/* Role assignment */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {owners.map((owner) => (
          <div
            key={`${owner.role}-${owner.task}`}
            className="rounded-xl border border-slate-800 bg-slate-900/60 p-4"
          >
            <span
              className={`inline-block rounded-md border px-2 py-0.5 font-mono text-xs font-bold ${ROLE_STYLES[owner.role]}`}
            >
              {owner.role} phụ trách
            </span>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-200">
              {owner.task}
            </p>
          </div>
        ))}
      </div>

      {/* Checklist + API Contracts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-cyan-300">
            <CheckSquare className="h-4 w-4" />
            Checklist yêu cầu cần điền (theo đề tài)
          </h2>
          <ul className="mt-4 space-y-2.5">
            {requirements.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 rounded-lg border border-slate-800/80 bg-slate-950/50 px-3 py-2 text-sm text-slate-200"
              >
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-cyan-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-6">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-emerald-300">
              <Server className="h-4 w-4" />
              API Endpoint cần kết nối
            </h2>
            <div className="mt-4 space-y-2.5">
              {apis.map((api) => (
                <div
                  key={`${api.method}-${api.endpoint}`}
                  className="rounded-lg border border-slate-800/80 bg-slate-950/60 p-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded border px-1.5 py-0.5 font-mono text-[11px] font-bold ${METHOD_STYLES[api.method]}`}
                    >
                      {api.method}
                    </span>
                    <code className="font-mono text-xs text-slate-100">
                      {api.endpoint}
                    </code>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400">{api.note}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-violet-300">
              <Code2 className="h-4 w-4" />
              Thư viện & Tài nguyên sẵn có dùng cho trang này
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {resources.map((res) => (
                <li
                  key={res}
                  className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1 font-mono text-xs text-slate-300"
                >
                  {res}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* Visual Wireframe Layout Preview */}
      <section className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-300">
            <Layers className="h-4 w-4 text-cyan-400" />
            Bố cục giao diện dự kiến (Wireframe để SV2 / SV3 dựng theo)
          </h2>
          <span className="font-mono text-[11px] text-slate-500">
            12-col Responsive Grid
          </span>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {wireframeBlocks.map((block) => (
            <div
              key={block.title}
              className={`rounded-xl border border-dashed border-slate-700/80 bg-slate-950/60 p-4 ${
                block.span === "full" ? "md:col-span-2" : ""
              }`}
            >
              <p className="text-sm font-semibold text-slate-200">
                {block.title}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                {block.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Flow navigation */}
      {(prevLink || nextLink) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
          {prevLink ? (
            <Link
              href={prevLink.href}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500/40"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {prevLink.label}
            </Link>
          ) : (
            <span />
          )}
          {nextLink && (
            <Link
              href={nextLink.href}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-300 ring-1 ring-cyan-500/40 hover:bg-cyan-500/25"
            >
              {nextLink.label}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
