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

const METHOD_STYLES: Record<ApiContractItem["method"], string> = {
  GET: "border-sky-400/30 bg-sky-400/10 text-sky-300",
  POST: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  PATCH: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  DELETE: "border-rose-400/30 bg-rose-400/10 text-rose-300",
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
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:py-10">
      {/* Double-Bezel Header */}
      <div className="rounded-3xl bg-white/[0.025] p-1.5 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.8)] ring-1 ring-white/10">
        <div className="rounded-[calc(1.5rem-0.375rem)] bg-[#0c0e15] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-sky-400/35 bg-sky-400/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-sky-300">
                SKELETON · CHỜ CODE THẬT
              </span>
              <span className="rounded-md border border-white/10 bg-[#07080d] px-2.5 py-0.5 font-mono text-[11px] text-slate-300">
                {route}
              </span>
            </div>
            <Link
              href="/"
              className="text-xs font-medium text-slate-400 transition hover:text-sky-300"
            >
              ← Bảng điều phối
            </Link>
          </div>

          <h1 className="mt-4 text-balance text-2xl font-bold tracking-[-0.025em] text-white sm:text-3xl">
            {title}
          </h1>
          <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-slate-300">
            {subtitle}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-[#07080d] px-3.5 py-2.5 text-xs">
            <FileCode2 className="h-4 w-4 text-sky-400" strokeWidth={1.75} />
            <span className="text-slate-400">File thay thế khi hoàn thiện:</span>
            <code className="font-mono text-sky-300">{filePath}</code>
          </div>
        </div>
      </div>

      {/* Role assignments */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {owners.map((owner) => (
          <div
            key={`${owner.role}-${owner.task}`}
            className="rounded-2xl border border-white/10 bg-[#0c0e15] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
          >
            <span className="inline-block rounded border border-sky-400/30 bg-sky-400/10 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-300">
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
        <section className="rounded-2xl bg-white/[0.02] p-1.5 ring-1 ring-white/10">
          <div className="h-full rounded-xl bg-[#0c0e15] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-sky-300">
              <CheckSquare className="h-4 w-4" strokeWidth={1.75} />
              Checklist yêu cầu cần điền
            </h2>
            <ul className="mt-4 space-y-2.5">
              {requirements.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 rounded-xl border border-white/[0.07] bg-[#07080d]/80 px-3.5 py-2.5 text-sm leading-relaxed text-slate-200"
                >
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="space-y-5">
          <div className="rounded-2xl bg-white/[0.02] p-1.5 ring-1 ring-white/10">
            <div className="rounded-xl bg-[#0c0e15] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
              <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-slate-200">
                <Server className="h-4 w-4 text-sky-400" strokeWidth={1.75} />
                API Endpoint cần kết nối
              </h2>
              <div className="mt-4 space-y-2.5">
                {apis.map((api) => (
                  <div
                    key={`${api.method}-${api.endpoint}`}
                    className="rounded-xl border border-white/[0.07] bg-[#07080d]/80 p-3"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${METHOD_STYLES[api.method]}`}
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
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0c0e15] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-slate-200">
              <Code2 className="h-4 w-4 text-sky-400" strokeWidth={1.75} />
              Thư viện &amp; Tài nguyên sẵn có
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {resources.map((res) => (
                <li
                  key={res}
                  className="rounded-lg border border-white/10 bg-[#07080d] px-2.5 py-1 font-mono text-[11px] text-slate-300"
                >
                  {res}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* Visual Wireframe Layout Preview */}
      <section className="rounded-2xl border border-dashed border-white/15 bg-[#0c0e15]/60 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-slate-300">
            <Layers className="h-4 w-4 text-sky-400" strokeWidth={1.75} />
            Bố cục giao diện dự kiến (Wireframe)
          </h2>
          <span className="font-mono text-[11px] text-slate-500">
            Responsive Grid
          </span>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {wireframeBlocks.map((block) => (
            <div
              key={block.title}
              className={`rounded-xl border border-white/10 bg-[#07080d]/85 p-4 ${
                block.span === "full" ? "md:col-span-2" : ""
              }`}
            >
              <p className="text-sm font-semibold text-white">{block.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                {block.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Flow navigation */}
      {(prevLink || nextLink) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
          {prevLink ? (
            <Link
              href={prevLink.href}
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-xs font-medium text-slate-200 transition hover:border-white/25 hover:bg-white/[0.07]"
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
              className="inline-flex items-center gap-2 rounded-full bg-sky-400/15 px-4 py-2 text-xs font-semibold text-sky-300 ring-1 ring-sky-400/35 transition hover:bg-sky-400/25"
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
