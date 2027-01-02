import { NextResponse, type NextRequest } from "next/server";
import { recordAuditLog } from "@/lib/audit";
import prisma from "@/lib/prisma";
import { verifyVnpaySignature } from "@/lib/vnpay";

export async function GET(request: NextRequest) {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin).replace(/\/+$/, "");
  const params: Record<string, string> = {};
  request.nextUrl.searchParams.forEach((v, k) => {
    params[k] = v;
  });

  const txnRef = params.vnp_TxnRef ?? "";
  const responseCode = params.vnp_ResponseCode ?? "99";
  const allowSimulator = process.env.ALLOW_PAYMENT_SIMULATOR === "true";
  const isSim = allowSimulator && (params.sim === "success" || params.sim === "fail");

  const payment = txnRef
    ? await prisma.payment.findUnique({
        where: { transactionRef: txnRef },
        include: { order: true },
      })
    : null;

  if (!payment) {
    return NextResponse.redirect(`${baseUrl}/checkout?paymentStatus=not_found`);
  }

  // Chặn ghi đè đơn đã thanh toán thành công (idempotency)
  if (payment.paymentStatus === "PAID") {
    return NextResponse.redirect(
      `${baseUrl}/checkout?order=${encodeURIComponent(payment.order.orderCode)}&paymentStatus=success`,
    );
  }

  // Bắt buộc xác minh HMAC-SHA512 và đối chiếu số tiền (chỉ bỏ qua khi ALLOW_PAYMENT_SIMULATOR=true)
  if (!isSim) {
    const check = verifyVnpaySignature(params);
    if (!check.isValid) {
      await recordAuditLog({
        userId: payment.order.userId,
        action: "VNPAY_INVALID_CHECKSUM",
        targetResource: "/api/payments/vnpay/return",
        request,
        status: "FAILURE",
        details: `Sai chữ ký HMAC-SHA512 cho giao dịch ${txnRef} (đơn ${payment.order.orderCode}).`,
      });
      return NextResponse.redirect(
        `${baseUrl}/checkout?order=${encodeURIComponent(payment.order.orderCode)}&paymentStatus=invalid_signature`,
      );
    }

    const expectedAmount = Math.round(Number(payment.order.totalAmount) * 100);
    const receivedAmount = Number(params.vnp_Amount);
    if (!Number.isFinite(receivedAmount) || receivedAmount !== expectedAmount) {
      await recordAuditLog({
        userId: payment.order.userId,
        action: "VNPAY_AMOUNT_MISMATCH",
        targetResource: "/api/payments/vnpay/return",
        request,
        status: "FAILURE",
        details: `Lệch số tiền đơn ${payment.order.orderCode}: nhận ${params.vnp_Amount}, thực tế ${expectedAmount}.`,
      });
      return NextResponse.redirect(
        `${baseUrl}/checkout?order=${encodeURIComponent(payment.order.orderCode)}&paymentStatus=invalid_signature`,
      );
    }
  }

  const paid = responseCode === "00";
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

  await recordAuditLog({
    userId: payment.order.userId,
    action: paid ? "VNPAY_PAID" : "VNPAY_FAILED",
    targetResource: "/api/payments/vnpay/return",
    request,
    status: paid ? "SUCCESS" : "WARNING",
    details: `${isSim ? "[Sandbox Simulator] " : ""}Đơn ${payment.order.orderCode} trả mã ${responseCode}`,
  });

  return NextResponse.redirect(
    `${baseUrl}/checkout?order=${encodeURIComponent(payment.order.orderCode)}&paymentStatus=${paid ? "success" : "failed"}`,
  );
}
