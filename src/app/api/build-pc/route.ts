import { z } from "zod";
import type { CategoryCode, TargetSegment } from "@/generated/prisma/enums";
import {
  apiNotFound,
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import { getAuthUser } from "@/lib/auth";
import {
  checkPcCompatibility,
  type PcBuildComponentInput,
} from "@/lib/compatibility";
import { generateShareCode } from "@/lib/format";
import prisma from "@/lib/prisma";

const VALID_SLOTS = [
  "CPU",
  "MAINBOARD",
  "RAM",
  "VGA",
  "SSD",
  "PSU",
  "CASE",
  "COOLER",
] as const;

const saveBuildSchema = z.object({
  buildName: z.string().min(2).max(100).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        slotRole: z.enum(VALID_SLOTS),
        quantity: z.number().int().min(1).max(8).default(1),
      }),
    )
    .min(1, "Vui lòng chọn ít nhất 1 linh kiện để lưu cấu hình."),
});

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const shareCode = searchParams.get("shareCode")?.trim();

    if (shareCode) {
      const build = await prisma.pcBuild.findUnique({
        where: { shareCode },
        include: {
          items: {
            include: {
              product: { include: { category: true, spec: true } },
            },
          },
        },
      });

      if (!build) {
        return apiNotFound("Không tìm thấy cấu hình PC với mã chia sẻ này.");
      }

      const compatInput: PcBuildComponentInput[] = build.items.map((item) => ({
        slotRole: item.slotRole,
        quantity: item.quantity,
        name: item.product.name,
        salePrice: Number(item.product.salePrice),
        spec: item.product.spec
          ? {
              socket: item.product.spec.socket,
              ramType: item.product.spec.ramType,
              ramSlots: item.product.spec.ramSlots,
              maxRamGb: item.product.spec.maxRamGb,
              ramCapacityGb: item.product.spec.ramCapacityGb,
              tdpWatt: item.product.spec.tdpWatt,
              psuWattage: item.product.spec.psuWattage,
              formFactor: item.product.spec.formFactor,
              vgaLengthMm: item.product.spec.vgaLengthMm,
              caseMaxVgaMm: item.product.spec.caseMaxVgaMm,
              specJson:
                (item.product.spec.specJson as Record<string, unknown> | null) ??
                null,
            }
          : null,
      }));

      const compatibility = checkPcCompatibility(compatInput);

      return apiSuccess({
        build: {
          id: build.id,
          buildName: build.buildName,
          shareCode: build.shareCode,
          targetSegment: build.targetSegment,
          totalPrice: Number(build.totalPrice),
          totalWattage: build.totalWattage,
          isCompatible: build.isCompatible,
          createdAt: build.createdAt,
          items: build.items.map((item) => ({
            slotRole: item.slotRole,
            quantity: item.quantity,
            product: {
              id: item.product.id,
              sku: item.product.sku,
              name: item.product.name,
              slug: item.product.slug,
              brand: item.product.brand,
              imageUrl: item.product.imageUrl,
              salePrice: Number(item.product.salePrice),
              stockQty: item.product.stockQty,
              ratingAvg: item.product.ratingAvg,
              categoryCode: item.product.category.code,
              spec: item.product.spec,
            },
          })),
        },
        compatibility,
      });
    }

    const products = await prisma.product.findMany({
      where: { isActive: true },
      include: { category: true, spec: true },
      orderBy: [{ category: { sortOrder: "asc" } }, { salePrice: "asc" }],
    });

    return apiSuccess({
      products: products.map((p) => ({
        id: p.id,
        sku: p.sku,
        name: p.name,
        slug: p.slug,
        brand: p.brand,
        imageUrl: p.imageUrl,
        salePrice: Number(p.salePrice),
        stockQty: p.stockQty,
        ratingAvg: p.ratingAvg,
        reviewCount: p.reviewCount,
        categoryCode: p.category.code,
        spec: p.spec,
      })),
    });
  } catch (error) {
    console.error("[GET /api/build-pc]", error);
    return apiServerError();
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = saveBuildSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(
        parsed.error.issues[0]?.message || "Cấu hình không hợp lệ.",
      );
    }

    const productIds = parsed.data.items.map((i) => i.productId);
    const dbProducts = await prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true },
      include: { spec: true },
    });

    const productMap = new Map(dbProducts.map((p) => [p.id, p]));
    if (productMap.size === 0) {
      return apiValidationError("Không tìm thấy linh kiện hợp lệ.");
    }

    const resolvedItems = parsed.data.items
      .map((item) => ({
        slotRole: item.slotRole as CategoryCode,
        quantity: item.quantity,
        product: productMap.get(item.productId),
      }))
      .filter((x): x is { slotRole: CategoryCode; quantity: number; product: NonNullable<typeof x.product> } =>
        Boolean(x.product),
      );

    const compatInput: PcBuildComponentInput[] = resolvedItems.map((item) => ({
      slotRole: item.slotRole,
      quantity: item.quantity,
      name: item.product.name,
      salePrice: Number(item.product.salePrice),
      spec: item.product.spec
        ? {
            socket: item.product.spec.socket,
            ramType: item.product.spec.ramType,
            ramSlots: item.product.spec.ramSlots,
            maxRamGb: item.product.spec.maxRamGb,
            ramCapacityGb: item.product.spec.ramCapacityGb,
            tdpWatt: item.product.spec.tdpWatt,
            psuWattage: item.product.spec.psuWattage,
            formFactor: item.product.spec.formFactor,
            vgaLengthMm: item.product.spec.vgaLengthMm,
            caseMaxVgaMm: item.product.spec.caseMaxVgaMm,
            specJson:
              (item.product.spec.specJson as Record<string, unknown> | null) ??
              null,
          }
        : null,
    }));

    const compatibility = checkPcCompatibility(compatInput);
    const totalPrice = resolvedItems.reduce(
      (sum, item) => sum + Number(item.product.salePrice) * item.quantity,
      0,
    );

    const user = getAuthUser(request);
    const shareCode = generateShareCode();
    const buildName =
      parsed.data.buildName?.trim() ||
      `TechForge ${compatibility.targetSegment} Build`;

    const build = await prisma.pcBuild.create({
      data: {
        buildName,
        shareCode,
        targetSegment: compatibility.targetSegment as TargetSegment,
        totalPrice,
        totalWattage: compatibility.estimatedSystemWatt,
        isCompatible: compatibility.isCompatible,
        userId: user?.sub ?? null,
        items: {
          create: resolvedItems.map((item) => ({
            productId: item.product.id,
            slotRole: item.slotRole,
            quantity: item.quantity,
          })),
        },
      },
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const sharePath = `/build-pc/${build.shareCode}?utm_source=user_share&utm_medium=social&utm_campaign=build_share`;

    return apiSuccess(
      {
        build: {
          id: build.id,
          buildName: build.buildName,
          shareCode: build.shareCode,
          targetSegment: build.targetSegment,
          totalPrice: Number(build.totalPrice),
          totalWattage: build.totalWattage,
          isCompatible: build.isCompatible,
        },
        compatibility,
        sharePath,
        shareUrl: `${appUrl}${sharePath}`,
      },
      201,
    );
  } catch (error) {
    console.error("[POST /api/build-pc]", error);
    return apiServerError();
  }
}
