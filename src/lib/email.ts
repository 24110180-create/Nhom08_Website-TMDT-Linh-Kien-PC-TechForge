import { Resend } from "resend";
import type { EmailStatus, EmailType } from "@/generated/prisma/client";
import prisma from "@/lib/prisma";

interface SendEmailInput {
  userId?: string | null;
  toEmail: string;
  emailType: EmailType;
  subject: string;
  html: string;
}

/**
 * Gửi email thật qua Resend nếu có RESEND_API_KEY, ngược lại ghi log MOCKED vào email_logs
 * để demo tức thì trên môi trường local học phần mà không lỗi.
 */
export async function sendAndLogEmail(input: SendEmailInput): Promise<{ status: EmailStatus; id: string }> {
  let status: EmailStatus = "MOCKED";

  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.EMAIL_FROM?.trim() || "TechForge PC <onboarding@resend.dev>";

  if (apiKey && !apiKey.includes("replace-with")) {
    try {
      const resend = new Resend(apiKey);
      const { error } = await resend.emails.send({
        from: fromEmail,
        to: input.toEmail,
        subject: input.subject,
        html: input.html,
      });
      status = error ? "FAILED" : "SENT";
    } catch {
      status = "FAILED";
    }
  }

  const log = await prisma.emailLog.create({
    data: {
      userId: input.userId ?? null,
      toEmail: input.toEmail,
      emailType: input.emailType,
      subject: input.subject,
      status,
    },
  });

  return { status, id: log.id };
}

export function buildOrderConfirmHtml(params: {
  fullName: string;
  orderCode: string;
  totalFormatted: string;
  paymentMethod: string;
  shippingAddress: string;
}) {
  return `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden">
    <div style="background:#0f172a;padding:20px 24px;color:#fff;border-bottom:4px solid #e11d48">
      <h2 style="margin:0">TECHFORGE PC — Xác nhận đơn hàng</h2>
      <p style="margin:4px 0 0;color:#cbd5e1;font-size:13px">Mã đơn: <strong>${params.orderCode}</strong></p>
    </div>
    <div style="padding:24px;color:#0f172a;font-size:14px;line-height:1.6">
      <p>Xin chào <strong>${params.fullName}</strong>,</p>
      <p>Đơn hàng của bạn đã được hệ thống tiếp nhận thành công:</p>
      <ul style="background:#f8fafc;padding:16px 28px;border-radius:8px;border:1px solid #e2e8f0">
        <li><strong>Mã đơn hàng:</strong> ${params.orderCode}</li>
        <li><strong>Tổng thanh toán:</strong> ${params.totalFormatted}</li>
        <li><strong>Phương thức:</strong> ${params.paymentMethod}</li>
        <li><strong>Giao tới:</strong> ${params.shippingAddress}</li>
      </ul>
      <p style="color:#475569;font-size:12px">Bạn có thể tải hóa đơn điện tử PDF kèm mã QR chữ ký số tại trang Tài khoản &rarr; Đơn hàng của tôi.</p>
    </div>
  </div>`;
}

export function buildAbandonedCartHtml(params: {
  fullName: string;
  itemCount: number;
  voucherCode: string;
  appUrl: string;
}) {
  return `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden">
    <div style="background:#0f172a;padding:20px 24px;color:#fff;border-bottom:4px solid #e11d48">
      <h2 style="margin:0">Bạn quên hoàn tất cấu hình tại TechForge PC?</h2>
    </div>
    <div style="padding:24px;color:#0f172a;font-size:14px;line-height:1.6">
      <p>Xin chào <strong>${params.fullName}</strong>,</p>
      <p>Giỏ hàng của bạn đang có <strong>${params.itemCount} linh kiện PC</strong> chờ chốt đơn.</p>
      <p>Tặng bạn mã giảm giá đặc biệt khi quay lại thanh toán hôm nay:</p>
      <div style="background:#fff1f2;border:1px dashed #e11d48;padding:12px;text-align:center;border-radius:8px;margin:16px 0">
        <span style="font-family:monospace;font-size:18px;font-weight:bold;color:#e11d48">${params.voucherCode}</span>
      </div>
      <a href="${params.appUrl}/cart" style="display:inline-block;background:#e11d48;color:#fff;text-decoration:none;padding:10px 20px;border-radius:8px;font-weight:bold">Hoàn tất đơn hàng ngay</a>
    </div>
  </div>`;
}
