"use client";

import { useState } from "react";

type CategoryCode =
  | "CPU"
  | "MAINBOARD"
  | "RAM"
  | "VGA"
  | "SSD"
  | "PSU"
  | "CASE"
  | "COOLER"
  | "MONITOR"
  | "KEYBOARD"
  | "MOUSE";

const CATEGORY_FALLBACK: Record<CategoryCode, string> = {
  CPU: "/images/products/cpu.jpg",
  MAINBOARD: "/images/products/mainboard.jpg",
  RAM: "/images/products/ram.jpg",
  VGA: "/images/products/vga.jpg",
  SSD: "/images/products/ssd.jpg",
  PSU: "/images/products/psu.jpg",
  CASE: "/images/products/case.jpg",
  COOLER: "/images/products/cooler.jpg",
  MONITOR: "/images/products/case.jpg",
  KEYBOARD: "/images/products/ram.jpg",
  MOUSE: "/images/products/cooler.jpg",
};

interface ProductImageProps {
  src?: string | null;
  alt: string;
  category?: string | null;
  className?: string;
  priority?: boolean;
}

export function ProductImage({
  src,
  alt,
  category,
  className = "h-full w-full object-contain",
  priority = false,
}: ProductImageProps) {
  const catKey = (category?.toUpperCase() ?? "CPU") as CategoryCode;
  const fallback = CATEGORY_FALLBACK[catKey] ?? "/images/products/cpu.jpg";
  const [imgSrc, setImgSrc] = useState<string>(src && src.trim() ? src : fallback);

  return (
    <img
      src={imgSrc}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className={className}
      onError={() => {
        if (imgSrc !== fallback) {
          setImgSrc(fallback);
        }
      }}
    />
  );
}