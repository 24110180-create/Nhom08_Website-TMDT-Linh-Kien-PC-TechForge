import { apiSuccess } from "@/lib/api-response";
import { clearAuthCookie } from "@/lib/auth";

export async function POST() {
  const response = apiSuccess({ loggedOut: true });
  clearAuthCookie(response);
  return response;
}
