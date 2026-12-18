import React from "react";
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";

export interface RemarketingEmailProps {
  customerName: string;
  targetSegment: "GAMING" | "WORKSTATION" | "OFFICE";
  voucherCode: string;
  appUrl?: string;
}

const SEGMENT_COPY = {
  GAMING: {
    headline: "Hoàn thiện dàn Gaming PC chiến mượt 144Hz!",
    body: "Cấu hình Gaming bạn đang quan tâm hiện đã sẵn hàng đủ linh kiện RTX 40 Series và tản nhiệt tối ưu.",
  },
  WORKSTATION: {
    headline: "Tăng tốc Workstation Render 3D & AI ngay hôm nay",
    body: "Đừng bỏ lỡ ưu đãi nâng cấp RAM DDR5 dung lượng lớn và nguồn ATX 3.0 cho hệ thống đồ họa của bạn.",
  },
  OFFICE: {
    headline: "Dàn PC Văn phòng gọn nhẹ — Tiết kiệm chi phí",
    body: "Hoàn tất cấu hình Office/Học tập với SSD NVMe siêu tốc và bảo hành chính hãng 36 tháng.",
  },
};

export function RemarketingEmail({
  customerName,
  targetSegment,
  voucherCode,
  appUrl = "http://localhost:3000",
}: RemarketingEmailProps) {
  const copy = SEGMENT_COPY[targetSegment];

  return (
    <Html>
      <Head />
      <Preview>Ưu đãi dành riêng cho cấu hình {targetSegment} của bạn</Preview>
      <Body style={{ backgroundColor: "#0f172a", fontFamily: "Arial, sans-serif", padding: "24px 12px" }}>
        <Container style={{ backgroundColor: "#ffffff", borderRadius: "12px", maxWidth: "560px", margin: "0 auto", overflow: "hidden" }}>
          <Section style={{ backgroundColor: "#020617", padding: "24px 28px" }}>
            <Heading style={{ color: "#34d399", fontSize: "16px", margin: "0 0 4px 0" }}>
              Nhóm08_Website-TMDT-Linh-Kien-PC-TechForge • {targetSegment}
            </Heading>
            <Text style={{ color: "#cbd5e1", fontSize: "13px", margin: 0 }}>
              Gợi ý cá nhân hóa dành riêng cho bạn
            </Text>
          </Section>

          <Section style={{ padding: "28px" }}>
            <Heading as="h2" style={{ color: "#0f172a", fontSize: "18px", margin: "0 0 12px 0" }}>
              {copy.headline}
            </Heading>
            <Text style={{ color: "#334155", fontSize: "14px", lineHeight: "22px" }}>
              Xin chào {customerName}, {copy.body}
            </Text>

            <Section style={{ backgroundColor: "#ecfdf5", border: "1px dashed #10b981", borderRadius: "8px", padding: "14px", textAlign: "center", margin: "18px 0" }}>
              <Text style={{ color: "#065f46", fontSize: "12px", margin: "0 0 4px 0" }}>
                MÃ ƯU ĐÃI REMARKETING DÀNH RIÊNG CHO BẠN
              </Text>
              <Text style={{ color: "#047857", fontSize: "20px", fontWeight: "bold", margin: 0 }}>
                {voucherCode}
              </Text>
            </Section>

            <Section style={{ textAlign: "center", margin: "20px 0" }}>
              <Button
                href={`${appUrl}/build-pc?segment=${targetSegment}&utm_source=email_remarketing&utm_campaign=${targetSegment.toLowerCase()}_voucher`}
                style={{ backgroundColor: "#10b981", color: "#020617", borderRadius: "8px", fontWeight: "bold", fontSize: "14px", padding: "12px 22px", textDecoration: "none" }}
              >
                Quay lại Build PC Studio ngay
              </Button>
            </Section>

            <Hr style={{ borderColor: "#e2e8f0", margin: "20px 0" }} />
            <Text style={{ color: "#64748b", fontSize: "12px", margin: 0 }}>
              Nhóm08_Website-TMDT-Linh-Kien-PC-TechForge • Remarketing Automation
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
