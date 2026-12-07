import { ApiError } from "./api";

export function describeError(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return "Your session has expired. Please log in again.";
    if (error.status === 403) return "Your account is not allowed to do this.";
    return error.message; // Django's own message, e.g. "These dates are not available."
  }
  return fallback;
}