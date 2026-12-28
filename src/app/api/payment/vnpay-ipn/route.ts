import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { OrderStatus, PaymentStatus, Prisma } from "@/generated/prisma/client";
import prisma from "@/lib/prisma";
import { recordSecurityEvent } from "@/lib/security-log";
import { verifyVnpayCallback } from "@/lib/vnpay";

async function handleVnpayIpn(request: NextRequest, searchParams: URLSearchParams) {
  const verified = verifyVnpayCallback(searchParams);

  if (!verified.isValid) {
    await recordSecurityEvent({
      eventType: "INVALID_PAYMENT_CHECKSUM",
      severity: "CRITICAL",
      request,
      details: {
        source: "vnpay-ipn",
        txnRef: verified.txnRef,
        responseCode: verified.responseCode,
      },
    });
    return NextResponse.json({ RspCode: "97", Message: "Invalid Checksum" });
  }

  const payment = await prisma.payment.findUnique({
    where: { txnRef: verified.txnRef },
    include: { order: true },
  });

  if (!payment) {
    return NextResponse.json({ RspCode: "01", Message: "Order not Found" });
  }

  if (Math.round(Number(payment.amount)) !== verified.amountVnd) {
    await recordSecurityEvent({
      userId: payment.order.userId,
      eventType: "INVALID_PAYMENT_CHECKSUM",
      severity: "CRITICAL",
      request,
      details: {
        source: "vnpay-ipn",
        reason: "AMOUNT_MISMATCH",
        expectedAmount: Number(payment.amount),
        receivedAmount: verified.amountVnd,
      },
    });
    return NextResponse.json({ RspCode: "04", Message: "Invalid Amount" });
  }

  if (payment.status !== PaymentStatus.PENDING) {
    return NextResponse.json({
      RspCode: "02",
      Message: "This order has been updated to the payment status",
    });
  }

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

  return NextResponse.json({ RspCode: "00", Message: "Confirm Success" });
}

export async function GET(request: NextRequest) {
  return handleVnpayIpn(request, new URL(request.url).searchParams);
}

export async function POST(request: NextRequest) {
  const urlParams = new URL(request.url).searchParams;
  if (urlParams.has("vnp_TxnRef")) {
    return handleVnpayIpn(request, urlParams);
  }
  const body = (await request.json().catch(() => ({}))) as Record<string, string>;
  const params = new URLSearchParams(body);
  return handleVnpayIpn(request, params);
}
