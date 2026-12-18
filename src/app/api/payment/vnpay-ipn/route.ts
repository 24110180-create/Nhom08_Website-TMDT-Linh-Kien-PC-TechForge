import { NextResponse } from "next/server";
import { processVnpayCallback } from "@/lib/vnpay-callback";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const queryParams: Record<string, string | undefined> = {};
  url.searchParams.forEach((value, key) => {
    queryParams[key] = value;
  });

  const result = await processVnpayCallback(request, queryParams);
  return NextResponse.json({
    RspCode: result.rspCode,
    Message: result.message,
  });
}
