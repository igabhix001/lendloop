import { ConvexError } from "convex/values";

export type AppErrorCode =
  | "UNAUTHENTICATED"
  | "PROFILE_NOT_INITIALIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "VALIDATION_ERROR"
  | "INTERNAL_ERROR";

export function appError(code: AppErrorCode, message: string, field?: string): ConvexError<{
  code: AppErrorCode;
  message: string;
  field?: string;
}> {
  return new ConvexError(field ? { code, message, field } : { code, message });
}
