import type { NextRequest } from "next/server";
import { z } from "zod";
import {
  apiServerError,
  apiSuccess,
  apiUnauthorized,
  apiValidationError,
} from "@/lib/api-response";
import { getSessionUser } from "@/lib/auth";
import { evaluatePcBuild, type ProductSpecsJson } from "@/lib/compatibility";
import prisma from "@/lib/prisma";
import { generateShareCode, sanitizeText, verifySameOrigin } from "@/lib/security";

const saveBuildSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  saveToAccount: z.boolean().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(4).default(1),
      }),
    )
    .min(1, "Vui lòng chọn ít nhất 1 linh kiện."),
});

export async function GET(request: NextRequest) {
  try {
    const user = await getSessionUser(request);
    if (!user) {
      return apiUnauthorized("Bạn cần đăng nhập để xem các cấu hình đã lưu.");
    }

    const builds = await prisma.pcBuild.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        items: {
          include: {
            product: {
              include: { category: true },
            },
          },
        },
      },
    });

    return apiSuccess({
      builds: builds.map((b) => ({
        id: b.id,
        shareCode: b.shareCode,
        name: b.name,
        segment: b.segment,
        totalPrice: Number(b.totalPrice),
        totalTdp: b.totalTdp,
        isCompatible: b.isCompatible,
        createdAt: b.createdAt.toISOString(),
        items: b.items.map((it) => ({
          id: it.id,
          slotCode: it.slotCode,
          quantity: it.quantity,
          product: {
            id: it.product.id,
            sku: it.product.sku,
            name: it.product.name,
            slug: it.product.slug,
            brand: it.product.brand,
            price: Number(it.product.price),
            imageUrl: it.product.imageUrl,
            categoryCode: it.product.category.code,
          },
        })),
      })),
    });
  } catch {
    return apiServerError("Không thể tải danh sách cấu hình PC.");
  }
}

/**
 * Cho phép cả khách chưa đăng nhập tạo link chia sẻ (/build-pc?share=<code>).
 * Nếu saveToAccount = true thì yêu cầu đăng nhập (401) để gắn userId.
 */
export async function POST(request: NextRequest) {
  try {
    if (!verifySameOrigin(request)) {
      return apiValidationError("Origin không hợp lệ.", undefined, 403);
    }

    const body = await request.json().catch(() => null);
    const parsed = saveBuildSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Dữ liệu cấu hình không hợp lệ.", parsed.error.issues, 400);
    }

    const user = await getSessionUser(request);
    if (parsed.data.saveToAccount && !user) {
      return apiUnauthorized("Vui lòng đăng nhập để lưu cấu hình vào tài khoản.");
    }

    const productIds = Array.from(new Set(parsed.data.items.map((i) => i.productId)));
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true },
      include: { category: true },
    });
    const byId = new Map(products.map((p) => [p.id, p]));

    const resolvedItems = parsed.data.items
      .map((item) => {
        const p = byId.get(item.productId);
        if (!p) return null;
        return {
          product: p,
          quantity: item.quantity,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    if (resolvedItems.length === 0) {
      return apiValidationError("Không tìm thấy linh kiện hợp lệ trong hệ thống.", undefined, 400);
    }

    const evaluation = evaluatePcBuild(
      resolvedItems.map((r) => ({
        slotCode: r.product.category.code,
        name: r.product.name,
        price: Number(r.product.price),
        quantity: r.quantity,
        specs: (r.product.specs ?? {}) as ProductSpecsJson,
      })),
    );

    const shareCode = generateShareCode();
    const utmSource =
      request.cookies.get("tf_utm_source")?.value?.trim().toLowerCase() || null;
    const utmCampaign =
      request.cookies.get("tf_utm_campaign")?.value?.trim().toLowerCase() || null;

    const buildName = sanitizeText(
      parsed.data.name || `Cấu hình ${evaluation.segment} (${shareCode})`,
    );

    const created = await prisma.pcBuild.create({
      data: {
        userId: user?.id ?? null,
        shareCode,
        name: buildName,
        segment: evaluation.segment,
        totalPrice: evaluation.totalPrice,
        totalTdp: evaluation.estimatedTdp,
        isCompatible: evaluation.isCompatible,
        utmSource,
        utmCampaign,
        items: {
          create: resolvedItems.map((r) => ({
            productId: r.product.id,
            slotCode: r.product.category.code,
            quantity: r.quantity,
          })),
        },
      },
    });

    return apiSuccess(
      {
        id: created.id,
        shareCode: created.shareCode,
        name: created.name,
        segment: created.segment,
        totalPrice: Number(created.totalPrice),
        totalTdp: created.totalTdp,
        isCompatible: created.isCompatible,
        shareUrl: `/build-pc?share=${created.shareCode}`,
        evaluation,
      },
      201,
    );
  } catch {
    return apiServerError("Không thể lưu cấu hình PC lúc này.");
  }
}
