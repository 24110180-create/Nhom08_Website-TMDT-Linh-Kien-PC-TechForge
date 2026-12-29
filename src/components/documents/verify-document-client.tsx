"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, FileCheck2, Search, ShieldAlert, ShieldCheck } from "lucide-react";
import { CopyableCode } from "@/components/shared/copyable-code";
import { formatVnd } from "@/lib/security";

interface VerifyResultDTO {
  docCode: string;
  docType: "BUILD_QUOTE" | "ORDER_INVOICE";
  referenceId: string;
  linkedOrderCode?: string | null;
  ownerName: string;
  createdAt: string;
  payloadJson: {
    docCode?: string;
    orderCode?: string;
    segment?: string;
    totalAmount?: number;
    items?: Array<{
      slotCode: string;
      sku: string;
      name: string;
      quantity: number;
      unitPrice: number;
    }>;
  };
  storedHash: string;
  computedHash: string;
  storedSignature: string;
  hashValid: boolean;
  signatureValid: boolean;
  isAuthentic: boolean;
}

export function VerifyDocumentClient({ initialCode = "" }: { initialCode?: string }) {
  const [code, setCode] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VerifyResultDTO | null>(null);

  const runVerify = useCallback(async (targetCode: string) => {
    const cleaned = targetCode.trim().toUpperCase();
    if (!cleaned) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(`/api/documents/verify?code=${encodeURIComponent(cleaned)}`);
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: VerifyResultDTO;
      };
      if (!res.ok || !json.success || !json.data) {
        setError(json.error ?? "Không tìm thấy chứng từ.");
        return;
      }
      setResult(json.data);
    } catch {
      setError("Lỗi kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialCode) return;
    const timer = setTimeout(() => {
      setCode(initialCode);
      void runVerify(initialCode);
    }, 0);
    return () => clearTimeout(timer);
  }, [initialCode, runVerify]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runVerify(code);
  }

  return (
    <div className="space-y-6">
      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-white p-5 ring-1 ring-slate-200/80 sm:p-6"
      >
        <label
          htmlFor="doc-code-input"
          className="block text-xs font-extrabold uppercase tracking-wider text-[#0F172A]"
        >
          Nhập mã chứng từ (QT-/INV-) hoặc mã đơn hàng (TFO-...)
        </label>
        <div className="mt-2.5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="doc-code-input"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Ví dụ: QT-2026-S0001, INV-2026-... hoặc TFO-..."
              className="h-11 w-full rounded-xl border border-slate-300 bg-[#F8FAFC] pr-4 pl-10 text-sm font-semibold uppercase text-[#0F172A] tabular-nums focus:border-[#E11D48] focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !code.trim()}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#E11D48] px-6 text-sm font-bold text-white transition-all hover:bg-[#BE123C] disabled:opacity-50 active:scale-95"
          >
            <FileCheck2 className="h-4 w-4" />
            {loading ? "Đang xác thực..." : "Kiểm tra tính toàn vẹn"}
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-[#475569]">
          <span>Thử nhanh mã mẫu từ seed DB:</span>
          {["QT-2026-S0001", "QT-2026-S0002"].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setCode(sample);
                void runVerify(sample);
              }}
              className="rounded-md border border-slate-200 bg-[#F8FAFC] px-2 py-0.5 font-semibold text-[#0F172A] tabular-nums hover:border-rose-400 hover:text-[#E11D48]"
            >
              {sample}
            </button>
          ))}
        </div>
      </form>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#E11D48]" />
          <div>
            <p className="font-extrabold">Không thể xác thực chứng từ</p>
            <p className="mt-0.5 text-xs">{error}</p>
          </div>
        </div>
      )}

      {/* Result */}
      {result && (
        <div
          className={`overflow-hidden rounded-2xl border-2 bg-white shadow-sm ${
            result.isAuthentic ? "border-[#10B981]" : "border-[#E11D48]"
          }`}
        >
          <div
            className={`flex flex-wrap items-center justify-between gap-3 px-6 py-4 text-white ${
              result.isAuthentic ? "bg-[#10B981]" : "bg-[#E11D48]"
            }`}
          >
            <div className="flex items-center gap-2.5">
              {result.isAuthentic ? (
                <ShieldCheck className="h-6 w-6" />
              ) : (
                <ShieldAlert className="h-6 w-6" />
              )}
              <div>
                <p className="text-base font-extrabold">
                  {result.isAuthentic
                    ? "CHỨNG TỪ HỢP LỆ — CHƯA BỊ CHỈNH SỬA"
                    : "CẢNH BÁO GIẢ MẠO — CHỮ KÝ SỐ KHÔNG KHỚP!"}
                </p>
                <p className="text-xs opacity-90 tabular-nums">
                  {result.docCode} ·{" "}
                  {result.docType === "BUILD_QUOTE" ? "Báo giá Build PC" : "Hóa đơn điện tử"}
                  {result.linkedOrderCode ? ` · Đơn hàng ${result.linkedOrderCode}` : ""}
                </p>
              </div>
            </div>
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
              {result.isAuthentic ? "VERIFIED" : "TAMPERED"}
            </span>
          </div>

          <div className="space-y-5 p-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-3.5">
                <p className="text-[11px] text-[#475569]">Chủ chứng từ</p>
                <p className="mt-0.5 text-sm font-bold text-[#0F172A]">{result.ownerName}</p>
                {result.linkedOrderCode && (
                  <div className="mt-1.5">
                    <CopyableCode code={result.linkedOrderCode} variant="order" />
                  </div>
                )}
              </div>
              <div className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-3.5">
                <p className="text-[11px] text-[#475569]">Thời điểm ký số</p>
                <p className="mt-0.5 text-xs font-bold text-[#0F172A] tabular-nums">
                  {new Date(result.createdAt).toLocaleString("vi-VN")}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-3.5">
                <p className="text-[11px] text-[#475569]">Tổng giá trị ký số</p>
                <p className="mt-0.5 text-base font-extrabold text-[#E11D48] tabular-nums">
                  {result.payloadJson.totalAmount
                    ? formatVnd(result.payloadJson.totalAmount)
                    : "—"}
                </p>
              </div>
            </div>

            {/* Cryptographic Verification */}
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#0F172A]">SHA-256 Payload Hash</span>
                <span
                  className={`inline-flex items-center gap-1 font-bold ${
                    result.hashValid ? "text-emerald-700" : "text-[#E11D48]"
                  }`}
                >
                  {result.hashValid ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  )}
                  {result.hashValid ? "Khớp 100%" : "Sai lệch"}
                </span>
              </div>
              <p className="break-all rounded border border-slate-200 bg-white p-2 text-[10px] text-[#0F172A] tabular-nums">
                Lưu trữ: {result.storedHash}
              </p>
              <p className="break-all rounded border border-slate-200 bg-white p-2 text-[10px] text-[#475569] tabular-nums">
                Tính lại: {result.computedHash}
              </p>

              <div className="flex items-center justify-between pt-2">
                <span className="font-bold text-[#0F172A]">HMAC-SHA256 Digital Signature</span>
                <span
                  className={`inline-flex items-center gap-1 font-bold ${
                    result.signatureValid ? "text-emerald-700" : "text-[#E11D48]"
                  }`}
                >
                  {result.signatureValid ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  )}
                  {result.signatureValid ? "Chữ ký hợp lệ" : "Không hợp lệ"}
                </span>
              </div>
              <p className="break-all rounded border border-slate-200 bg-white p-2 text-[10px] text-[#0F172A] tabular-nums">
                {result.storedSignature}
              </p>
            </div>

            {/* Line Items */}
            {result.payloadJson.items && result.payloadJson.items.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[500px] text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-[#475569]">
                    <tr>
                      <th className="px-3 py-2">Slot</th>
                      <th className="px-3 py-2">Mã SKU</th>
                      <th className="px-3 py-2">Tên linh kiện</th>
                      <th className="px-3 py-2 text-center">SL</th>
                      <th className="px-3 py-2 text-right">Đơn giá</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {result.payloadJson.items.map((it, idx) => (
                      <tr key={`${it.sku}-${idx}`}>
                        <td className="px-3 py-2 font-bold text-[#E11D48]">{it.slotCode}</td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          <CopyableCode code={it.sku} variant="sku" />
                        </td>
                        <td className="px-3 py-2 font-semibold text-[#0F172A]">{it.name}</td>
                        <td className="px-3 py-2 text-center tabular-nums">{it.quantity}</td>
                        <td className="px-3 py-2 text-right font-bold text-[#0F172A] tabular-nums">
                          {formatVnd(it.unitPrice)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
