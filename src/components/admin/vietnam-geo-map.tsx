"use client";

import "leaflet/dist/leaflet.css";
import { CircleMarker, MapContainer, TileLayer, Tooltip } from "react-leaflet";
import { formatVnd } from "@/lib/security";

export interface GeoProvincePoint {
  province: string;
  lat: number;
  lng: number;
  revenue: number;
  orders: number;
}

export default function VietnamGeoMap({ points }: { points: GeoProvincePoint[] }) {
  const maxOrders = Math.max(1, ...points.map((p) => p.orders));

  return (
    <div className="h-[320px] overflow-hidden rounded-xl border border-[#E2E8F0]">
      <MapContainer center={[16.0, 106.5]} zoom={5} scrollWheelZoom={false} className="h-full w-full z-0">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {points.map((pt) => {
          const radius = Math.max(8, Math.round((pt.orders / maxOrders) * 28));
          return (
            <CircleMarker
              key={pt.province}
              center={[pt.lat, pt.lng]}
              radius={radius}
              pathOptions={{
                color: "#be123c",
                fillColor: "#e11d48",
                fillOpacity: 0.45,
                weight: 2,
              }}
            >
              <Tooltip direction="top">
                <div className="text-xs">
                  <strong>{pt.province}</strong>
                  <br />
                  Đơn hàng: <strong>{pt.orders}</strong>
                  <br />
                  Doanh thu: <strong>{formatVnd(pt.revenue)}</strong>
                </div>
              </Tooltip>
            </CircleMarker>
          );
        })}
      </MapContainer>
    </div>
  );
}
