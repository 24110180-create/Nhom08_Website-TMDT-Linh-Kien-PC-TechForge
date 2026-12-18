import { apiSuccess } from "@/lib/api-response";

export async function GET(request: Request) {
  return apiSuccess({
    status: "ok",
    service: "techforge-pc",
    method: request.method,
    timestamp: new Date().toISOString(),
  });
}
