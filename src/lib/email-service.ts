import { Resend } from "resend";

export interface EmailOrderItem {
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface OrderConfirmationEmailInput {
  to: string;
  orderCode: string;
  customerName: string;
  totalAmount: number;
  paymentMethod: string;
  shippingAddress: string;
  items: EmailOrderItem[];
}

export interface RemarketingEmailInput {
  to: string;
  customerName: string;
  segment: string;
  shareCode?: string;
  voucherCode: string;
  discountText: string;
}

function formatVnd(amount: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(Math.round(amount))} ₫`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildOrderConfirmHtml(input: OrderConfirmationEmailInput): string {
  const rowsHtml = input.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:13px;">
          ${escapeHtml(item.name)}
        </td>
        <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;color:#475569;font-size:13px;text-align:center;">
          x${item.quantity}
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:13px;font-weight:600;text-align:right;">
          ${formatVnd(item.unitPrice * item.quantity)}
        </td>
      </tr>`,
    )
    .join("");

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");

  return `<!DOCTYPE html>
<html lang="vi">
<body style="margin:0;padding:24px;background:#f6f7fb;font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:28px;">
    <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.12em;color:#2563eb;text-transform:uppercase;">TechForge PC · Xác nhận đơn hàng</p>
    <h1 style="margin:8px 0 4px;font-size:22px;color:#0f172a;">Cảm ơn ${escapeHtml(input.customerName)}!</h1>
    <p style="margin:0 0 20px;font-size:14px;color:#475569;">Đơn hàng <strong>${escapeHtml(input.orderCode)}</strong> của bạn đã được tiếp nhận (${escapeHtml(input.paymentMethod)}).</p>
    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px 16px;margin-bottom:20px;font-size:13px;color:#334155;">
      <strong>Địa chỉ giao hàng:</strong> ${escapeHtml(input.shippingAddress)}
    </div>
    <table style="width:100%;border-collapse:collapse;">
      <thead>
        <tr>
          <th style="text-align:left;padding-bottom:8px;border-bottom:1px solid #cbd5e1;font-size:12px;color:#64748b;">Linh kiện</th>
          <th style="text-align:center;padding-bottom:8px;border-bottom:1px solid #cbd5e1;font-size:12px;color:#64748b;">SL</th>
          <th style="text-align:right;padding-bottom:8px;border-bottom:1px solid #cbd5e1;font-size:12px;color:#64748b;">Thành tiền</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div style="margin-top:18px;text-align:right;font-size:16px;">
      <span style="color:#64748b;">Tổng thanh toán: </span>
      <strong style="color:#2563eb;">${formatVnd(input.totalAmount)}</strong>
    </div>
    <div style="margin-top:24px;">
      <a href="${appUrl}/orders?utm_source=email_remarketing" style="display:inline-block;background:#0f172a;color:#ffffff;text-decoration:none;padding:10px 20px;border-radius:999px;font-size:13px;font-weight:600;">Theo dõi đơn hàng</a>
    </div>
  </div>
</body>
</html>`;
}

export function buildRemarketingHtml(input: RemarketingEmailInput): string {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");
  const targetUrl = input.shareCode
    ? `${appUrl}/build-pc/${encodeURIComponent(input.shareCode)}?utm_source=email_remarketing&utm_campaign=build_recovery`
    : `${appUrl}/cart?utm_source=email_remarketing&utm_campaign=cart_recovery`;

  return `<!DOCTYPE html>
<html lang="vi">
<body style="margin:0;padding:24px;background:#f6f7fb;font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:28px;">
    <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.12em;color:#ea580c;text-transform:uppercase;">Ưu đãi cấu hình ${escapeHtml(input.segment)}</p>
    <h1 style="margin:8px 0 8px;font-size:22px;color:#0f172a;">Cấu hình PC của ${escapeHtml(input.customerName)} đang chờ hoàn tất</h1>
    <p style="margin:0 0 18px;font-size:14px;color:#475569;line-height:1.6;">Sử dụng mã ưu đãi dành riêng cho phân khúc <strong>${escapeHtml(input.segment)}</strong> khi đặt mua trọn bộ trong 48 giờ tới:</p>
    <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;padding:16px;text-align:center;margin-bottom:22px;">
      <div style="font-family:monospace;font-size:20px;font-weight:800;color:#2563eb;letter-spacing:0.08em;">${escapeHtml(input.voucherCode)}</div>
      <div style="margin-top:4px;font-size:13px;color:#334155;">${escapeHtml(input.discountText)}</div>
    </div>
    <a href="${targetUrl}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;padding:11px 22px;border-radius:999px;font-size:13px;font-weight:600;">Quay lại cấu hình &amp; Áp dụng mã</a>
  </div>
</body>
</html>`;
}

export async function sendEmailWithFallback(params: {
  to: string;
  subject: string;
  html: string;
}) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim() || "TechForge PC <noreply@techforge.vn>";

  if (!apiKey) {
    return {
      sent: false,
      mode: "preview" as const,
      providerId: null,
      to: params.to,
      subject: params.subject,
      html: params.html,
    };
  }

  const resend = new Resend(apiKey);
  const { data, error } = await resend.emails.send({
    from,
    to: params.to,
    subject: params.subject,
    html: params.html,
  });

  if (error) {
    throw new Error(error.message || "Gửi email qua Resend thất bại.");
  }

  return {
    sent: true,
    mode: "resend" as const,
    providerId: data?.id ?? null,
    to: params.to,
    subject: params.subject,
    html: params.html,
  };
}
