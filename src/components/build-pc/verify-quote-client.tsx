"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Loader2, Search, ShieldAlert, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatVnd } from "@/lib/format";

interface VerifyResponseData {
  isAuthentic: boolean;
  isValid: boolean;
  signatureValid: boolean;
  hashMatches: boolean;
  isExpired: boolean;
  isRevoked: boolean;
  quotation: {
    verifyCode: string;
    customerName: string | null;
    customerEmail: string | null;
    totalAmount: number;
    docHashSha256: string;
    recomputedHash: string;
    digitalSignature: string;
    publicKeyId: string | null;
    createdAt: string;
    expiresAt: string;
    build: {
      buildName: string;
      shareCode: string;
      targetSegment: string;
      totalWattage: number;
    };
  };
  items: Array<{
    slotRole: string;
    quantity: number;
    sku: string;
    name: string;
    slug: string;
    unitPrice: number;
  }>;
}

export function VerifyQuoteClient({ initialCode = "" }: { initialCode?: string }) {
  const [code, setCode] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<VerifyResponseData | null>(null);

  const runVerify = useCallback(async (targetCode: string) => {
    const trimmed = targetCode.trim().toUpperCase();
    if (!trimmed) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/build-pc/quotation/verify?code=${encodeURIComponent(trimmed)}`,
        { cache: "no-store" },
      );
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: VerifyResponseData;
      };
      if (!json.success || !json.data) {
        setResult(null);
        setErrorMsg(json.error || "Không thể xác thực báo giá.");
        return;
      }
      setResult(json.data);
    } catch {
      setErrorMsg("Lỗi kết nối máy chủ xác thực.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const trimmed = initialCode.trim().toUpperCase();
    if (!trimmed) return;
    let cancelled = false;
    fetch(`/api/build-pc/quotation/verify?code=${encodeURIComponent(trimmed)}`, {
      cache: "no-store",
    })
      .then((res) => res.json())
      .then(
        (json: {
          success: boolean;
          error?: string;
          data?: VerifyResponseData;
        }) => {
          if (cancelled) return;
          if (!json.success || !json.data) {
            setResult(null);
            setErrorMsg(json.error || "Không thể xác thực báo giá.");
          } else {
            setErrorMsg(null);
            setResult(json.data);
          }
        },
      )
      .catch(() => {
        if (!cancelled) setErrorMsg("Lỗi kết nối máy chủ xác thực.");
      });
    return () => {
      cancelled = true;
    };
  }, [initialCode]);

  return (
    <div className="space-y-6">
      <Card className="border-slate-800 bg-slate-900/75">
        <CardContent className="p-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runVerify(code);
            }}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Nhập mã xác thực trên PDF (VD: TFQ-...)"
                className="h-11 border-slate-800 bg-slate-950 pl-9 font-mono text-sm"
              />
            </div>
            <Button
              type="submit"
              size="lg"
              disabled={loading}
              className="h-11 gap-2 bg-cyan-500 font-bold text-slate-950 hover:bg-cyan-400"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
              Kiểm tra chữ ký số
            </Button>
          </form>
        </CardContent>
      </Card>

      {errorMsg && (
        <Card className="border-rose-500/40 bg-rose-950/30">
          <CardContent className="flex items-center gap-3 p-5 text-sm text-rose-200">
            <ShieldAlert className="h-5 w-5 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </CardContent>
        </Card>
      )}

      {result && (
        <div className="space-y-5">
          <Card
            className={
              result.isValid
                ? "border-emerald-500/50 bg-emerald-950/25"
                : result.isAuthentic && result.isExpired
                  ? "border-amber-500/50 bg-amber-950/25"
                  : "border-rose-500/50 bg-rose-950/30"
            }
          >
            <CardContent className="flex flex-col gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                {result.isValid ? (
                  <ShieldCheck className="h-8 w-8 shrink-0 text-emerald-400" />
                ) : result.isAuthentic && result.isExpired ? (
                  <AlertTriangle className="h-8 w-8 shrink-0 text-amber-400" />
                ) : (
                  <ShieldAlert className="h-8 w-8 shrink-0 text-rose-400" />
                )}
                <div className="space-y-1">
                  <h2 className="text-lg font-bold text-slate-50">
                    {result.isValid
                      ? "Báo giá HỢP LỆ & TOÀN VẸN (RSA-2048 Verified)"
                      : result.isAuthentic && result.isExpired
                        ? "Chữ ký hợp lệ nhưng báo giá đã HẾT HẠN hiệu lực"
                        : "CẢNH BÁO: Chữ ký số không khớp hoặc dữ liệu đã bị chỉnh sửa"}
                  </h2>
                  <p className="text-xs text-slate-300">
                    Mã báo giá: <strong className="font-mono">{result.quotation.verifyCode}</strong> •
                    Khách hàng: {result.quotation.customerName || "Khách hàng"} •
                    Tổng tiền: <strong className="font-mono text-emerald-300">{formatVnd(result.quotation.totalAmount)}</strong>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Badge
                  className={
                    result.signatureValid
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                      : "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                  }
                >
                  RSA Signature: {result.signatureValid ? "VALID" : "INVALID"}
                </Badge>
                <Badge
                  className={
                    result.hashMatches
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                      : "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                  }
                >
                  SHA-256: {result.hashMatches ? "MATCH" : "MISMATCH"}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-800 bg-slate-900/75">
            <CardContent className="space-y-2 p-5 font-mono text-xs">
              <p className="text-slate-400">
                Public Key ID: <span className="text-cyan-300">{result.quotation.publicKeyId}</span>
              </p>
              <p className="break-all text-slate-400">
                Stored SHA-256: <span className="text-slate-200">{result.quotation.docHashSha256}</span>
              </p>
              <p className="break-all text-slate-400">
                Recomputed SHA-256: <span className="text-slate-200">{result.quotation.recomputedHash}</span>
              </p>
              <p className="break-all text-slate-400">
                RSA Signature: <span className="text-slate-300">{result.quotation.digitalSignature.slice(0, 96)}...</span>
              </p>
            </CardContent>
          </Card>

          <Card className="border-slate-800 bg-slate-900/75">
            <CardContent className="p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-100">
                  Chi tiết cấu hình: {result.quotation.build.buildName}
                </h3>
                <Link
                  href={`/build-pc/${result.quotation.build.shareCode}`}
                  className="text-xs font-medium text-cyan-400 hover:underline"
                >
                  Xem / Clone cấu hình ({result.quotation.build.shareCode}) →
                </Link>
              </div>
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-800">
                    <TableHead className="text-slate-400">Slot</TableHead>
                    <TableHead className="text-slate-400">Linh kiện</TableHead>
                    <TableHead className="text-right text-slate-400">SL</TableHead>
                    <TableHead className="text-right text-slate-400">Đơn giá</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.items.map((item) => (
                    <TableRow key={`${item.slotRole}-${item.sku}`} className="border-slate-800">
                      <TableCell className="font-mono text-xs font-bold text-cyan-400">
                        {item.slotRole}
                      </TableCell>
                      <TableCell>
                        <Link
                          href={`/products/${item.slug}`}
                          className="text-slate-100 hover:text-cyan-300"
                        >
                          {item.name}
                        </Link>
                      </TableCell>
                      <TableCell className="text-right font-mono">{item.quantity}</TableCell>
                      <TableCell className="text-right font-mono text-emerald-400">
                        {formatVnd(item.unitPrice)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
