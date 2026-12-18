import {
  apiNotFound,
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import prisma from "@/lib/prisma";
import {
  hashQuotationPayload,
  verifyQuotationSignature,
} from "@/lib/signature";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get("code")?.trim().toUpperCase();

    if (!code) {
      return apiValidationError("Vui lòng nhập mã xác thực báo giá (VD: TFQ-...).");
    }

    const quotation = await prisma.quotation.findUnique({
      where: { verifyCode: code },
      include: {
        build: {
          include: {
            items: {
              include: { product: true },
            },
          },
        },
      },
    });

    if (!quotation) {
      return apiNotFound(`Không tìm thấy báo giá với mã "${code}".`);
    }

    const canonicalPayload = {
      verifyCode: quotation.verifyCode,
      buildId: quotation.buildId,
      buildName: quotation.build.buildName,
      totalAmount: Number(quotation.totalAmount),
      items: quotation.build.items.map((item) => ({
        sku: item.product.sku,
        slotRole: item.slotRole,
        quantity: item.quantity,
        unitPrice: Number(item.product.salePrice),
      })),
    };

    const recomputedHash = hashQuotationPayload(canonicalPayload);
    const hashMatches = recomputedHash === quotation.docHashSha256;
    const signatureValid = verifyQuotationSignature(
      quotation.docHashSha256,
      quotation.digitalSignature,
    );
    const isExpired = quotation.expiresAt.getTime() < Date.now();
    const isRevoked = quotation.isRevoked;

    const isAuthentic = signatureValid && hashMatches && !isRevoked;

    return apiSuccess({
      isAuthentic,
      isValid: isAuthentic && !isExpired,
      signatureValid,
      hashMatches,
      isExpired,
      isRevoked,
      quotation: {
        verifyCode: quotation.verifyCode,
        customerName: quotation.customerName,
        customerEmail: quotation.customerEmail,
        totalAmount: Number(quotation.totalAmount),
        docHashSha256: quotation.docHashSha256,
        recomputedHash,
        digitalSignature: quotation.digitalSignature,
        publicKeyId: quotation.publicKeyId,
        createdAt: quotation.createdAt,
        expiresAt: quotation.expiresAt,
        build: {
          id: quotation.build.id,
          buildName: quotation.build.buildName,
          shareCode: quotation.build.shareCode,
          targetSegment: quotation.build.targetSegment,
          totalWattage: quotation.build.totalWattage,
          isCompatible: quotation.build.isCompatible,
        },
      },
      items: quotation.build.items.map((item) => ({
        slotRole: item.slotRole,
        quantity: item.quantity,
        sku: item.product.sku,
        name: item.product.name,
        slug: item.product.slug,
        imageUrl: item.product.imageUrl,
        unitPrice: Number(item.product.salePrice),
      })),
    });
  } catch (error) {
    console.error("[GET /api/build-pc/quotation/verify]", error);
    return apiServerError();
  }
}
