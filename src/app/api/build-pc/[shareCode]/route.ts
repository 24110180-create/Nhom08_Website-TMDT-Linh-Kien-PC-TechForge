import type { NextRequest } from "next/server";
import { apiNotFound, apiServerError, apiSuccess } from "@/lib/api-response";
import { checkPcCompatibility } from "@/lib/compatibility";
import {
  productIncludeWithSpec,
  serializeProduct,
  toCompatibilityInput,
} from "@/lib/product-serializer";
import prisma from "@/lib/prisma";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ shareCode: string }> },
) {
  try {
    const { shareCode } = await params;

    const build = await prisma.pcBuild.findUnique({
      where: { shareCode },
      include: {
        user: { select: { id: true, fullName: true } },
        items: {
          include: {
            product: { include: productIncludeWithSpec },
          },
        },
      },
    });

    if (!build) {
      return apiNotFound("Không tìm thấy cấu hình PC với mã chia sẻ này.");
    }

    const compatibility = checkPcCompatibility(
      build.items.map((bi) => toCompatibilityInput(bi.product, bi.slotRole, bi.quantity)),
    );

    return apiSuccess({
      build: {
        id: build.id,
        buildName: build.buildName,
        shareCode: build.shareCode,
        targetSegment: build.targetSegment,
        totalPrice: Number(build.totalPrice),
        totalWattage: build.totalWattage,
        isCompatible: build.isCompatible,
        authorName: build.user?.fullName ?? "Khách TechForge",
        createdAt: build.createdAt.toISOString(),
        items: build.items.map((bi) => ({
          id: bi.id,
          slotRole: bi.slotRole,
          quantity: bi.quantity,
          product: serializeProduct(bi.product, false),
        })),
      },
      compatibility,
    });
  } catch {
    return apiServerError("Không thể tải cấu hình chia sẻ.");
  }
}
