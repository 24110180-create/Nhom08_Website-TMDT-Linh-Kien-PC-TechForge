import { NextResponse, type NextRequest } from "next/server";
import { recordAuditLog } from "@/lib/audit";
import prisma from "@/lib/prisma";
import { verifyVnpaySignature } from "@/lib/vnpay";

export async function GET(request: NextRequest) {
  const params: Record<string, string> = {};
  request.nextUrl.searchParams.forEach((v, k) => {
    params[k] = v;
  });

  const check = verifyVnpaySignature(params);
  if (!check.isValid) {
    await recordAuditLog({
      action: "VNPAY_INVALID_CHECKSUM",
      targetResource: "/api/payments/vnpay/ipn",
      request,
      status: "FAILURE",
      details: `IPN chữ ký HMAC-SHA512 không hợp lệ cho vnp_TxnRef=${params.vnp_TxnRef ?? "N/A"}`,
    });
    return NextResponse.json({ RspCode: "97", Message: "Invalid Checksum" });
  }

  const txnRef = params.vnp_TxnRef ?? "";
  const payment = await prisma.payment.findUnique({
    where: { transactionRef: txnRef },
    include: { order: true },
  });

  if (!payment) {
    return NextResponse.json({ RspCode: "01", Message: "Order not found" });
  }

  if (payment.paymentStatus === "PAID") {
    return NextResponse.json({ RspCode: "02", Message: "Order already confirmed" });
  }

  const paid = params.vnp_ResponseCode === "00";
  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        paymentStatus: paid ? "PAID" : "FAILED",
        paidAt: paid ? new Date() : null,
      },
    });
    if (paid) {
      await tx.order.update({
        where: { id: payment.orderId },
        data: { status: "CONFIRMED" },
      });
    }
  });

  return NextResponse.json({ RspCode: "00", Message: "Success" });
}
