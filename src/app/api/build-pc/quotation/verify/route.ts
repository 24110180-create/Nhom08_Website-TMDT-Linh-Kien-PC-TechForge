import type { NextRequest } from "next/server";
import {
  apiNotFound,
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import {
  productIncludeWithSpec,
  serializeProduct,
} from "@/lib/product-serializer";
import prisma from "@/lib/prisma";
import {
  verifyQuotationSignature,
  type QuotationCanonicalPayload,
} from "@/lib/quotation-crypto";

export async function GET(request: NextRequest) {
  try {
    const code = new URL(request.url).searchParams.get("code")?.trim();
    if (!code) {
      return apiValidationError("Vui lòng cung cấp mã báo giá (?code=TFQ-...).");
    }

    const quotation = await prisma.quotation.findUnique({
      where: { verifyCode: code },
      include: {
        build: {
          include: {
            items: {
              include: { product: { include: productIncludeWithSpec } },
            },
          },
        },
      },
    });

    if (!quotation) {
      return apiNotFound("Không tìm thấy báo giá tương ứng với mã xác thực này.");
    }

    const payload: QuotationCanonicalPayload = {
      verifyCode: quotation.verifyCode,
      buildId: quotation.buildId,
      shareCode: quotation.build.shareCode,
      customerName: quotation.customerName || "Khách hàng TechForge",
      customerEmail: quotation.customerEmail || "customer@techforge.vn",
      totalAmount: Number(quotation.totalAmount),
      expiresAtIso: quotation.expiresAt.toISOString(),
      items: quotation.build.items.map((bi) => ({
        sku: bi.product.sku,
        name: bi.product.name,
        slotRole: bi.slotRole,
        quantity: bi.quantity,
        unitPrice: Number(bi.product.salePrice),
      })),
    };

    const verification = verifyQuotationSignature({
      payload,
      storedHashSha256: quotation.docHashSha256,
      digitalSignature: quotation.digitalSignature,
    });

    const isExpired = quotation.expiresAt.getTime() < Date.now();
    const status = quotation.isRevoked
      ? "REVOKED"
      : !verification.isAuthentic
        ? "TAMPERED"
        : isExpired
          ? "EXPIRED"
          : "VALID";

    return apiSuccess({
      status,
      isAuthentic: status === "VALID",
      verification: {
        hashMatches: verification.hashMatches,
        signatureValid: verification.signatureValid,
        storedHashSha256: quotation.docHashSha256,
        computedHashSha256: verification.computedHashSha256,
        publicKeyId: quotation.publicKeyId,
        isExpired,
        isRevoked: quotation.isRevoked,
      },
      quotation: {
        verifyCode: quotation.verifyCode,
        customerName: quotation.customerName,
        customerEmail: quotation.customerEmail,
        totalAmount: Number(quotation.totalAmount),
        createdAt: quotation.createdAt.toISOString(),
        expiresAt: quotation.expiresAt.toISOString(),
      },
      build: {
        id: quotation.build.id,
        buildName: quotation.build.buildName,
        shareCode: quotation.build.shareCode,
        targetSegment: quotation.build.targetSegment,
        totalWattage: quotation.build.totalWattage,
        isCompatible: quotation.build.isCompatible,
        items: quotation.build.items.map((bi) => ({
          slotRole: bi.slotRole,
          quantity: bi.quantity,
          product: serializeProduct(bi.product, false),
        })),
      },
    });
  } catch {
    return apiServerError("Không thể xác thực chữ ký số báo giá.");
  }
}
