"use client";

import React, { useMemo } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMapEvents,
} from "react-leaflet";
import { MapPin, Navigation, Store, Truck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatVnd } from "@/lib/format";

export interface ShippingQuote {
  lat: number;
  lng: number;
  distanceKm: number;
  shippingFee: number;
  estimatedEta: string;
}

export const STORE_COORDS = {
  lat: 10.8506,
  lng: 106.7719,
  label: "TechForge PC Showroom — 01 Võ Văn Ngân, TP. Thủ Đức, TP.HCM",
};

const QUICK_DESTINATIONS = [
  { name: "TP. Thủ Đức", lat: 10.849, lng: 106.7717 },
  { name: "Quận 1", lat: 10.7769, lng: 106.7009 },
  { name: "Quận 7", lat: 10.734, lng: 106.7218 },
  { name: "Bình Thạnh", lat: 10.8038, lng: 106.7097 },
  { name: "Dĩ An (Bình Dương)", lat: 10.9068, lng: 106.7697 },
];

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

export function calculateShippingFromCoords(lat: number, lng: number): ShippingQuote {
  const distanceKm = haversineKm(STORE_COORDS.lat, STORE_COORDS.lng, lat, lng);

  let shippingFee = 0;
  let estimatedEta = "Giao hỏa tốc 2 giờ";

  if (distanceKm <= 5) {
    shippingFee = 0;
    estimatedEta = "Giao hỏa tốc 2 giờ (Miễn phí nội khu)";
  } else if (distanceKm <= 15) {
    shippingFee = 25000;
    estimatedEta = "Giao trong ngày (3 – 5 giờ)";
  } else if (distanceKm <= 35) {
    shippingFee = 25000 + Math.round(distanceKm - 15) * 4000;
    estimatedEta = "Giao nhanh 24 giờ";
  } else {
    shippingFee = Math.min(250000, 105000 + Math.round(distanceKm - 35) * 2000);
    estimatedEta = "Giao tiêu chuẩn 1 – 2 ngày";
  }

  return { lat, lng, distanceKm, shippingFee, estimatedEta };
}

const storeIcon = L.divIcon({
  className: "",
  html: `<div style="width:28px;height:28px;border-radius:9999px;background:#06b6d4;border:3px solid #020617;box-shadow:0 0 12px rgba(6,182,212,0.8);display:flex;align-items:center;justify-content:center;color:#020617;font-weight:800;font-size:12px;">TF</div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

const customerIcon = L.divIcon({
  className: "",
  html: `<div style="width:26px;height:26px;border-radius:9999px;background:#10b981;border:3px solid #020617;box-shadow:0 0 12px rgba(16,185,129,0.8);display:flex;align-items:center;justify-content:center;color:#020617;font-weight:800;font-size:11px;">★</div>`,
  iconSize: [26, 26],
  iconAnchor: [13, 13],
});

function MapClickHandler({
  onSelect,
}: {
  onSelect: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      onSelect(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

interface ShippingMapProps {
  selectedCoords: { lat: number; lng: number };
  onChangeQuote: (quote: ShippingQuote) => void;
}

export default function ShippingMap({
  selectedCoords,
  onChangeQuote,
}: ShippingMapProps) {
  const quote = useMemo(
    () => calculateShippingFromCoords(selectedCoords.lat, selectedCoords.lng),
    [selectedCoords.lat, selectedCoords.lng],
  );

  const handleSelect = (lat: number, lng: number) => {
    onChangeQuote(calculateShippingFromCoords(lat, lng));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 text-slate-300">
          <MapPin className="h-3.5 w-3.5 text-emerald-400" />
          Bấm trực tiếp lên bản đồ hoặc chọn khu vực bên dưới để tính phí ship
        </span>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_DESTINATIONS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => handleSelect(preset.lat, preset.lng)}
              className="rounded-md border border-slate-700 bg-slate-950 px-2 py-0.5 text-[11px] text-slate-300 hover:border-cyan-500/50 hover:text-cyan-300"
            >
              {preset.name}
            </button>
          ))}
        </div>
      </div>

      <div className="h-72 w-full overflow-hidden rounded-xl border border-slate-800">
        <MapContainer
          center={[STORE_COORDS.lat, STORE_COORDS.lng]}
          zoom={12}
          scrollWheelZoom={true}
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapClickHandler onSelect={handleSelect} />
          <Marker position={[STORE_COORDS.lat, STORE_COORDS.lng]} icon={storeIcon}>
            <Popup>{STORE_COORDS.label}</Popup>
          </Marker>
          <Marker position={[quote.lat, quote.lng]} icon={customerIcon}>
            <Popup>
              Điểm giao hàng ({quote.distanceKm} km từ cửa hàng)
            </Popup>
          </Marker>
          <Polyline
            positions={[
              [STORE_COORDS.lat, STORE_COORDS.lng],
              [quote.lat, quote.lng],
            ]}
            pathOptions={{ color: "#22d3ee", weight: 3, dashArray: "6 6" }}
          />
        </MapContainer>
      </div>

      <div className="grid gap-2.5 rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-xs sm:grid-cols-3">
        <div className="flex items-center gap-2">
          <Store className="h-4 w-4 text-cyan-400 shrink-0" />
          <div>
            <p className="text-slate-400">Khoảng cách Haversine</p>
            <p className="font-mono font-bold text-slate-100">{quote.distanceKm} km</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Truck className="h-4 w-4 text-emerald-400 shrink-0" />
          <div>
            <p className="text-slate-400">Phí vận chuyển</p>
            <p className="font-mono font-bold text-emerald-400">
              {quote.shippingFee === 0 ? "Miễn phí" : formatVnd(quote.shippingFee)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Navigation className="h-4 w-4 text-amber-400 shrink-0" />
          <div>
            <p className="text-slate-400">Dự kiến giao</p>
            <Badge variant="outline" className="mt-0.5 border-amber-500/30 text-[11px] text-amber-300">
              {quote.estimatedEta}
            </Badge>
          </div>
        </div>
      </div>
    </div>
  );
}
