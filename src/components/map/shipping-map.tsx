"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { LocateFixed, MapPin, Search, X } from "lucide-react";
import { toast } from "sonner";
import { WAREHOUSE_HCMC, calculateHaversineKm } from "@/lib/security";

const PRIMARY_TILE_URL =
  "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
const FALLBACK_TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

const warehouseIcon = L.divIcon({
  className: "",
  html: `<div style="width:20px;height:20px;border-radius:9999px;background:#0f172a;border:3px solid #fff;box-shadow:0 3px 10px rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;color:#fff;font-size:9px;font-weight:800">K</div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

const customerIcon = L.divIcon({
  className: "",
  html: `<div style="width:22px;height:22px;border-radius:9999px;background:#e11d48;border:3px solid #fff;box-shadow:0 3px 12px rgba(225,29,72,.55)"></div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

function makeDistanceBadgeIcon(km: number) {
  return L.divIcon({
    className: "",
    html: `<div style="white-space:nowrap;transform:translate(-50%,-50%);background:#0f172a;color:#fff;font-size:10px;font-weight:700;padding:2px 8px;border-radius:9999px;border:1.5px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.28)">~${km.toFixed(1)} km</div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export interface LocationSelection {
  lat: number;
  lng: number;
  province: string;
  address: string;
  distanceKm: number;
}

interface NominatimItem {
  place_id: number;
  lat: string;
  lon: string;
  display_name: string;
  address?: {
    state?: string;
    city?: string;
    province?: string;
    county?: string;
    suburb?: string;
  };
}

const QUICK_PROVINCES = [
  { name: "TP. Hồ Chí Minh", lat: 10.7769, lng: 106.7009, address: "Quận 1, TP. Hồ Chí Minh" },
  { name: "Bình Dương", lat: 10.9805, lng: 106.6519, address: "TP. Thủ Dầu Một, Bình Dương" },
  { name: "Đồng Nai", lat: 10.9574, lng: 106.8427, address: "TP. Biên Hòa, Đồng Nai" },
  { name: "Đà Nẵng", lat: 16.0544, lng: 108.2022, address: "Quận Hải Châu, Đà Nẵng" },
  { name: "Hà Nội", lat: 21.0285, lng: 105.8542, address: "Quận Hoàn Kiếm, Hà Nội" },
  { name: "Cần Thơ", lat: 10.0452, lng: 105.7469, address: "Quận Ninh Kiều, Cần Thơ" },
];

function guessProvince(item: NominatimItem, fallback: string): string {
  const fromAddr = item.address?.city || item.address?.state || item.address?.province;
  if (fromAddr) return fromAddr.replace(/^Thành phố\s+/i, "TP. ").trim();
  const parts = item.display_name.split(",").map((s) => s.trim()).filter(Boolean);
  // Nominatim VN usually ends with "... , Quận/Huyện, Tỉnh/Thành phố, 70000, Việt Nam"
  const filtered = parts.filter((p) => !/^\d{4,6}$/.test(p) && !/^việt nam$/i.test(p));
  return filtered[filtered.length - 1] || fallback;
}

/**
 * Dùng trực tiếp Leaflet core (tránh lỗi React 19 Strict Mode & nested <form>),
 * tích hợp ResizeObserver + invalidateSize() + CartoDB Voyager (fallback OSM)
 * + gợi ý autocomplete + định vị GPS + tự fitBounds cả tuyến đường.
 */
export default function ShippingMap({
  value,
  onChange,
}: {
  value: LocationSelection;
  onChange: (next: LocationSelection) => void;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [suggestions, setSuggestions] = useState<NominatimItem[]>([]);
  const [showSuggest, setShowSuggest] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const lineRef = useRef<L.Polyline | null>(null);
  const distMarkerRef = useRef<L.Marker | null>(null);
  const valueRef = useRef(value);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    valueRef.current = value;
    onChangeRef.current = onChange;
  }, [value, onChange]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const leafletEl = el as HTMLDivElement & { _leaflet_id?: number };
    if (leafletEl._leaflet_id) {
      delete leafletEl._leaflet_id;
    }

    const map = L.map(el, {
      center: [valueRef.current.lat, valueRef.current.lng],
      zoom: 11,
      scrollWheelZoom: true,
    });

    const primaryLayer = L.tileLayer(PRIMARY_TILE_URL, {
      attribution: "&copy; OpenStreetMap &copy; CARTO",
      subdomains: "abcd",
      maxZoom: 19,
    }).addTo(map);

    let switchedToFallback = false;
    primaryLayer.on("tileerror", () => {
      if (switchedToFallback) return;
      switchedToFallback = true;
      L.tileLayer(FALLBACK_TILE_URL, {
        attribution: "&copy; OpenStreetMap",
        maxZoom: 19,
      }).addTo(map);
    });

    L.marker([WAREHOUSE_HCMC.lat, WAREHOUSE_HCMC.lng], { icon: warehouseIcon })
      .bindPopup(`<strong>${WAREHOUSE_HCMC.name}</strong>`)
      .addTo(map);

    const customerMarker = L.marker([valueRef.current.lat, valueRef.current.lng], {
      icon: customerIcon,
      draggable: true,
    })
      .bindPopup(
        `<strong>Điểm giao hàng</strong><br/>Cách kho ~${valueRef.current.distanceKm.toFixed(1)} km`,
      )
      .addTo(map);

    const startLatLng: L.LatLngTuple = [WAREHOUSE_HCMC.lat, WAREHOUSE_HCMC.lng];
    const endLatLng: L.LatLngTuple = [valueRef.current.lat, valueRef.current.lng];

    const line = L.polyline([startLatLng, endLatLng], {
      color: "#e11d48",
      weight: 3,
      dashArray: "7 6",
    }).addTo(map);

    const midLat = (WAREHOUSE_HCMC.lat + valueRef.current.lat) / 2;
    const midLng = (WAREHOUSE_HCMC.lng + valueRef.current.lng) / 2;
    const distMarker = L.marker([midLat, midLng], {
      icon: makeDistanceBadgeIcon(valueRef.current.distanceKm),
      interactive: false,
    }).addTo(map);

    customerMarker.on("dragend", () => {
      const pos = customerMarker.getLatLng();
      onChangeRef.current({
        ...valueRef.current,
        lat: pos.lat,
        lng: pos.lng,
        distanceKm: calculateHaversineKm(pos.lat, pos.lng),
      });
    });

    map.on("click", (e: L.LeafletMouseEvent) => {
      onChangeRef.current({
        ...valueRef.current,
        lat: e.latlng.lat,
        lng: e.latlng.lng,
        distanceKm: calculateHaversineKm(e.latlng.lat, e.latlng.lng),
      });
    });

    mapRef.current = map;
    markerRef.current = customerMarker;
    lineRef.current = line;
    distMarkerRef.current = distMarker;

    // Fit bounds & fix container sizing in Next.js dynamic flex/grid layouts
    const fitRoute = () => {
      map.invalidateSize();
      const bounds = L.latLngBounds([
        [WAREHOUSE_HCMC.lat, WAREHOUSE_HCMC.lng],
        [valueRef.current.lat, valueRef.current.lng],
      ]);
      map.fitBounds(bounds, { padding: [46, 46], maxZoom: 13 });
    };

    const t1 = window.setTimeout(fitRoute, 120);
    const t2 = window.setTimeout(() => map.invalidateSize(), 480);

    const ro = new ResizeObserver(() => {
      map.invalidateSize();
    });
    ro.observe(el);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      lineRef.current = null;
      distMarkerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    const line = lineRef.current;
    const distMarker = distMarkerRef.current;
    if (!map || !marker || !line || !distMarker) return;

    marker.setLatLng([value.lat, value.lng]);
    marker.setPopupContent(
      `<strong>Điểm giao hàng</strong><br/>Cách kho ~${value.distanceKm.toFixed(1)} km`,
    );
    line.setLatLngs([
      [WAREHOUSE_HCMC.lat, WAREHOUSE_HCMC.lng],
      [value.lat, value.lng],
    ]);
    distMarker.setLatLng([
      (WAREHOUSE_HCMC.lat + value.lat) / 2,
      (WAREHOUSE_HCMC.lng + value.lng) / 2,
    ]);
    distMarker.setIcon(makeDistanceBadgeIcon(value.distanceKm));

    const bounds = L.latLngBounds([
      [WAREHOUSE_HCMC.lat, WAREHOUSE_HCMC.lng],
      [value.lat, value.lng],
    ]);
    map.fitBounds(bounds, { padding: [46, 46], maxZoom: 13, animate: true });
  }, [value.lat, value.lng, value.distanceKm]);

  // Debounced autocomplete suggestions from OpenStreetMap Nominatim
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 3) return;
    const ctrl = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&accept-language=vi&limit=5&countrycodes=vn&q=${encodeURIComponent(q)}`;
        const res = await fetch(url, {
          headers: { Accept: "application/json" },
          signal: ctrl.signal,
        });
        if (!res.ok) return;
        const rows = (await res.json()) as NominatimItem[];
        setSuggestions(rows);
        setShowSuggest(true);
      } catch {
        // Ignore abort / transient errors
      } finally {
        setSearching(false);
      }
    }, 380);

    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [searchQuery]);

  function selectSuggestion(item: NominatimItem) {
    const lat = Number(item.lat);
    const lng = Number(item.lon);
    const prov = guessProvince(item, value.province);
    onChange({
      lat,
      lng,
      province: prov,
      address: item.display_name,
      distanceKm: calculateHaversineKm(lat, lng),
    });
    setSearchQuery(item.display_name);
    setShowSuggest(false);
    toast.success(`Đã ghim vị trí tại ${prov}`);
  }

  async function handleManualSearch() {
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&accept-language=vi&limit=5&countrycodes=vn&q=${encodeURIComponent(searchQuery.trim())}`;
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) return;
      const rows = (await res.json()) as NominatimItem[];
      if (rows.length > 0) {
        selectSuggestion(rows[0]);
      } else {
        toast.warning("Không tìm thấy địa chỉ. Hãy thử gõ ngắn hơn hoặc bấm trực tiếp lên bản đồ.");
      }
    } catch {
      toast.error("Không kết nối được dịch vụ định vị.");
    } finally {
      setSearching(false);
    }
  }

  function handleUseGps() {
    if (!("geolocation" in navigator)) {
      toast.error("Trình duyệt không hỗ trợ định vị GPS.");
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        let province = value.province;
        let address = `Tọa độ GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
        try {
          const rev = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&accept-language=vi&lat=${lat}&lon=${lng}`,
          );
          if (rev.ok) {
            const data = (await rev.json()) as NominatimItem;
            if (data.display_name) {
              address = data.display_name;
              province = guessProvince(data, province);
            }
          }
        } catch {
          // Keep GPS coordinates fallback
        }
        onChange({
          lat,
          lng,
          province,
          address,
          distanceKm: calculateHaversineKm(lat, lng),
        });
        setSearchQuery(address);
        setShowSuggest(false);
        setLocatingGps(false);
        toast.success(`Đã lấy vị trí GPS tại ${province}!`);
      },
      () => {
        setLocatingGps(false);
        toast.error("Chưa được cấp quyền vị trí hoặc không xác định được GPS.");
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  return (
    <div className="space-y-3">
      {/* Search with Autocomplete + GPS button */}
      <div className="relative">
        <div className="flex flex-wrap gap-2 sm:flex-nowrap">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => suggestions.length > 0 && setShowSuggest(true)}
              onChange={(e) => {
                const next = e.target.value;
                setSearchQuery(next);
                if (next.trim().length < 3) {
                  setSuggestions([]);
                  setShowSuggest(false);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleManualSearch();
                } else if (e.key === "Escape") {
                  setShowSuggest(false);
                }
              }}
              placeholder="Gõ tên đường, quận, tỉnh/thành để gợi ý tự động..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pr-8 pl-9 text-xs text-[#0F172A] outline-none focus:border-[#E11D48] focus:bg-white"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Xóa từ khóa tìm địa chỉ"
                onClick={() => {
                  setSearchQuery("");
                  setSuggestions([]);
                  setShowSuggest(false);
                }}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            disabled={searching}
            onClick={() => void handleManualSearch()}
            className="h-10 rounded-xl bg-slate-900 px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#E11D48] disabled:opacity-50"
          >
            {searching ? "Đang tìm..." : "Tìm"}
          </button>
          <button
            type="button"
            disabled={locatingGps}
            onClick={handleUseGps}
            title="Dùng vị trí GPS hiện tại của bạn"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-[#E11D48] transition-colors hover:bg-rose-100 disabled:opacity-50"
          >
            <LocateFixed className={`h-3.5 w-3.5 ${locatingGps ? "animate-pulse" : ""}`} />
            <span className="whitespace-nowrap">{locatingGps ? "Đang dò..." : "GPS"}</span>
          </button>
        </div>

        {/* Autocomplete dropdown */}
        {showSuggest && suggestions.length > 0 && (
          <ul className="absolute right-0 left-0 z-[500] mt-1.5 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
            {suggestions.map((item) => (
              <li key={item.place_id}>
                <button
                  type="button"
                  onClick={() => selectSuggestion(item)}
                  className="flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-[#0F172A] transition-colors hover:bg-rose-50 hover:text-[#E11D48]"
                >
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E11D48]" />
                  <span className="line-clamp-2">{item.display_name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Quick province pills */}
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
            className={`rounded-full border px-2.5 py-1 text-[10.5px] font-semibold transition-all ${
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
      <div className="relative overflow-hidden rounded-xl border border-[#E2E8F0] bg-slate-100">
        <div
          ref={containerRef}
          className="z-0 h-[280px] w-full"
        />
        <div className="pointer-events-none absolute right-2.5 bottom-2.5 z-[400] flex items-center gap-2 rounded-lg bg-white/95 px-2.5 py-1 text-[10px] font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200">
          <span className="inline-flex items-center gap-1">
            <i className="h-2.5 w-2.5 rounded-full bg-[#0F172A]" /> Kho Thủ Đức
          </span>
          <span className="inline-flex items-center gap-1">
            <i className="h-2.5 w-2.5 rounded-full bg-[#E11D48]" /> Điểm nhận
          </span>
        </div>
      </div>

      <p className="text-[11px] text-[#475569]">
        Bấm hoặc kéo ghim đỏ trên bản đồ để chỉnh vị trí chính xác ({value.lat.toFixed(4)},{" "}
        {value.lng.toFixed(4)}) — tuyến đường và phí ship tự cập nhật tức thì.
      </p>
    </div>
  );
}
