import type { NextRequest } from "next/server";
import { apiSuccess, apiValidationError } from "@/lib/api-response";
import { calculateHaversineKm } from "@/lib/security";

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
    town?: string;
    suburb?: string;
  };
}

/** Bảng tọa độ trung tâm các tỉnh/thành phổ biến để fallback offline khi Nominatim chậm/chặn */
const VN_PROVINCE_CENTROIDS: Array<{ name: string; lat: number; lng: number }> = [
  { name: "TP. Hồ Chí Minh", lat: 10.7769, lng: 106.7009 },
  { name: "Bình Dương", lat: 10.9805, lng: 106.6519 },
  { name: "Đồng Nai", lat: 10.9574, lng: 106.8427 },
  { name: "Bà Rịa - Vũng Tàu", lat: 10.4114, lng: 107.1362 },
  { name: "Tây Ninh", lat: 11.3352, lng: 106.1099 },
  { name: "Bình Phước", lat: 11.7512, lng: 106.7235 },
  { name: "Long An", lat: 10.5359, lng: 106.4137 },
  { name: "Tiền Giang", lat: 10.3596, lng: 106.3600 },
  { name: "Bến Tre", lat: 10.2434, lng: 106.3756 },
  { name: "Vĩnh Long", lat: 10.2537, lng: 105.9722 },
  { name: "Trà Vinh", lat: 9.9347, lng: 106.3453 },
  { name: "Đồng Tháp", lat: 10.4938, lng: 105.6882 },
  { name: "An Giang", lat: 10.3864, lng: 105.4352 },
  { name: "Cần Thơ", lat: 10.0452, lng: 105.7469 },
  { name: "Hậu Giang", lat: 9.7845, lng: 105.4701 },
  { name: "Sóc Trăng", lat: 9.6025, lng: 105.9739 },
  { name: "Kiên Giang", lat: 10.0125, lng: 105.0809 },
  { name: "Bạc Liêu", lat: 9.2941, lng: 105.7278 },
  { name: "Cà Mau", lat: 9.1769, lng: 105.1524 },
  { name: "Lâm Đồng", lat: 11.9404, lng: 108.4583 },
  { name: "Đắk Lắk", lat: 12.6667, lng: 108.0500 },
  { name: "Gia Lai", lat: 13.9833, lng: 108.0000 },
  { name: "Khánh Hòa", lat: 12.2388, lng: 109.1967 },
  { name: "Bình Thuận", lat: 10.9289, lng: 108.1021 },
  { name: "Ninh Thuận", lat: 11.5643, lng: 108.9886 },
  { name: "Phú Yên", lat: 13.0955, lng: 109.2961 },
  { name: "Bình Định", lat: 13.7820, lng: 109.2197 },
  { name: "Quảng Ngãi", lat: 15.1214, lng: 108.8044 },
  { name: "Quảng Nam", lat: 15.5394, lng: 108.0191 },
  { name: "Đà Nẵng", lat: 16.0544, lng: 108.2022 },
  { name: "Thừa Thiên Huế", lat: 16.4637, lng: 107.5909 },
  { name: "Quảng Bình", lat: 17.4689, lng: 106.6223 },
  { name: "Nghệ An", lat: 18.6796, lng: 105.6813 },
  { name: "Thanh Hóa", lat: 19.8067, lng: 105.7852 },
  { name: "Ninh Bình", lat: 20.2506, lng: 105.9745 },
  { name: "Nam Định", lat: 20.4388, lng: 106.1621 },
  { name: "Hải Phòng", lat: 20.8449, lng: 106.6881 },
  { name: "Quảng Ninh", lat: 20.9505, lng: 107.0734 },
  { name: "Bắc Ninh", lat: 21.1861, lng: 106.0763 },
  { name: "Hà Nội", lat: 21.0285, lng: 105.8542 },
  { name: "Thái Nguyên", lat: 21.5942, lng: 105.8482 },
  { name: "Lào Cai", lat: 22.4856, lng: 103.9707 },
];

function findNearestProvince(lat: number, lng: number): string {
  let best = VN_PROVINCE_CENTROIDS[0];
  let bestDist = Infinity;
  for (const p of VN_PROVINCE_CENTROIDS) {
    const d = calculateHaversineKm(lat, lng, p.lat, p.lng);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best.name;
}

function extractProvince(item: NominatimItem, lat: number, lng: number): string {
  const raw = item.address?.province || item.address?.state || item.address?.city;
  if (raw) {
    return raw
      .replace(/^Thành phố\s+/i, "TP. ")
      .replace(/^Tỉnh\s+/i, "")
      .trim();
  }
  return findNearestProvince(lat, lng);
}

const NOMINATIM_HEADERS = {
  Accept: "application/json",
  "User-Agent": "TechForgePC-ECommerce/1.0 (https://techforgepc.vn; contact@techforgepc.vn)",
};

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const q = sp.get("q")?.trim() ?? "";
  const latRaw = sp.get("lat");
  const lngRaw = sp.get("lng");

  // Reverse geocode (GPS / drag pin)
  if (latRaw !== null && lngRaw !== null) {
    const lat = Number(latRaw);
    const lng = Number(lngRaw);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return apiValidationError("Tọa độ GPS không hợp lệ.", undefined, 400);
    }

    const fallbackProvince = findNearestProvince(lat, lng);
    try {
      const ctrl = new AbortController();
      const timeout = setTimeout(() => ctrl.abort(), 5000);
      const url = `https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&accept-language=vi&lat=${lat}&lon=${lng}`;
      const res = await fetch(url, {
        headers: NOMINATIM_HEADERS,
        signal: ctrl.signal,
        next: { revalidate: 300 },
      });
      clearTimeout(timeout);

      if (res.ok) {
        const data = (await res.json()) as NominatimItem;
        if (data.display_name) {
          return apiSuccess({
            province: extractProvince(data, lat, lng),
            address: data.display_name,
            source: "nominatim",
          });
        }
      }
    } catch {
      // Fall through to offline centroid lookup
    }

    return apiSuccess({
      province: fallbackProvince,
      address: `Khu vực ${fallbackProvince}`,
      source: "offline-centroid",
    });
  }

  // Forward search autocomplete
  if (q.length < 2) {
    return apiSuccess({ results: [] });
  }

  try {
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 5000);
    const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&accept-language=vi&limit=5&countrycodes=vn&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, {
      headers: NOMINATIM_HEADERS,
      signal: ctrl.signal,
    });
    clearTimeout(timeout);

    if (res.ok) {
      const rows = (await res.json()) as NominatimItem[];
      return apiSuccess({
        results: rows.map((r) => {
          const lat = Number(r.lat);
          const lng = Number(r.lon);
          return {
            id: String(r.place_id),
            lat,
            lng,
            displayName: r.display_name,
            province: extractProvince(r, lat, lng),
          };
        }),
      });
    }
  } catch {
    // Fall through to local province match
  }

  const lower = q.toLowerCase();
  const localMatches = VN_PROVINCE_CENTROIDS.filter((p) =>
    p.name.toLowerCase().includes(lower),
  ).slice(0, 5);

  return apiSuccess({
    results: localMatches.map((p) => ({
      id: `local-${p.name}`,
      lat: p.lat,
      lng: p.lng,
      displayName: `${p.name}, Việt Nam`,
      province: p.name,
    })),
  });
}
