import fs from "node:fs";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb } from "pdf-lib";
import QRCode from "qrcode";

export interface QuotationPdfItem {
  slotRole: string;
  sku: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface GenerateQuotationPdfInput {
  verifyCode: string;
  shareCode: string;
  buildName: string;
  targetSegment: string;
  customerName: string;
  customerEmail: string;
  createdAt: Date;
  expiresAt: Date;
  totalAmount: number;
  totalWattage: number;
  isCompatible: boolean;
  docHashSha256: string;
  publicKeyId: string;
  items: QuotationPdfItem[];
}

function formatVnd(amount: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(Math.round(amount))} VND`;
}

function formatDateVi(date: Date): string {
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

function truncateLine(text: string, maxLen: number): string {
  return text.length > maxLen ? `${text.slice(0, maxLen - 1)}…` : text;
}

export async function generateQuotationPdfBytes(
  input: GenerateQuotationPdfInput,
): Promise<Uint8Array> {
  const regularFontPath = path.join(process.cwd(), "public", "fonts", "Roboto-Regular.ttf");
  const boldFontPath = path.join(process.cwd(), "public", "fonts", "Roboto-Bold.ttf");

  const regularFontBytes = fs.readFileSync(regularFontPath);
  const boldFontBytes = fs.readFileSync(boldFontPath);

  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);

  const fontRegular = await pdfDoc.embedFont(regularFontBytes);
  const fontBold = await pdfDoc.embedFont(boldFontBytes);

  const page = pdfDoc.addPage([595.28, 841.89]); // A4
  const { width, height } = page.getSize();

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(
    /\/+$/,
    "",
  );
  const verifyUrl = `${appUrl}/verify-quote?code=${encodeURIComponent(input.verifyCode)}`;
  const qrBuffer = await QRCode.toBuffer(verifyUrl, {
    type: "png",
    margin: 1,
    width: 180,
    color: { dark: "#0f172a", light: "#ffffff" },
  });
  const qrImage = await pdfDoc.embedPng(qrBuffer);

  const ink = rgb(0.06, 0.09, 0.16);
  const muted = rgb(0.39, 0.45, 0.55);
  const cobalt = rgb(0.15, 0.39, 0.92);
  const line = rgb(0.88, 0.91, 0.94);
  const softBg = rgb(0.96, 0.97, 0.99);

  // Header band
  page.drawRectangle({ x: 36, y: height - 118, width: width - 72, height: 82, color: softBg });
  page.drawText("TECHFORGE PC · BÁO GIÁ CẤU HÌNH ĐIỆN TỬ", {
    x: 50,
    y: height - 62,
    size: 14,
    font: fontBold,
    color: cobalt,
  });
  page.drawText(`Mã xác thực: ${input.verifyCode}  |  Cấu hình: ${input.shareCode}`, {
    x: 50,
    y: height - 82,
    size: 10,
    font: fontBold,
    color: ink,
  });
  page.drawText(
    `Ngày lập: ${formatDateVi(input.createdAt)}  ·  Hiệu lực đến: ${formatDateVi(input.expiresAt)}`,
    {
      x: 50,
      y: height - 98,
      size: 9,
      font: fontRegular,
      color: muted,
    },
  );

  // QR Box on top right
  page.drawImage(qrImage, {
    x: width - 116,
    y: height - 110,
    width: 68,
    height: 68,
  });

  // Customer & Configuration Metadata
  let y = height - 146;
  page.drawText(`Khách hàng: ${input.customerName}`, {
    x: 36,
    y,
    size: 10,
    font: fontBold,
    color: ink,
  });
  page.drawText(`Email: ${input.customerEmail}`, {
    x: 310,
    y,
    size: 10,
    font: fontRegular,
    color: muted,
  });
  y -= 18;
  page.drawText(
    `Tên cấu hình: ${truncateLine(input.buildName, 44)}  (${input.targetSegment})`,
    { x: 36, y, size: 10, font: fontRegular, color: ink },
  );
  page.drawText(
    `Tương thích: ${input.isCompatible ? "Đạt chuẩn" : "Cần rà soát"}  ·  TDP: ${input.totalWattage}W`,
    { x: 310, y, size: 10, font: fontRegular, color: cobalt },
  );

  // Table header
  y -= 28;
  page.drawRectangle({ x: 36, y: y - 6, width: width - 72, height: 24, color: ink });
  page.drawText("HẠNG MỤC", { x: 44, y: y + 2, size: 8.5, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText("TÊN LINH KIỆN & SKU", {
    x: 118,
    y: y + 2,
    size: 8.5,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  page.drawText("SL", { x: 382, y: y + 2, size: 8.5, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText("ĐƠN GIÁ", { x: 414, y: y + 2, size: 8.5, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText("THÀNH TIỀN", { x: 492, y: y + 2, size: 8.5, font: fontBold, color: rgb(1, 1, 1) });

  y -= 24;
  for (const item of input.items) {
    if (y < 140) break;
    const lineTotal = item.unitPrice * item.quantity;
    page.drawText(item.slotRole, { x: 44, y, size: 9, font: fontBold, color: cobalt });
    page.drawText(truncateLine(`${item.name} [${item.sku}]`, 48), {
      x: 118,
      y,
      size: 9,
      font: fontRegular,
      color: ink,
    });
    page.drawText(String(item.quantity), { x: 386, y, size: 9, font: fontRegular, color: ink });
    page.drawText(formatVnd(item.unitPrice), {
      x: 414,
      y,
      size: 8.5,
      font: fontRegular,
      color: muted,
    });
    page.drawText(formatVnd(lineTotal), { x: 492, y, size: 8.5, font: fontBold, color: ink });
    page.drawLine({
      start: { x: 36, y: y - 7 },
      end: { x: width - 36, y: y - 7 },
      thickness: 0.6,
      color: line,
    });
    y -= 24;
  }

  // Total section
  y -= 10;
  page.drawRectangle({ x: 310, y: y - 10, width: width - 346, height: 32, color: softBg });
  page.drawText("TỔNG CỘNG BÁO GIÁ:", {
    x: 322,
    y: y + 2,
    size: 9.5,
    font: fontBold,
    color: ink,
  });
  page.drawText(formatVnd(input.totalAmount), {
    x: 455,
    y: y + 2,
    size: 11,
    font: fontBold,
    color: cobalt,
  });

  // Digital Signature Footer Box
  page.drawRectangle({
    x: 36,
    y: 42,
    width: width - 72,
    height: 76,
    borderColor: line,
    borderWidth: 1,
    color: softBg,
  });
  page.drawText("CHỨNG THỰC TOÀN VẸN & CHỮ KÝ SỐ RSA-2048", {
    x: 48,
    y: 98,
    size: 9,
    font: fontBold,
    color: cobalt,
  });
  page.drawText(`SHA-256 Digest: ${input.docHashSha256}`, {
    x: 48,
    y: 82,
    size: 8,
    font: fontRegular,
    color: ink,
  });
  page.drawText(`Key ID: ${input.publicKeyId}  ·  Quét mã QR hoặc truy cập: ${verifyUrl}`, {
    x: 48,
    y: 66,
    size: 8,
    font: fontRegular,
    color: muted,
  });
  page.drawText(
    "Mọi chỉnh sửa trái phép nội dung báo giá sẽ làm sai lệch hàm băm SHA-256 và bị từ chối khi xác thực.",
    { x: 48, y: 52, size: 7.5, font: fontRegular, color: muted },
  );

  return pdfDoc.save();
}
