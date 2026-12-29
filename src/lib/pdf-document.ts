import fs from "node:fs";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb } from "pdf-lib";
import QRCode from "qrcode";
import { formatVnd } from "@/lib/security";

export interface PdfLineItem {
  slotCode: string;
  sku: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface GenerateDocumentPdfInput {
  docCode: string;
  docType: "BUILD_QUOTE" | "ORDER_INVOICE";
  orderCode?: string;
  title: string;
  subtitle?: string;
  customerName?: string;
  customerEmail?: string;
  shippingAddress?: string;
  subtotal: number;
  discountAmount?: number;
  shippingFee?: number;
  totalAmount: number;
  totalTdp?: number;
  isCompatible?: boolean;
  payloadHash: string;
  digitalSignature: string;
  verifyUrl: string;
  createdAtIso: string;
  items: PdfLineItem[];
}

function truncateText(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen - 1)}…`;
}

export async function renderDigitalDocumentPdf(
  input: GenerateDocumentPdfInput,
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);

  const regularPath = path.join(process.cwd(), "public", "fonts", "Roboto-Regular.ttf");
  const boldPath = path.join(process.cwd(), "public", "fonts", "Roboto-Bold.ttf");
  const fontRegular = await pdfDoc.embedFont(fs.readFileSync(regularPath));
  const fontBold = await pdfDoc.embedFont(fs.readFileSync(boldPath));

  // A4: 595 x 842 pt
  const page = pdfDoc.addPage([595.28, 841.89]);
  const { width, height } = page.getSize();

  const slate900 = rgb(15 / 255, 23 / 255, 42 / 255);
  const slate600 = rgb(71 / 255, 85 / 255, 105 / 255);
  const slate200 = rgb(226 / 255, 232 / 255, 240 / 255);
  const slate50 = rgb(248 / 255, 250 / 255, 252 / 255);
  const rose600 = rgb(225 / 255, 29 / 255, 72 / 255);
  const emerald600 = rgb(16 / 255, 185 / 255, 129 / 255);
  const white = rgb(1, 1, 1);

  // Header Banner
  page.drawRectangle({ x: 0, y: height - 98, width, height: 98, color: slate900 });
  page.drawRectangle({ x: 0, y: height - 102, width, height: 4, color: rose600 });

  page.drawText("TECHFORGE PC", {
    x: 40,
    y: height - 42,
    size: 20,
    font: fontBold,
    color: white,
  });
  page.drawText("Website TMĐT Linh kiện PC & Build PC Tự động (ECOM430984)", {
    x: 40,
    y: height - 60,
    size: 9,
    font: fontRegular,
    color: rgb(0.8, 0.84, 0.88),
  });
  page.drawText(
    input.docType === "BUILD_QUOTE" ? "BÁO GIÁ CẤU HÌNH PC" : "HÓA ĐƠN ĐIỆN TỬ",
    {
      x: 40,
      y: height - 82,
      size: 11,
      font: fontBold,
      color: rgb(251 / 255, 113 / 255, 133 / 255),
    },
  );

  // Right document metadata inside header
  page.drawText(`Mã chứng từ: ${input.docCode}`, {
    x: 360,
    y: height - 42,
    size: 10,
    font: fontBold,
    color: white,
  });
  page.drawText(
    `Ngày lập: ${new Date(input.createdAtIso).toLocaleString("vi-VN")}`,
    {
      x: 360,
      y: height - 59,
      size: 8.5,
      font: fontRegular,
      color: rgb(0.8, 0.84, 0.88),
    },
  );
  if (input.docType === "ORDER_INVOICE" && input.orderCode) {
    page.drawText(`Mã đơn hàng: ${input.orderCode}`, {
      x: 360,
      y: height - 76,
      size: 9,
      font: fontBold,
      color: rgb(251 / 255, 191 / 255, 36 / 255),
    });
  } else if (input.isCompatible !== undefined) {
    page.drawText(
      input.isCompatible ? "Trạng thái: TƯƠNG THÍCH 100%" : "Trạng thái: CẢNH BÁO TƯƠNG THÍCH",
      {
        x: 360,
        y: height - 76,
        size: 8.5,
        font: fontBold,
        color: input.isCompatible ? rgb(52 / 255, 211 / 255, 153 / 255) : rgb(251 / 255, 191 / 255, 36 / 255),
      },
    );
  }

  let y = height - 130;

  // Title & Customer Info Box
  page.drawText(truncateText(input.title, 70), {
    x: 40,
    y,
    size: 13,
    font: fontBold,
    color: slate900,
  });
  y -= 16;

  if (input.subtitle) {
    page.drawText(truncateText(input.subtitle, 90), {
      x: 40,
      y,
      size: 9,
      font: fontRegular,
      color: slate600,
    });
    y -= 16;
  }

  if (input.customerName || input.shippingAddress) {
    page.drawRectangle({
      x: 40,
      y: y - 42,
      width: width - 80,
      height: 46,
      color: slate50,
      borderColor: slate200,
      borderWidth: 1,
    });
    page.drawText(
      `Khách hàng: ${input.customerName ?? "Khách vãng lai"}${input.customerEmail ? `  |  Email: ${input.customerEmail}` : ""}`,
      { x: 52, y: y - 16, size: 9, font: fontBold, color: slate900 },
    );
    if (input.shippingAddress) {
      page.drawText(`Địa chỉ giao: ${truncateText(input.shippingAddress, 92)}`, {
        x: 52,
        y: y - 32,
        size: 8.5,
        font: fontRegular,
        color: slate600,
      });
    }
    y -= 58;
  }

  // Table Header
  page.drawRectangle({
    x: 40,
    y: y - 22,
    width: width - 80,
    height: 22,
    color: slate900,
  });
  page.drawText("Hạng mục", { x: 46, y: y - 15, size: 8, font: fontBold, color: white });
  page.drawText("Mã SKU", { x: 102, y: y - 15, size: 8, font: fontBold, color: white });
  page.drawText("Tên linh kiện", { x: 186, y: y - 15, size: 8, font: fontBold, color: white });
  page.drawText("SL", { x: 382, y: y - 15, size: 8, font: fontBold, color: white });
  page.drawText("Đơn giá", { x: 410, y: y - 15, size: 8, font: fontBold, color: white });
  page.drawText("Thành tiền", { x: 480, y: y - 15, size: 8, font: fontBold, color: white });
  y -= 22;

  // Table Rows (max 14 rows cleanly on 1 A4 page)
  for (let i = 0; i < Math.min(input.items.length, 14); i++) {
    const item = input.items[i];
    const rowH = 26;
    if (i % 2 === 1) {
      page.drawRectangle({ x: 40, y: y - rowH, width: width - 80, height: rowH, color: slate50 });
    }
    page.drawLine({
      start: { x: 40, y: y - rowH },
      end: { x: width - 40, y: y - rowH },
      thickness: 0.5,
      color: slate200,
    });

    page.drawText(item.slotCode, {
      x: 46,
      y: y - 16,
      size: 7,
      font: fontBold,
      color: rose600,
    });
    page.drawText(truncateText(item.sku, 16), {
      x: 102,
      y: y - 16,
      size: 7,
      font: fontBold,
      color: slate600,
    });
    page.drawText(truncateText(item.name, 36), {
      x: 186,
      y: y - 16,
      size: 7.8,
      font: fontBold,
      color: slate900,
    });
    page.drawText(String(item.quantity), {
      x: 385,
      y: y - 16,
      size: 8.2,
      font: fontRegular,
      color: slate900,
    });
    page.drawText(formatVnd(item.unitPrice), {
      x: 406,
      y: y - 16,
      size: 7.8,
      font: fontRegular,
      color: slate600,
    });
    page.drawText(formatVnd(item.unitPrice * item.quantity), {
      x: 476,
      y: y - 16,
      size: 8,
      font: fontBold,
      color: slate900,
    });
    y -= rowH;
  }

  y -= 16;

  // Totals block (right aligned)
  const totalsX = 330;
  page.drawText("Tạm tính:", { x: totalsX, y, size: 9, font: fontRegular, color: slate600 });
  page.drawText(formatVnd(input.subtotal), { x: 455, y, size: 9, font: fontBold, color: slate900 });
  y -= 15;

  if (input.discountAmount && input.discountAmount > 0) {
    page.drawText("Giảm giá (Voucher):", { x: totalsX, y, size: 9, font: fontRegular, color: slate600 });
    page.drawText(`-${formatVnd(input.discountAmount)}`, {
      x: 455,
      y,
      size: 9,
      font: fontBold,
      color: emerald600,
    });
    y -= 15;
  }

  if (input.shippingFee !== undefined && input.shippingFee > 0) {
    page.drawText("Phí vận chuyển:", { x: totalsX, y, size: 9, font: fontRegular, color: slate600 });
    page.drawText(formatVnd(input.shippingFee), {
      x: 455,
      y,
      size: 9,
      font: fontBold,
      color: slate900,
    });
    y -= 15;
  }

  if (input.totalTdp && input.totalTdp > 0) {
    page.drawText(`Công suất ước tính: ${input.totalTdp}W`, {
      x: 40,
      y: y + 15,
      size: 8.5,
      font: fontBold,
      color: slate600,
    });
  }

  page.drawRectangle({
    x: totalsX - 10,
    y: y - 22,
    width: width - 40 - (totalsX - 10),
    height: 26,
    color: slate900,
  });
  page.drawText("TỔNG THANH TOÁN:", {
    x: totalsX,
    y: y - 13,
    size: 9.5,
    font: fontBold,
    color: white,
  });
  page.drawText(formatVnd(input.totalAmount), {
    x: 446,
    y: y - 13,
    size: 11,
    font: fontBold,
    color: rgb(251 / 255, 113 / 255, 133 / 255),
  });

  // Digital Signature & QR Verification Footer Box
  const qrDataUrl = await QRCode.toDataURL(input.verifyUrl, {
    margin: 1,
    width: 240,
    color: { dark: "#0F172A", light: "#FFFFFF" },
  });
  const qrBytes = Buffer.from(qrDataUrl.split(",")[1] ?? "", "base64");
  const qrImage = await pdfDoc.embedPng(qrBytes);

  const boxY = 54;
  page.drawRectangle({
    x: 40,
    y: boxY,
    width: width - 80,
    height: 118,
    color: slate50,
    borderColor: emerald600,
    borderWidth: 1.2,
  });

  page.drawImage(qrImage, { x: 54, y: boxY + 13, width: 92, height: 92 });

  page.drawText("XÁC THỰC CHỮ KÝ SỐ ĐIỆN TỬ (SHA-256 + HMAC-SHA256)", {
    x: 162,
    y: boxY + 94,
    size: 9,
    font: fontBold,
    color: emerald600,
  });
  page.drawText(`Quét mã QR hoặc truy cập: ${truncateText(input.verifyUrl, 68)}`, {
    x: 162,
    y: boxY + 78,
    size: 7.5,
    font: fontRegular,
    color: slate900,
  });
  page.drawText("Payload Hash (SHA-256):", {
    x: 162,
    y: boxY + 60,
    size: 7.2,
    font: fontBold,
    color: slate600,
  });
  page.drawText(input.payloadHash, {
    x: 162,
    y: boxY + 49,
    size: 6.4,
    font: fontRegular,
    color: slate900,
  });
  page.drawText("Digital Signature (HMAC-SHA256):", {
    x: 162,
    y: boxY + 34,
    size: 7.2,
    font: fontBold,
    color: slate600,
  });
  page.drawText(input.digitalSignature, {
    x: 162,
    y: boxY + 23,
    size: 6.4,
    font: fontRegular,
    color: slate900,
  });

  page.drawText(
    "Chứng từ được phát hành tự động từ TechForge PC. Bất kỳ sửa đổi nào lên danh sách linh kiện hoặc giá tiền sẽ làm sai lệch chữ ký số.",
    {
      x: 40,
      y: 34,
      size: 7,
      font: fontRegular,
      color: slate600,
    },
  );

  return pdfDoc.save();
}
