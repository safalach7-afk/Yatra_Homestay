import type { Role } from "./types";

export type Claims = {
  exp: number;
  user_id?: string | number;
  username?: string;
  role?: Role;
};

/**
 * Reads the claims WITHOUT verifying the signature. That is fine here: the result
 * is only used to choose which page to show. Django verifies the token on every
 * API call, so a forged cookie can never read or change data.
 */

export function decodeJwt(token: string): Claims | null {
  try {
    const part = token.split(".")[1];
    const b64 = part
      .replace(/-/g, "+")
      .replace(/_/g, "/")
      .padEnd(Math.ceil(part.length / 4) * 4, "=");
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)) as Claims;
  } catch {
    return null;
  }
}