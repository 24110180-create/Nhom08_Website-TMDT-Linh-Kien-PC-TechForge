import { apiSuccess } from "@/lib/api-response";

export async function GET(request: Request) {
  return apiSuccess({
    status: "ok",
    service: "Nhom08_Website-TMDT-Linh-Kien-PC-TechForge",
    method: request.method,
    timestamp: new Date().toISOString(),
  });
}
