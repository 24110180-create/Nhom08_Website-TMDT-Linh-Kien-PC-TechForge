import type { MetadataRoute } from "next";

/**
 * SV2 bổ sung thêm các đường dẫn động `/products/[slug]` và `/build-pc/[shareCode]`
 * truy vấn từ MySQL khi đã có dữ liệu Product / PcBuild.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const now = new Date();

  return [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/products`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/build-pc`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/verify-quote`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
  ];
}
