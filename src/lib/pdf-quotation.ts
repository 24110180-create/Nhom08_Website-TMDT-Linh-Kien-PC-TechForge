import fs from "node:fs";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb } from "pdf-lib";
import { formatVnd } from "@/lib/format";
import { generateQuoteQrPngBuffer } from "@/lib/signature";

export interface QuotationPdfItem {
  slotRole: string;
  sku: string;
  name: string;
  brand: string;
  quantity: number;
  unitPrice: number;
}

export interface GenerateQuotationPdfInput {
  verifyCode: string;
  verifyUrl: string;
  buildName: string;
  targetSegment: string;
  estimatedWattage: number;
  customerName: string;
  customerEmail?: string | null;
  totalAmount: number;
  createdAt: Date;
  expiresAt: Date;
  docHashSha256: string;
  digitalSignature: string;
  publicKeyId: string;
  items: QuotationPdfItem[];
}

function loadFontBytes(fileName: string): Uint8Array {
  const fontPath = path.join(process.cwd(), "public", "fonts", fileName);
  return fs.readFileSync(fontPath);
}

function truncateText(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen - 1)}…`;
}

export async function generateQuotationPdfBytes(
  input: GenerateQuotationPdfInput,
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);

  const regularFont = await pdfDoc.embedFont(loadFontBytes("Roboto-Regular.ttf"));
  const boldFont = await pdfDoc.embedFont(loadFontBytes("Roboto-Bold.ttf"));

  const page = pdfDoc.addPage([595.28, 841.89]); // A4 portrait
  const { width, height } = page.getSize();

  const slateDark = rgb(0.04, 0.07, 0.13);
  const cyanAccent = rgb(0.02, 0.71, 0.83);
  const emeraldAccent = rgb(0.06, 0.72, 0.5);
  const textDark = rgb(0.09, 0.12, 0.18);
  const textMuted = rgb(0.39, 0.45, 0.55);
  const borderLight = rgb(0.86, 0.89, 0.94);
  const rowAlt = rgb(0.97, 0.98, 0.99);

  // Header banner
  page.drawRectangle({
    x: 0,
    y: height - 108,
    width,
    height: 108,
    color: slateDark,
  });

  page.drawText("TECHFORGE PC — Nhóm08_Website-TMDT-Linh-Kien-PC-TechForge", {
    x: 40,
    y: height - 42,
    size: 14,
    font: boldFont,
    color: cyanAccent,
  });

  page.drawText("BÁO GIÁ CẤU HÌNH PC KÝ SỐ ĐIỆN TỬ", {
    x: 40,
    y: height - 68,
    size: 12,
    font: boldFont,
    color: rgb(0.95, 0.97, 1),
  });

  page.drawText(
    `Mã xác thực: ${input.verifyCode}   |   Phân khúc: ${input.targetSegment}   |   Công suất ước tính: ${input.estimatedWattage}W`,
    {
      x: 40,
      y: height - 88,
      size: 9,
      font: regularFont,
      color: rgb(0.75, 0.82, 0.91),
    },
  );

  // Customer & Meta info
  let cursorY = height - 134;
  page.drawText(`Cấu hình: ${truncateText(input.buildName, 58)}`, {
    x: 40,
    y: cursorY,
    size: 11,
    font: boldFont,
    color: textDark,
  });

  cursorY -= 18;
  page.drawText(
    `Khách hàng: ${input.customerName}${input.customerEmail ? ` (${input.customerEmail})` : ""}`,
    {
      x: 40,
      y: cursorY,
      size: 9.5,
      font: regularFont,
      color: textMuted,
    },
  );

  cursorY -= 15;
  page.drawText(
    `Ngày lập: ${input.createdAt.toLocaleDateString("vi-VN")}   |   Hiệu lực đến: ${input.expiresAt.toLocaleDateString("vi-VN")}`,
    {
      x: 40,
      y: cursorY,
      size: 9.5,
      font: regularFont,
      color: textMuted,
    },
  );

  // Table header
  cursorY -= 26;
  page.drawRectangle({
    x: 40,
    y: cursorY - 6,
    width: width - 80,
    height: 24,
    color: slateDark,
  });

  page.drawText("Hạng mục", { x: 48, y: cursorY + 2, size: 9, font: boldFont, color: rgb(1, 1, 1) });
  page.drawText("Tên linh kiện", { x: 118, y: cursorY + 2, size: 9, font: boldFont, color: rgb(1, 1, 1) });
  page.drawText("SL", { x: 392, y: cursorY + 2, size: 9, font: boldFont, color: rgb(1, 1, 1) });
  page.drawText("Đơn giá", { x: 422, y: cursorY + 2, size: 9, font: boldFont, color: rgb(1, 1, 1) });
  page.drawText("Thành tiền", { x: 492, y: cursorY + 2, size: 9, font: boldFont, color: rgb(1, 1, 1) });

  cursorY -= 24;

  input.items.forEach((item, index) => {
    if (index % 2 === 1) {
      page.drawRectangle({
        x: 40,
        y: cursorY - 7,
        width: width - 80,
        height: 24,
        color: rowAlt,
      });
    }

    const lineTotal = item.unitPrice * item.quantity;

    page.drawText(item.slotRole, {
      x: 48,
      y: cursorY + 1,
      size: 8.5,
      font: boldFont,
      color: cyanAccent,
    });
    page.drawText(truncateText(item.name, 46), {
      x: 118,
      y: cursorY + 1,
      size: 8.5,
      font: regularFont,
      color: textDark,
    });
    page.drawText(String(item.quantity), {
      x: 396,
      y: cursorY + 1,
      size: 8.5,
      font: regularFont,
      color: textDark,
    });
    page.drawText(formatVnd(item.unitPrice), {
      x: 422,
      y: cursorY + 1,
      size: 8.5,
      font: regularFont,
      color: textDark,
    });
    page.drawText(formatVnd(lineTotal), {
      x: 492,
      y: cursorY + 1,
      size: 8.5,
      font: boldFont,
      color: textDark,
    });

    page.drawLine({
      start: { x: 40, y: cursorY - 7 },
      end: { x: width - 40, y: cursorY - 7 },
      thickness: 0.5,
      color: borderLight,
    });

    cursorY -= 24;
  });

  // Total Box
  cursorY -= 12;
  page.drawRectangle({
    x: 320,
    y: cursorY - 12,
    width: width - 360,
    height: 32,
    color: rgb(0.93, 0.99, 0.96),
    borderColor: emeraldAccent,
    borderWidth: 1,
  });

  page.drawText("TỔNG CỘNG:", {
    x: 332,
    y: cursorY,
    size: 10,
    font: boldFont,
    color: textDark,
  });
  page.drawText(formatVnd(input.totalAmount), {
    x: 432,
    y: cursorY,
    size: 11.5,
    font: boldFont,
    color: emeraldAccent,
  });

  // Digital Signature & QR Section
  const qrBuffer = await generateQuoteQrPngBuffer(input.verifyUrl);
  const qrImage = await pdfDoc.embedPng(qrBuffer);

  const boxBottomY = 64;
  page.drawRectangle({
    x: 40,
    y: boxBottomY,
    width: width - 80,
    height: 130,
    color: rgb(0.97, 0.98, 1),
    borderColor: borderLight,
    borderWidth: 1,
  });

  page.drawImage(qrImage, {
    x: width - 160,
    y: boxBottomY + 15,
    width: 100,
    height: 100,
  });

  page.drawText("CHỨNG THỰC CHỮ KÝ SỐ RSA-2048 / SHA-256", {
    x: 54,
    y: boxBottomY + 106,
    size: 9.5,
    font: boldFont,
    color: slateDark,
  });

  page.drawText(`Key ID: ${input.publicKeyId}`, {
    x: 54,
    y: boxBottomY + 88,
    size: 8,
    font: regularFont,
    color: textMuted,
  });

  page.drawText(`SHA-256: ${input.docHashSha256}`, {
    x: 54,
    y: boxBottomY + 73,
    size: 7.5,
    font: regularFont,
    color: textDark,
  });

  page.drawText(`Chữ ký RSA (trích đoạn): ${truncateText(input.digitalSignature, 62)}`, {
    x: 54,
    y: boxBottomY + 58,
    size: 7.5,
    font: regularFont,
    color: textMuted,
  });

  page.drawText("Quét mã QR hoặc truy cập liên kết sau để xác thực toàn vẹn báo giá:", {
    x: 54,
    y: boxBottomY + 38,
    size: 8,
    font: regularFont,
    color: textMuted,
  });

  page.drawText(truncateText(input.verifyUrl, 68), {
    x: 54,
    y: boxBottomY + 23,
    size: 8,
    font: boldFont,
    color: cyanAccent,
  });

  return pdfDoc.save();
}
