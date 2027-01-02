"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import L from "leaflet";
import { formatVnd } from "@/lib/security";

export interface GeoProvincePoint {
  province: string;
  lat: number;
  lng: number;
  revenue: number;
  orders: number;
}

// Nguồn bản đồ 100% miễn phí, KHÔNG cần API Key
const PRIMARY_TILE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}";
const FALLBACK_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

/**
 * Dùng trực tiếp Leaflet core (không qua react-leaflet MapContainer)
 * để tránh triệt để lỗi React 19 Strict Mode + thêm ResizeObserver & CartoDB Voyager.
 */
export default function VietnamGeoMap({ points }: { points: GeoProvincePoint[] }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // Xóa dấu vết Leaflet cũ nếu dev HMR tái sử dụng node DOM
    const leafletEl = el as HTMLDivElement & { _leaflet_id?: number };
    if (leafletEl._leaflet_id) {
      delete leafletEl._leaflet_id;
    }

    const map = L.map(el, {
      center: [16.0, 106.5],
      zoom: 5,
      scrollWheelZoom: false,
    });
    const primaryLayer = L.tileLayer(PRIMARY_TILE_URL, {
      attribution: "Tiles &copy; Esri &amp; OpenStreetMap",
      maxZoom: 18,
    }).addTo(map);

    let fallbackAdded = false;
    primaryLayer.on("tileerror", () => {
      if (fallbackAdded) return;
      fallbackAdded = true;
      L.tileLayer(FALLBACK_TILE_URL, {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map);
    });

    const layer = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerRef.current = layer;

    const t1 = window.setTimeout(() => map.invalidateSize(), 150);
    const t2 = window.setTimeout(() => map.invalidateSize(), 500);
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(el);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      ro.disconnect();
      layer.clearLayers();
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    layer.clearLayers();

    const maxOrders = Math.max(1, ...points.map((p) => p.orders));
    for (const pt of points) {
      const radius = Math.max(8, Math.round((pt.orders / maxOrders) * 28));
      const marker = L.circleMarker([pt.lat, pt.lng], {
        radius,
        color: "#be123c",
        fillColor: "#e11d48",
        fillOpacity: 0.45,
        weight: 2,
      });
      marker.bindTooltip(
        `<div style="font-size:12px"><strong>${pt.province}</strong><br/>Đơn hàng: <strong>${pt.orders}</strong><br/>Doanh thu: <strong>${formatVnd(pt.revenue)}</strong></div>`,
        { direction: "top" },
      );
      marker.addTo(layer);
    }
  }, [points]);

  return (
    <div
      ref={containerRef}
      className="z-0 h-[320px] w-full overflow-hidden rounded-xl border border-[#E2E8F0]"
    />
  );
}
