import type { NextRequest } from "next/server";
import { z } from "zod";
import { apiSuccess, apiValidationError } from "@/lib/api-response";
import {
  calculateHaversineKm,
  calculateInstallmentPlan,
  calculateShippingFee,
} from "@/lib/security";

const shippingQuoteSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  subtotalVnd: z.number().nonnegative().default(0),
});

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = shippingQuoteSchema.safeParse(body);
  if (!parsed.success) {
    return apiValidationError("Tọa độ bản đồ không hợp lệ.", parsed.error.issues, 400);
  }

  const distanceKm = calculateHaversineKm(parsed.data.lat, parsed.data.lng);
  const shippingFee = calculateShippingFee(distanceKm, parsed.data.subtotalVnd);
  const grandTotal = parsed.data.subtotalVnd + shippingFee;

  return apiSuccess({
    warehouse: {
      name: "Kho TechForge PC — TP. Thủ Đức, TP.HCM",
      lat: 10.8506,
      lng: 106.7719,
    },
    distanceKm,
    shippingFee,
    freeShippingApplied: shippingFee === 0,
    installmentPlans: ([3, 6, 9, 12] as const).map((m) =>
      calculateInstallmentPlan(grandTotal, m),
    ),
  });
}
