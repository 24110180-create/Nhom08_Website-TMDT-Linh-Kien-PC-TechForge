import type { NextRequest } from "next/server";
import { z } from "zod";
import {
  apiServerError,
  apiSuccess,
  apiUnauthorized,
  apiValidationError,
} from "@/lib/api-response";
import { getSessionUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { verifySameOrigin } from "@/lib/security";

const addCartSchema = z.object({
  productId: z.string().min(1).optional(),
  quantity: z.number().int().min(1).max(20).default(1),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(20).default(1),
      }),
    )
    .optional(),
});

const patchCartSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(0).max(20),
});

async function loadSerializedCart(userId: string) {
  const now = new Date();
  const cart = await prisma.cart.findUnique({
    where: { userId },
    include: {
      items: {
        include: {
          product: {
            include: {
              category: true,
              flashSaleItems: { include: { flashSale: true } },
            },
          },
        },
        orderBy: { id: "asc" },
      },
    },
  });

  if (!cart) {
    return { id: null, items: [], subtotal: 0, itemCount: 0 };
  }

  const items = cart.items.map((it) => {
    const activeFs = it.product.flashSaleItems.find(
      (f) =>
        f.flashSale.isActive &&
        f.flashSale.startAt <= now &&
        f.flashSale.endAt >= now &&
        f.soldCount < f.stockLimit,
    );
    const unitPrice = activeFs ? Number(activeFs.salePrice) : Number(it.product.price);
    return {
      id: it.id,
      productId: it.productId,
      quantity: it.quantity,
      unitPrice,
      lineTotal: unitPrice * it.quantity,
      product: {
        id: it.product.id,
        sku: it.product.sku,
        name: it.product.name,
        slug: it.product.slug,
        brand: it.product.brand,
        stock: it.product.stock,
        imageUrl: it.product.imageUrl,
        categoryId: it.product.categoryId,
        categoryCode: it.product.category.code,
        isFlashSale: Boolean(activeFs),
      },
    };
  });

  return {
    id: cart.id,
    items,
    subtotal: items.reduce((s, i) => s + i.lineTotal, 0),
    itemCount: items.reduce((s, i) => s + i.quantity, 0),
  };
}

export async function GET(request: NextRequest) {
  try {
    const user = await getSessionUser(request);
    if (!user) return apiUnauthorized("Vui lòng đăng nhập để xem giỏ hàng.");
    const cart = await loadSerializedCart(user.id);
    return apiSuccess({ cart });
  } catch {
    return apiServerError("Không thể tải giỏ hàng.");
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!verifySameOrigin(request)) {
      return apiValidationError("Origin không hợp lệ.", undefined, 403);
    }
    const user = await getSessionUser(request);
    if (!user) return apiUnauthorized("Vui lòng đăng nhập để thêm vào giỏ hàng.");

    const body = await request.json().catch(() => null);
    const parsed = addCartSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Dữ liệu giỏ hàng không hợp lệ.", parsed.error.issues, 400);
    }

    const toAdd =
      parsed.data.items ??
      (parsed.data.productId
        ? [{ productId: parsed.data.productId, quantity: parsed.data.quantity }]
        : []);

    if (toAdd.length === 0) {
      return apiValidationError("Thiếu sản phẩm cần thêm.", undefined, 400);
    }

    const cart = await prisma.cart.upsert({
      where: { userId: user.id },
      create: { userId: user.id },
      update: { abandonedEmailSentAt: null },
    });

    for (const entry of toAdd) {
      const product = await prisma.product.findUnique({
        where: { id: entry.productId },
        select: { id: true, stock: true, isActive: true },
      });
      if (!product || !product.isActive) continue;

      const existing = await prisma.cartItem.findUnique({
        where: { cartId_productId: { cartId: cart.id, productId: entry.productId } },
      });
      const nextQty = Math.min(Math.max(1, product.stock), (existing?.quantity ?? 0) + entry.quantity);

      await prisma.cartItem.upsert({
        where: { cartId_productId: { cartId: cart.id, productId: entry.productId } },
        create: { cartId: cart.id, productId: entry.productId, quantity: nextQty },
        update: { quantity: nextQty },
      });
    }

    // Touch updatedAt
    await prisma.cart.update({
      where: { id: cart.id },
      data: { abandonedEmailSentAt: null },
    });

    return apiSuccess({ cart: await loadSerializedCart(user.id) });
  } catch {
    return apiServerError("Không thể cập nhật giỏ hàng.");
  }
}

export async function PATCH(request: NextRequest) {
  try {
    if (!verifySameOrigin(request)) {
      return apiValidationError("Origin không hợp lệ.", undefined, 403);
    }
    const user = await getSessionUser(request);
    if (!user) return apiUnauthorized();

    const body = await request.json().catch(() => null);
    const parsed = patchCartSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Số lượng không hợp lệ.", parsed.error.issues, 400);
    }

    const cart = await prisma.cart.findUnique({ where: { userId: user.id } });
    if (!cart) return apiSuccess({ cart: await loadSerializedCart(user.id) });

    if (parsed.data.quantity <= 0) {
      await prisma.cartItem.deleteMany({
        where: { cartId: cart.id, productId: parsed.data.productId },
      });
    } else {
      await prisma.cartItem.updateMany({
        where: { cartId: cart.id, productId: parsed.data.productId },
        data: { quantity: parsed.data.quantity },
      });
    }

    return apiSuccess({ cart: await loadSerializedCart(user.id) });
  } catch {
    return apiServerError("Không thể cập nhật số lượng.");
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getSessionUser(request);
    if (!user) return apiUnauthorized();

    const productId = request.nextUrl.searchParams.get("productId");
    const cart = await prisma.cart.findUnique({ where: { userId: user.id } });
    if (cart) {
      if (productId) {
        await prisma.cartItem.deleteMany({ where: { cartId: cart.id, productId } });
      } else {
        await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
      }
    }
    return apiSuccess({ cart: await loadSerializedCart(user.id) });
  } catch {
    return apiServerError("Không thể xóa giỏ hàng.");
  }
}
