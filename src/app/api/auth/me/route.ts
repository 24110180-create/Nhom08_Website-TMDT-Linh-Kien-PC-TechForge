import { apiSuccess } from "@/lib/api-response";
import { getAuthUser } from "@/lib/auth";

export async function GET(request: Request) {
  const user = getAuthUser(request);
  if (!user) {
    return apiSuccess({ user: null });
  }
  return apiSuccess({
    user: {
      id: user.sub,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    },
  });
}
