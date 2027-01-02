"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import L from "leaflet";
import type { OrderStatusKey } from "@/lib/order-status";
import { WAREHOUSE_HCMC } from "@/lib/security";

// Nguồn bản đồ 100% miễn phí, KHÔNG cần API Key
const PRIMARY_TILE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}";
const FALLBACK_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

const warehouseIcon = L.divIcon({
  className: "",
  html: `<div style="width:20px;height:20px;border-radius:9999px;background:#0f172a;border:3px solid #fff;box-shadow:0 3px 10px rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;color:#fff;font-size:9px;font-weight:800">K</div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

const destIcon = L.divIcon({
  className: "",
  html: `<div style="width:20px;height:20px;border-radius:9999px;background:#e11d48;border:3px solid #fff;box-shadow:0 3px 10px rgba(225,29,72,.5)"></div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

const truckIcon = L.divIcon({
  className: "",
  html: `<div style="width:30px;height:30px;border-radius:9999px;background:#10b981;border:3px solid #fff;box-shadow:0 4px 14px rgba(16,185,129,.55);display:flex;align-items:center;justify-content:center;font-size:14px">🚚</div>`,
  iconSize: [30, 30],
  iconAnchor: [15, 15],
});

function getProgressByStatus(status: OrderStatusKey): number {
  switch (status) {
    case "PENDING":
      return 0;
    case "CONFIRMED":
      return 0.14;
    case "SHIPPING":
      return 0.62;
    case "COMPLETED":
      return 1;
    case "CANCELLED":
      return 0;
  }
}

export default function OrderRouteMap({
  destinationLat,
  destinationLng,
  province,
  distanceKm,
  status,
}: {
  destinationLat: number;
  destinationLng: number;
  province: string;
  distanceKm: number;
  status: OrderStatusKey;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const leafletEl = el as HTMLDivElement & { _leaflet_id?: number };
    if (leafletEl._leaflet_id) {
      delete leafletEl._leaflet_id;
    }

    const start: L.LatLngTuple = [WAREHOUSE_HCMC.lat, WAREHOUSE_HCMC.lng];
    const end: L.LatLngTuple = [destinationLat, destinationLng];
    const progress = getProgressByStatus(status);
    const currentPos: L.LatLngTuple = [
      start[0] + (end[0] - start[0]) * progress,
      start[1] + (end[1] - start[1]) * progress,
    ];

    const map = L.map(el, {
      center: currentPos,
      zoom: 6,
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

    // Full planned route (dashed slate)
    L.polyline([start, end], {
      color: "#94a3b8",
      weight: 3,
      dashArray: "6 6",
    }).addTo(map);

    // Completed portion (solid emerald / rose)
    if (progress > 0 && status !== "CANCELLED") {
      L.polyline([start, currentPos], {
        color: status === "COMPLETED" ? "#10b981" : "#e11d48",
        weight: 4,
      }).addTo(map);
    }

    L.marker(start, { icon: warehouseIcon })
      .bindPopup(`<strong>${WAREHOUSE_HCMC.name}</strong><br/>Điểm xuất phát`)
      .addTo(map);

    L.marker(end, { icon: destIcon })
      .bindPopup(`<strong>Khu vực ${province}</strong><br/>Cách kho ~${distanceKm.toFixed(1)} km`)
      .addTo(map);

    if (status !== "CANCELLED") {
      const statusLabel =
        status === "PENDING"
          ? "Chờ xác nhận tại kho"
          : status === "CONFIRMED"
            ? "Đang đóng gói & bàn giao ĐVVC"
            : status === "SHIPPING"
              ? `Đang trung chuyển tới ${province}`
              : `Đã giao thành công tại ${province}`;
      L.marker(currentPos, { icon: truckIcon })
        .bindTooltip(`<strong>${statusLabel}</strong>`, { direction: "top" })
        .addTo(map);
    }

    const fit = () => {
      map.invalidateSize();
      const bounds = L.latLngBounds([start, end]);
      map.fitBounds(bounds, {
        paddingTopLeft: [48, 56],
        paddingBottomRight: [48, 48],
        maxZoom: 12,
        animate: false,
      });
    };

    const t1 = window.setTimeout(fit, 120);
    const t2 = window.setTimeout(() => map.invalidateSize(), 480);

    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(el);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      ro.disconnect();
      map.remove();
    };
  }, [destinationLat, destinationLng, province, distanceKm, status]);

  return (
    <div className="relative overflow-hidden rounded-xl border border-[#E2E8F0] bg-slate-100">
      <div ref={containerRef} className="z-0 h-[270px] w-full" />
      <div className="pointer-events-none absolute top-2.5 right-2.5 z-[400] flex flex-wrap items-center gap-2 rounded-lg bg-white/95 px-2.5 py-1 text-[10px] font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200">
        <span className="inline-flex items-center gap-1">
          <i className="h-2 w-2 rounded-full bg-[#0F172A]" /> Kho TP. Thủ Đức
        </span>
        <span className="inline-flex items-center gap-1">
          <i className="h-2 w-2 rounded-full bg-emerald-500" /> Vị trí kiện hàng
        </span>
        <span className="inline-flex items-center gap-1">
          <i className="h-2 w-2 rounded-full bg-[#E11D48]" /> {province}
        </span>
      </div>
    </div>
  );
}
