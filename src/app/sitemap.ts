import type { MetadataRoute } from "next";
import prisma from "@/lib/prisma";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(
    /\/+$/,
    "",
  );
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/products`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/build-pc`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/track-order`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/verify-quote`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
  ];

  try {
    const [products, campaigns] = await Promise.all([
      prisma.product.findMany({ where: { isActive: true }, select: { slug: true, createdAt: true } }),
      prisma.campaign.findMany({ where: { isActive: true }, select: { slug: true } }),
    ]);

    return [
      ...staticRoutes,
      ...products.map((p) => ({
        url: `${baseUrl}/products/${p.slug}`,
        lastModified: p.createdAt,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      })),
      ...campaigns.map((c) => ({
        url: `${baseUrl}/campaign/${c.slug}`,
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
    ];
  } catch {
    return staticRoutes;
  }
}
