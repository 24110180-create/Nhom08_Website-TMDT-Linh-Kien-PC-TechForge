import { render } from "@react-email/components";
import { Resend } from "resend";
import { z } from "zod";
import { OrderConfirmEmail } from "@/components/emails/OrderConfirmEmail";
import { RemarketingEmail } from "@/components/emails/RemarketingEmail";
import { apiServerError, apiSuccess, apiValidationError } from "@/lib/api-response";
import { enforceCsrfOrigin, sanitizeText } from "@/lib/security";

const emailRequestSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("order_confirm"),
    to: z.string().email("Email người nhận không hợp lệ"),
    customerName: z.string().min(1).max(100),
    orderCode: z.string().min(2).max(60),
    totalAmount: z.number().min(0),
  }),
  z.object({
    type: z.literal("remarketing"),
    to: z.string().email("Email người nhận không hợp lệ"),
    customerName: z.string().min(1).max(100),
    targetSegment: z.enum(["GAMING", "WORKSTATION", "OFFICE"]),
    voucherCode: z.string().min(2).max(40),
  }),
]);

export async function POST(request: Request) {
  try {
    const csrfError = await enforceCsrfOrigin(request);
    if (csrfError) return csrfError;

    const body = await request.json().catch(() => null);
    const parsed = emailRequestSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(
        parsed.error.issues[0]?.message || "Dữ liệu gửi email không hợp lệ.",
      );
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const payload = parsed.data;
    const cleanName = sanitizeText(payload.customerName, 100);

    let subject = "";
    let htmlPreview = "";

    if (payload.type === "order_confirm") {
      subject = `[Nhóm08_Website-TMDT-Linh-Kien-PC-TechForge] Xác nhận đơn hàng ${payload.orderCode}`;
      htmlPreview = await render(
        OrderConfirmEmail({
          customerName: cleanName,
          orderCode: sanitizeText(payload.orderCode, 60),
          totalAmount: payload.totalAmount,
          appUrl,
        }),
      );
    } else {
      subject = `[Nhóm08_Website-TMDT-Linh-Kien-PC-TechForge] Ưu đãi dành riêng cho cấu hình ${payload.targetSegment}`;
      htmlPreview = await render(
        RemarketingEmail({
          customerName: cleanName,
          targetSegment: payload.targetSegment,
          voucherCode: sanitizeText(payload.voucherCode, 40),
          appUrl,
        }),
      );
    }

    const resendApiKey = process.env.RESEND_API_KEY?.trim();
    const fromEmail =
      process.env.RESEND_FROM_EMAIL?.trim() || "TechForge PC <onboarding@resend.dev>";

    if (resendApiKey) {
      const resend = new Resend(resendApiKey);
      const sendRes = await resend.emails.send({
        from: fromEmail,
        to: [payload.to],
        subject,
        html: htmlPreview,
      });

      if (sendRes.error) {
        console.warn("[Resend] API returned error, returning preview:", sendRes.error);
        return apiSuccess({
          sent: false,
          mode: "preview",
          subject,
          to: payload.to,
          htmlPreview,
          note: "Resend sandbox/key chưa xác thực domain — hiển thị Email Preview.",
        });
      }

      return apiSuccess({
        sent: true,
        mode: "resend",
        emailId: sendRes.data?.id ?? null,
        subject,
        to: payload.to,
        htmlPreview,
      });
    }

    console.info(`[Email Preview Mode] to=${payload.to} subject="${subject}"`);
    return apiSuccess({
      sent: false,
      mode: "preview",
      subject,
      to: payload.to,
      htmlPreview,
      note: "Chưa cấu hình RESEND_API_KEY — đã lưu log giả lập & trả về Email Preview.",
    });
  } catch (error) {
    console.error("[POST /api/email/send]", error);
    return apiServerError("Không thể xử lý gửi email.");
  }
}
