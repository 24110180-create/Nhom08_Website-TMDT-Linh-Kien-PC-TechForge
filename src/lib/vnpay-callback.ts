import type { Prisma } from "@/generated/prisma/client";
import prisma from "@/lib/prisma";
import { recordSecurityLog } from "@/lib/security-log";
import { verifyVnpaySignature } from "@/lib/vnpay";

export interface VnpayCallbackResult {
  ok: boolean;
  rspCode: string;
  message: string;
  orderCode?: string;
  reason?: string;
}

export async function processVnpayCallback(
  request: Request,
  queryParams: Record<string, string | undefined>,
  hashSecretOverride?: string,
): Promise<VnpayCallbackResult> {
  const txnRef = queryParams.vnp_TxnRef;
  if (!txnRef) {
    await recordSecurityLog({
      eventType: "INVALID_PAYMENT_CHECKSUM",
      severity: "CRITICAL",
      request,
      details: { reason: "MISSING_TXN_REF", rawPayload: queryParams },
    });
    return {
      ok: false,
      rspCode: "01",
      message: "Order not found",
      reason: "missing_txn_ref",
    };
  }

  const payment = await prisma.payment.findUnique({
    where: { txnRef },
    include: { order: true },
  });

  if (!payment) {
    await recordSecurityLog({
      eventType: "INVALID_PAYMENT_CHECKSUM",
      severity: "HIGH",
      request,
      details: { reason: "PAYMENT_NOT_FOUND", txnRef },
    });
    return {
      ok: false,
      rspCode: "01",
      message: "Order not found",
      reason: "not_found",
    };
  }

  const sigCheck = verifyVnpaySignature(queryParams, hashSecretOverride);
  const receivedAmountVnd = Number(queryParams.vnp_Amount || 0) / 100;
  const expectedAmountVnd = Number(payment.amount);
  const amountMatches =
    Number.isFinite(receivedAmountVnd) &&
    Math.abs(receivedAmountVnd - expectedAmountVnd) < 1;

  if (!sigCheck.isValid || !amountMatches) {
    await recordSecurityLog({
      userId: payment.order.userId,
      eventType: "INVALID_PAYMENT_CHECKSUM",
      severity: "CRITICAL",
      request,
      details: {
        orderCode: payment.order.orderCode,
        txnRef,
        signatureValid: sigCheck.isValid,
        amountMatches,
        receivedAmountVnd,
        expectedAmountVnd,
      },
    });
    return {
      ok: false,
      rspCode: "97",
      message: "Invalid Checksum or Amount",
      orderCode: payment.order.orderCode,
      reason: "checksum_error",
    };
  }

  const responseCode = queryParams.vnp_ResponseCode || "";
  if (responseCode === "00") {
    if (payment.status !== "SUCCESS") {
      await prisma.$transaction([
        prisma.payment.update({
          where: { id: payment.id },
          data: {
            status: "SUCCESS",
            checksumValid: true,
            responseCode,
            vnpTransactionNo: queryParams.vnp_TransactionNo || null,
            bankCode: queryParams.vnp_BankCode || null,
            rawPayload: queryParams as Prisma.InputJsonValue,
            paidAt: new Date(),
          },
        }),
        prisma.order.update({
          where: { id: payment.orderId },
          data: { status: "CONFIRMED" },
        }),
      ]);
    }

    return {
      ok: true,
      rspCode: "00",
      message: "Confirm Success",
      orderCode: payment.order.orderCode,
    };
  }

  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      status: "FAILED",
      checksumValid: true,
      responseCode,
      rawPayload: queryParams as Prisma.InputJsonValue,
    },
  });

  return {
    ok: false,
    rspCode: "00",
    message: "Payment Failed",
    orderCode: payment.order.orderCode,
    reason: "gateway_failed",
  };
}
