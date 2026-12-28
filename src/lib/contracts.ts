/**
 * Hợp đồng dùng chung giữa SV1 (Backend), SV2 (Frontend/Marketing), SV3 (Data/Dashboard)
 * giúp các nhánh khi merge về `main` khớp tên sự kiện, kênh UTM và mã bảo mật.
 */

export const EVENT_NAMES = [
  "page_view",
  "product_view",
  "build_pc_start",
  "build_pc_complete",
  "add_to_cart",
  "begin_checkout",
  "purchase",
] as const;

export type EventName = (typeof EVENT_NAMES)[number];

export const UTM_SOURCES = [
  "seo_organic",
  "user_share",
  "direct",
  "social_ads",
  "email_remarketing",
] as const;

export type UtmSource = (typeof UTM_SOURCES)[number];

export const SECURITY_EVENT_TYPES = [
  "LOGIN_FAILED",
  "UNAUTHORIZED_RBAC_ACCESS",
  "RATE_LIMIT_EXCEEDED",
  "INVALID_PAYMENT_CHECKSUM",
  "VALIDATION_ERROR",
] as const;

export type SecurityEventType = (typeof SECURITY_EVENT_TYPES)[number];
