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
import { formatVnd } from "@/lib/format";

export interface OrderConfirmEmailProps {
  customerName: string;
  orderCode: string;
  totalAmount: number;
  appUrl?: string;
}

export function OrderConfirmEmail({
  customerName,
  orderCode,
  totalAmount,
  appUrl = "http://localhost:3000",
}: OrderConfirmEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>TechForge PC xác nhận đơn hàng {orderCode}</Preview>
      <Body style={bodyStyle}>
        <Container style={containerStyle}>
          <Section style={headerStyle}>
            <Heading style={logoStyle}>
              Nhóm08_Website-TMDT-Linh-Kien-PC-TechForge
            </Heading>
            <Text style={subtitleStyle}>
              TechForge PC • Xác nhận đơn hàng &amp; Lắp ráp kiểm định
            </Text>
          </Section>

          <Section style={contentStyle}>
            <Heading as="h2" style={h2Style}>
              Xin chào {customerName},
            </Heading>
            <Text style={textStyle}>
              Cảm ơn bạn đã đặt hàng tại <strong>TechForge PC</strong>. Đơn hàng{" "}
              <strong style={{ color: "#0891b2" }}>{orderCode}</strong> của bạn đã
              được tiếp nhận với tổng giá trị{" "}
              <strong style={{ color: "#059669" }}>{formatVnd(totalAmount)}</strong>.
            </Text>
            <Text style={textStyle}>
              Đội ngũ kỹ thuật viên đang kiểm tra tồn kho, lắp ráp và chạy kiểm thử
              tải ổn định trước khi bàn giao vận chuyển.
            </Text>

            <Section style={{ textAlign: "center", margin: "24px 0" }}>
              <Button href={`${appUrl}/products`} style={buttonStyle}>
                Theo dõi &amp; Khám phá thêm linh kiện
              </Button>
            </Section>

            <Hr style={hrStyle} />
            <Text style={footerStyle}>
              Nhóm08_Website-TMDT-Linh-Kien-PC-TechForge (TechForge PC) • 01 Võ Văn Ngân, TP. Thủ Đức, TP.HCM
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const bodyStyle: React.CSSProperties = {
  backgroundColor: "#0f172a",
  fontFamily: "Arial, sans-serif",
  padding: "24px 12px",
};

const containerStyle: React.CSSProperties = {
  backgroundColor: "#ffffff",
  borderRadius: "12px",
  maxWidth: "560px",
  margin: "0 auto",
  overflow: "hidden",
};

const headerStyle: React.CSSProperties = {
  backgroundColor: "#020617",
  padding: "24px 28px",
};

const logoStyle: React.CSSProperties = {
  color: "#22d3ee",
  fontSize: "20px",
  fontWeight: "bold",
  margin: "0 0 4px 0",
};

const subtitleStyle: React.CSSProperties = {
  color: "#94a3b8",
  fontSize: "13px",
  margin: 0,
};

const contentStyle: React.CSSProperties = {
  padding: "28px",
};

const h2Style: React.CSSProperties = {
  color: "#0f172a",
  fontSize: "18px",
  margin: "0 0 12px 0",
};

const textStyle: React.CSSProperties = {
  color: "#334155",
  fontSize: "14px",
  lineHeight: "22px",
  margin: "0 0 12px 0",
};

const buttonStyle: React.CSSProperties = {
  backgroundColor: "#06b6d4",
  color: "#020617",
  borderRadius: "8px",
  fontWeight: "bold",
  fontSize: "14px",
  padding: "12px 22px",
  textDecoration: "none",
};

const hrStyle: React.CSSProperties = {
  borderColor: "#e2e8f0",
  margin: "20px 0",
};

const footerStyle: React.CSSProperties = {
  color: "#64748b",
  fontSize: "12px",
  margin: 0,
};
