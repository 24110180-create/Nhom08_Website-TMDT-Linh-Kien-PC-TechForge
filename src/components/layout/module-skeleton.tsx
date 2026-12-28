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
  GET: "border-blue-200 bg-blue-50 text-blue-700",
  POST: "border-emerald-200 bg-emerald-50 text-emerald-700",
  PATCH: "border-amber-200 bg-amber-50 text-amber-700",
  DELETE: "border-rose-200 bg-rose-50 text-rose-700",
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
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:py-12">
      {/* Double-Bezel White Header Sheet */}
      <div className="rounded-3xl bg-slate-900/[0.03] p-1.5 ring-1 ring-slate-900/[0.06]">
        <div className="rounded-[calc(1.5rem-0.375rem)] bg-white p-6 shadow-[0_16px_40px_-20px_rgba(15,23,42,0.12)] sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-0.5 font-mono text-[11px] font-semibold text-blue-700">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                SKELETON
              </span>
              <span className="rounded-full border border-slate-200 bg-[#F6F7FB] px-3 py-0.5 font-mono text-[11px] font-medium text-slate-700">
                {route}
              </span>
            </div>
            <Link
              href="/"
              className="text-xs font-semibold text-slate-500 transition hover:text-blue-600"
            >
              ← Bảng điều phối
            </Link>
          </div>

          <h1 className="mt-4 text-balance text-2xl font-extrabold tracking-[-0.03em] text-slate-950 sm:text-3xl">
            {title}
          </h1>
          <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-slate-600">
            {subtitle}
          </p>

          <div className="mt-5 inline-flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-[#F6F7FB] px-3.5 py-2 text-xs">
            <FileCode2 className="h-4 w-4 text-blue-600" strokeWidth={1.75} />
            <span className="text-slate-500">File thay thế khi hoàn thiện:</span>
            <code className="font-mono font-semibold text-slate-900">{filePath}</code>
          </div>
        </div>
      </div>

      {/* Role assignments */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {owners.map((owner) => (
          <div
            key={`${owner.role}-${owner.task}`}
            className="rounded-2xl border border-slate-200/85 bg-white p-5 shadow-[0_4px_16px_-10px_rgba(15,23,42,0.06)]"
          >
            <span className="inline-block rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-bold text-blue-700">
              {owner.role} phụ trách
            </span>
            <p className="mt-3 text-sm leading-relaxed text-slate-700">
              {owner.task}
            </p>
          </div>
        ))}
      </div>

      {/* Checklist + API Contracts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200/85 bg-white p-6 shadow-[0_4px_20px_-12px_rgba(15,23,42,0.07)]">
          <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-blue-700">
            <CheckSquare className="h-4 w-4" strokeWidth={1.75} />
            Checklist yêu cầu cần điền
          </h2>
          <ul className="mt-4 space-y-2.5">
            {requirements.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 rounded-xl border border-slate-200/70 bg-[#F8FAFC] px-3.5 py-2.5 text-sm leading-relaxed text-slate-700"
              >
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-5">
          <div className="rounded-2xl border border-slate-200/85 bg-white p-6 shadow-[0_4px_20px_-12px_rgba(15,23,42,0.07)]">
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-slate-900">
              <Server className="h-4 w-4 text-blue-600" strokeWidth={1.75} />
              API Endpoint cần kết nối
            </h2>
            <div className="mt-4 space-y-2.5">
              {apis.map((api) => (
                <div
                  key={`${api.method}-${api.endpoint}`}
                  className="rounded-xl border border-slate-200/70 bg-[#F8FAFC] p-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${METHOD_STYLES[api.method]}`}
                    >
                      {api.method}
                    </span>
                    <code className="font-mono text-xs font-semibold text-slate-900">
                      {api.endpoint}
                    </code>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600">{api.note}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/85 bg-white p-6 shadow-[0_4px_20px_-12px_rgba(15,23,42,0.07)]">
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-slate-900">
              <Code2 className="h-4 w-4 text-blue-600" strokeWidth={1.75} />
              Thư viện &amp; Tài nguyên sẵn có
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {resources.map((res) => (
                <li
                  key={res}
                  className="rounded-lg border border-slate-200 bg-[#F6F7FB] px-2.5 py-1 font-mono text-[11px] font-medium text-slate-700"
                >
                  {res}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* Clean Recessed Layout Wireframe Preview (no dashed clutter) */}
      <section className="rounded-3xl bg-[#EEF1F7] p-5 ring-1 ring-slate-900/[0.05]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-slate-700">
            <Layers className="h-4 w-4 text-blue-600" strokeWidth={1.75} />
            Bố cục giao diện dự kiến
          </h2>
          <span className="font-mono text-[11px] text-slate-500">
            Responsive Grid
          </span>
        </div>

        <div className="mt-4 grid gap-3.5 md:grid-cols-2">
          {wireframeBlocks.map((block) => (
            <div
              key={block.title}
              className={`rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs ${
                block.span === "full" ? "md:col-span-2" : ""
              }`}
            >
              <p className="text-sm font-bold text-slate-900">{block.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                {block.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Flow navigation */}
      {(prevLink || nextLink) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-6">
          {prevLink ? (
            <Link
              href={prevLink.href}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-950"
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
              className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-600"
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
