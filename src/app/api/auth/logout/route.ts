import { apiSuccess } from "@/lib/api-response";
import { AUTH_COOKIE_NAME } from "@/lib/auth";
import { enforceCsrfOrigin } from "@/lib/security";

export async function POST(request: Request) {
  const csrfError = await enforceCsrfOrigin(request);
  if (csrfError) return csrfError;

  const response = apiSuccess({ loggedOut: true });
  response.cookies.set(AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
