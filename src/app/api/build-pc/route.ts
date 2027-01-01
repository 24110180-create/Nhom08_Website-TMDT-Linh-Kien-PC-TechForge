import type { NextRequest } from "next/server";
import { z } from "zod";
import { CategoryCode } from "@/generated/prisma/client";
import {
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import { getCurrentUser } from "@/lib/auth";
import { checkPcCompatibility } from "@/lib/compatibility";
import {
  productIncludeWithSpec,
  serializeProduct,
  toCompatibilityInput,
} from "@/lib/product-serializer";
import prisma from "@/lib/prisma";
import { generateShareCode, sanitizeText } from "@/lib/security";

const saveBuildSchema = z.object({
  buildName: z.string().trim().min(2).max(120).default("Cấu hình TechForge PC"),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        slotRole: z.nativeEnum(CategoryCode),
        quantity: z.number().int().min(1).max(8).default(1),
      }),
    )
    .min(1, "Vui lòng chọn ít nhất 1 linh kiện."),
});

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      where: { isActive: true },
      include: productIncludeWithSpec,
      orderBy: [{ category: { sortOrder: "asc" } }, { salePrice: "asc" }],
    });

    const slots: Record<CategoryCode, ReturnType<typeof serializeProduct>[]> = {
      CPU: [],
      MAINBOARD: [],
      RAM: [],
      VGA: [],
      SSD: [],
      PSU: [],
      CASE: [],
      COOLER: [],
    };

    for (const p of products) {
      slots[p.category.code].push(serializeProduct(p, false));
    }

    return apiSuccess({ slots });
  } catch {
    return apiServerError("Không thể tải danh sách linh kiện Build PC.");
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = saveBuildSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Dữ liệu cấu hình không hợp lệ.", parsed.error.issues, 400);
    }

    // Gộp nếu trùng productId trong danh sách gửi lên để khớp @@unique([buildId, productId])
    const mergedMap = new Map<
      string,
      { productId: string; slotRole: CategoryCode; quantity: number }
    >();
    for (const item of parsed.data.items) {
      const existing = mergedMap.get(item.productId);
      if (existing) {
        existing.quantity += item.quantity;
      } else {
        mergedMap.set(item.productId, { ...item });
      }
    }
    const mergedItems = Array.from(mergedMap.values());

    const productIds = mergedItems.map((i) => i.productId);
    const dbProducts = await prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true },
      include: productIncludeWithSpec,
    });

    if (dbProducts.length !== productIds.length) {
      return apiValidationError("Một hoặc nhiều linh kiện không tồn tại hoặc đã ngừng kinh doanh.");
    }

    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    const compatibility = checkPcCompatibility(
      mergedItems.map((item) => {
        const p = productMap.get(item.productId)!;
        return toCompatibilityInput(p, item.slotRole, item.quantity);
      }),
    );

    const totalPrice = mergedItems.reduce((sum, item) => {
      const p = productMap.get(item.productId)!;
      return sum + Number(p.salePrice) * item.quantity;
    }, 0);

    const user = await getCurrentUser(request);
    const shareCode = generateShareCode();

    const saved = await prisma.pcBuild.create({
      data: {
        buildName: sanitizeText(parsed.data.buildName),
        shareCode,
        targetSegment: compatibility.targetSegment,
        totalPrice,
        totalWattage: compatibility.estimatedSystemWatt,
        isCompatible: compatibility.isCompatible,
        userId: user?.id ?? null,
        items: {
          create: mergedItems.map((item) => ({
            productId: item.productId,
            slotRole: item.slotRole,
            quantity: item.quantity,
          })),
        },
      },
      include: {
        items: {
          include: {
            product: { include: productIncludeWithSpec },
          },
        },
      },
    });

    return apiSuccess(
      {
        build: {
          id: saved.id,
          buildName: saved.buildName,
          shareCode: saved.shareCode,
          targetSegment: saved.targetSegment,
          totalPrice: Number(saved.totalPrice),
          totalWattage: saved.totalWattage,
          isCompatible: saved.isCompatible,
          createdAt: saved.createdAt.toISOString(),
          items: saved.items.map((bi) => ({
            id: bi.id,
            slotRole: bi.slotRole,
            quantity: bi.quantity,
            product: serializeProduct(bi.product, false),
          })),
        },
        compatibility,
        shareUrl: `/build-pc/${saved.shareCode}?utm_source=user_share`,
      },
      201,
    );
  } catch {
    return apiServerError("Không thể lưu cấu hình PC.");
  }
}
