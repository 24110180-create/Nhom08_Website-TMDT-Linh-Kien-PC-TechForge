"use client";

import { useState } from "react";

const CATEGORY_FALLBACK: Record<string, string> = {
  CPU: "/images/products/cpu.jpg",
  MAINBOARD: "/images/products/mainboard.jpg",
  RAM: "/images/products/ram.jpg",
  VGA: "/images/products/vga.jpg",
  SSD: "/images/products/ssd.jpg",
  PSU: "/images/products/psu.jpg",
  CASE: "/images/products/case.jpg",
  COOLER: "/images/products/cooler.jpg",
  MONITOR: "/images/products/monitor.jpg",
  KEYBOARD: "/images/products/keyboard.jpg",
  MOUSE: "/images/products/mouse.jpg",
};

export interface ProductImageProps {
  src: string;
  alt: string;
  categoryCode?: string;
  className?: string;
  priority?: boolean;
}

/**
 * Component ảnh sản phẩm dùng chung: tự fallback theo danh mục khi lỗi tải ảnh,
 * tối ưu SEO bằng alt mô tả và lazy-loading cho điểm Google Lighthouse.
 */
export function ProductImage({
  src,
  alt,
  categoryCode,
  className = "h-full w-full object-cover",
  priority = false,
}: ProductImageProps) {
  const fallbackSrc =
    (categoryCode && CATEGORY_FALLBACK[categoryCode.toUpperCase()]) ||
    "/images/products/vga.jpg";

  const [imgSrc, setImgSrc] = useState<string>(src || fallbackSrc);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imgSrc}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding={priority ? "sync" : "async"}
      className={className}
      onError={() => {
        if (imgSrc !== fallbackSrc) {
          setImgSrc(fallbackSrc);
        }
      }}
    />
  );
}
