import { NextResponse } from "next/server";

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "INTERNAL_ERROR";

export interface ApiErrorPayload {
  code: ApiErrorCode | string;
  message: string;
  details?: unknown;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T | null;
  error: ApiErrorPayload | null;
}

export function apiSuccess<T>(data: T, status = 200): NextResponse<ApiResponse<T>> {
  return NextResponse.json(
    {
      success: true,
      data,
      error: null,
    },
    { status },
  );
}

export function apiError(
  code: ApiErrorCode | string,
  message: string,
  status = 400,
  details?: unknown,
): NextResponse<ApiResponse<null>> {
  const errorPayload: ApiErrorPayload =
    details !== undefined ? { code, message, details } : { code, message };

  return NextResponse.json(
    {
      success: false,
      data: null,
      error: errorPayload,
    },
    { status },
  );
}

export function apiValidationError(
  message: string,
  details?: unknown,
  status = 400,
): NextResponse<ApiResponse<null>> {
  return apiError("VALIDATION_ERROR", message, status, details);
}

export function apiUnauthorized(
  message = "Bạn cần đăng nhập để thực hiện thao tác này.",
): NextResponse<ApiResponse<null>> {
  return apiError("UNAUTHORIZED", message, 401);
}

export function apiForbidden(
  message = "Bạn không có quyền truy cập tài nguyên này.",
): NextResponse<ApiResponse<null>> {
  return apiError("FORBIDDEN", message, 403);
}

export function apiNotFound(
  message = "Không tìm thấy tài nguyên yêu cầu.",
): NextResponse<ApiResponse<null>> {
  return apiError("NOT_FOUND", message, 404);
}

export function apiConflict(
  message: string,
  details?: unknown,
): NextResponse<ApiResponse<null>> {
  return apiError("CONFLICT", message, 409, details);
}

export function apiServerError(
  message = "Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.",
): NextResponse<ApiResponse<null>> {
  return apiError("INTERNAL_ERROR", message, 500);
}
