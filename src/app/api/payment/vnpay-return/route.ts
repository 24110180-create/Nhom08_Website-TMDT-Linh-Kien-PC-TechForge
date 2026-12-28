import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { OrderStatus, PaymentStatus, Prisma } from "@/generated/prisma/client";
import { apiError, apiNotFound, apiSuccess } from "@/lib/api-response";
import prisma from "@/lib/prisma";
import { recordSecurityEvent } from "@/lib/security-log";
import { verifyVnpayCallback } from "@/lib/vnpay";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const searchParams = url.searchParams;
  const wantsJson =
    searchParams.get("format") === "json" ||
    request.headers.get("accept")?.includes("application/json");

  const verified = verifyVnpayCallback(searchParams);

  if (!verified.isValid) {
    await recordSecurityEvent({
      eventType: "INVALID_PAYMENT_CHECKSUM",
      severity: "CRITICAL",
      request,
      details: {
        source: "vnpay-return",
        txnRef: verified.txnRef,
        responseCode: verified.responseCode,
        amountVnd: verified.amountVnd,
      },
    });

    if (wantsJson) {
      return apiError(
        "INVALID_PAYMENT_CHECKSUM",
        "Chữ ký vnp_SecureHash không hợp lệ. Giao dịch bị từ chối và đã ghi nhận SecurityLog.",
        400,
      );
    }

    const redirectUrl = new URL("/checkout", request.url);
    redirectUrl.searchParams.set("paymentStatus", "invalid_checksum");
    if (verified.txnRef) redirectUrl.searchParams.set("txnRef", verified.txnRef);
    return NextResponse.redirect(redirectUrl);
  }

  const payment = await prisma.payment.findUnique({
    where: { txnRef: verified.txnRef },
    include: { order: true },
  });

  if (!payment) {
    if (wantsJson) {
      return apiNotFound("Không tìm thấy giao dịch thanh toán.");
    }
    const redirectUrl = new URL("/checkout", request.url);
    redirectUrl.searchParams.set("paymentStatus", "not_found");
    return NextResponse.redirect(redirectUrl);
  }

  if (Math.round(Number(payment.amount)) !== verified.amountVnd) {
    await recordSecurityEvent({
      userId: payment.order.userId,
      eventType: "INVALID_PAYMENT_CHECKSUM",
      severity: "CRITICAL",
      request,
      details: {
        source: "vnpay-return",
        reason: "AMOUNT_MISMATCH",
        expectedAmount: Number(payment.amount),
        receivedAmount: verified.amountVnd,
        txnRef: verified.txnRef,
      },
    });

    if (wantsJson) {
      return apiError("INVALID_PAYMENT_CHECKSUM", "Số tiền thanh toán không khớp.", 400);
    }
    const redirectUrl = new URL("/checkout", request.url);
    redirectUrl.searchParams.set("paymentStatus", "amount_mismatch");
    return NextResponse.redirect(redirectUrl);
  }

  if (payment.status === PaymentStatus.PENDING) {
    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: verified.isSuccess ? PaymentStatus.SUCCESS : PaymentStatus.FAILED,
          checksumValid: true,
          vnpTransactionNo: verified.transactionNo,
          bankCode: verified.bankCode,
          responseCode: verified.responseCode,
          rawPayload: verified.rawParams as Prisma.InputJsonValue,
          paidAt: verified.isSuccess ? new Date() : null,
        },
      });

      if (verified.isSuccess && payment.order.status === OrderStatus.PENDING) {
        await tx.order.update({
          where: { id: payment.orderId },
          data: { status: OrderStatus.CONFIRMED },
        });
      }
    });
  }

  if (wantsJson) {
    return apiSuccess({
      paymentStatus: verified.isSuccess ? "SUCCESS" : "FAILED",
      orderCode: payment.order.orderCode,
      txnRef: verified.txnRef,
      amountVnd: verified.amountVnd,
      checksumValid: true,
    });
  }

  const redirectUrl = new URL("/checkout", request.url);
  redirectUrl.searchParams.set("paymentStatus", verified.isSuccess ? "success" : "failed");
  redirectUrl.searchParams.set("orderCode", payment.order.orderCode);
  redirectUrl.searchParams.set("txnRef", verified.txnRef);
  return NextResponse.redirect(redirectUrl);
}
