import { apiServerError, apiSuccess } from "@/lib/api-response";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return apiSuccess({
      status: "ok",
      database: "mysql-connected",
      service: "Nhom08_Website-TMDT-Linh-Kien-PC-TechForge",
      timestamp: new Date().toISOString(),
    });
  } catch {
    return apiServerError("Không kết nối được tới MySQL. Kiểm tra MYSQL80 và DATABASE_URL trong .env.");
  }
}
