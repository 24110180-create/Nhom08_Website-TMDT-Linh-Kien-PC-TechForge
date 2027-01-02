import { NextResponse } from "next/server";

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR";

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  code?: ApiErrorCode | string;
  details?: unknown;
}

export function apiSuccess<T>(data: T, status = 200): NextResponse<ApiResponse<T>> {
  return NextResponse.json(
    {
      success: true,
      data,
    },
    { status },
  );
}

export function apiError(
  code: ApiErrorCode | string,
  message: string,
  status = 400,
  details?: unknown,
): NextResponse<ApiResponse<never>> {
  return NextResponse.json(
    {
      success: false,
      error: message,
      code,
      ...(details !== undefined ? { details } : {}),
    },
    { status },
  );
}

export function apiValidationError(
  message: string,
  details?: unknown,
  status = 400,
): NextResponse<ApiResponse<never>> {
  return apiError("VALIDATION_ERROR", message, status, details);
}

export function apiUnauthorized(
  message = "Bạn cần đăng nhập để thực hiện thao tác này.",
): NextResponse<ApiResponse<never>> {
  return apiError("UNAUTHORIZED", message, 401);
}

export function apiForbidden(
  message = "Bạn không có quyền truy cập tài nguyên này.",
): NextResponse<ApiResponse<never>> {
  return apiError("FORBIDDEN", message, 403);
}

export function apiNotFound(
  message = "Không tìm thấy tài nguyên yêu cầu.",
): NextResponse<ApiResponse<never>> {
  return apiError("NOT_FOUND", message, 404);
}

export function apiConflict(
  message: string,
  details?: unknown,
): NextResponse<ApiResponse<never>> {
  return apiError("CONFLICT", message, 409, details);
}

export function apiRateLimited(
  message = "Quá nhiều yêu cầu. Vui lòng thử lại sau ít phút.",
): NextResponse<ApiResponse<never>> {
  return apiError("RATE_LIMITED", message, 429);
}

export function apiServerError(
  message = "Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.",
): NextResponse<ApiResponse<never>> {
  return apiError("INTERNAL_ERROR", message, 500);
}
