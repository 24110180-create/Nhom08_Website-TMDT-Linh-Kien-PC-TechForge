import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      success: false,
      error: "Phương thức VietQR mô phỏng đã ngừng hỗ trợ. Vui lòng thanh toán qua VNPay Sandbox.",
      code: "GONE",
    },
    { status: 410 },
  );
}
