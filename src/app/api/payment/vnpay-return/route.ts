import { NextResponse } from "next/server";
import { processVnpayCallback } from "@/lib/vnpay-callback";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const queryParams: Record<string, string | undefined> = {};
  url.searchParams.forEach((value, key) => {
    queryParams[key] = value;
  });

  const result = await processVnpayCallback(request, queryParams);
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || url.origin;
  const redirectUrl = new URL("/checkout", baseUrl);

  redirectUrl.searchParams.set(
    "paymentStatus",
    result.ok ? "success" : result.reason || "failed",
  );
  if (result.orderCode) {
    redirectUrl.searchParams.set("orderCode", result.orderCode);
  }

  return NextResponse.redirect(redirectUrl);
}
