"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useState } from "react";
import L from "leaflet";
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { Search } from "lucide-react";
import { WAREHOUSE_HCMC, calculateHaversineKm } from "@/lib/security";

// Fix Leaflet default marker icon in Next.js bundles using unpkg fallback CSS circles / divIcons
const warehouseIcon = L.divIcon({
  className: "",
  html: `<div style="width:18px;height:18px;border-radius:9999px;background:#0f172a;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.4)"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

const customerIcon = L.divIcon({
  className: "",
  html: `<div style="width:20px;height:20px;border-radius:9999px;background:#e11d48;border:3px solid #fff;box-shadow:0 2px 8px rgba(225,29,72,.55)"></div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

export interface LocationSelection {
  lat: number;
  lng: number;
  province: string;
  address: string;
  distanceKm: number;
}

const QUICK_PROVINCES = [
  { name: "TP. Hồ Chí Minh", lat: 10.7769, lng: 106.7009, address: "Quận 1, TP. Hồ Chí Minh" },
  { name: "Bình Dương", lat: 10.9805, lng: 106.6519, address: "TP. Thủ Dầu Một, Bình Dương" },
  { name: "Đồng Nai", lat: 10.9574, lng: 106.8427, address: "TP. Biên Hòa, Đồng Nai" },
  { name: "Đà Nẵng", lat: 16.0544, lng: 108.2022, address: "Quận Hải Châu, Đà Nẵng" },
  { name: "Hà Nội", lat: 21.0285, lng: 105.8542, address: "Quận Hoàn Kiếm, Hà Nội" },
  { name: "Cần Thơ", lat: 10.0452, lng: 105.7469, address: "Quận Ninh Kiều, Cần Thơ" },
];

function MapController({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom(), { animate: true });
  }, [center, map]);
  return null;
}

function ClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function ShippingMap({
  value,
  onChange,
}: {
  value: LocationSelection;
  onChange: (next: LocationSelection) => void;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);

  async function handleGeocode(e: React.FormEvent) {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=vn&q=${encodeURIComponent(searchQuery.trim())}`;
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) return;
      const rows = (await res.json()) as Array<{ lat: string; lon: string; display_name: string }>;
      if (rows[0]) {
        const lat = Number(rows[0].lat);
        const lng = Number(rows[0].lon);
        const parts = rows[0].display_name.split(",").map((s) => s.trim());
        const provinceGuess = parts[parts.length - 2] || value.province;
        onChange({
          lat,
          lng,
          province: provinceGuess,
          address: rows[0].display_name,
          distanceKm: calculateHaversineKm(lat, lng),
        });
      }
    } catch {
      // Fallback: user can click map or pick quick province
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="space-y-3">
      {/* Address Search (Nominatim) */}
      <form onSubmit={handleGeocode} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm địa chỉ Việt Nam (Nominatim / OpenStreetMap)..."
            className="h-9 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] pr-3 pl-8 text-xs focus:border-[#E11D48] focus:bg-white focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={searching}
          className="rounded-lg bg-slate-900 px-3.5 text-xs font-bold text-white hover:bg-[#E11D48] disabled:opacity-50"
        >
          {searching ? "..." : "Định vị"}
        </button>
      </form>

      {/* Quick province buttons */}
      <div className="flex flex-wrap gap-1.5">
        {QUICK_PROVINCES.map((p) => (
          <button
            key={p.name}
            type="button"
            onClick={() =>
              onChange({
                lat: p.lat,
                lng: p.lng,
                province: p.name,
                address: p.address,
                distanceKm: calculateHaversineKm(p.lat, p.lng),
              })
            }
            className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold transition-all ${
              value.province === p.name
                ? "border-[#E11D48] bg-[#E11D48] text-white"
                : "border-slate-200 bg-white text-[#475569] hover:border-rose-300"
            }`}
          >
            {p.name}
          </button>
        ))}
      </div>

      {/* Interactive Map */}
      <div className="h-[260px] overflow-hidden rounded-xl border border-[#E2E8F0]">
        <MapContainer
          center={[value.lat, value.lng]}
          zoom={6}
          scrollWheelZoom={false}
          className="h-full w-full z-0"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapController center={[value.lat, value.lng]} />
          <ClickHandler
            onPick={(lat, lng) =>
              onChange({
                ...value,
                lat,
                lng,
                distanceKm: calculateHaversineKm(lat, lng),
              })
            }
          />
          <Marker position={[WAREHOUSE_HCMC.lat, WAREHOUSE_HCMC.lng]} icon={warehouseIcon}>
            <Popup>
              <strong>{WAREHOUSE_HCMC.name}</strong>
            </Popup>
          </Marker>
          <Marker
            position={[value.lat, value.lng]}
            icon={customerIcon}
            draggable
            eventHandlers={{
              dragend: (e) => {
                const pos = (e.target as L.Marker).getLatLng();
                onChange({
                  ...value,
                  lat: pos.lat,
                  lng: pos.lng,
                  distanceKm: calculateHaversineKm(pos.lat, pos.lng),
                });
              },
            }}
          >
            <Popup>
              <strong>Vị trí nhận hàng</strong>
              <br />
              Cách kho ~{value.distanceKm} km
            </Popup>
          </Marker>
          <Polyline
            positions={[
              [WAREHOUSE_HCMC.lat, WAREHOUSE_HCMC.lng],
              [value.lat, value.lng],
            ]}
            pathOptions={{ color: "#e11d48", weight: 2.5, dashArray: "6 6" }}
          />
        </MapContainer>
      </div>
      <p className="text-[11px] text-[#475569]">
        Bấm hoặc kéo ghim đỏ trên bản đồ để chọn chính xác tọa độ giao hàng ({value.lat.toFixed(4)},{" "}
        {value.lng.toFixed(4)}).
      </p>
    </div>
  );
}
