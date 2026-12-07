export function homeFor(role?: string | null): string {
  if (role === "host") return "/host";
  if (role === "guest") return "/dashboard";
  return "/";
}