export interface CookieOptions {
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: "strict" | "lax" | "none";
  path?: string;
  maxAge?: number;
  domain?: string;
}

export const REFRESH_TOKEN_COOKIE_NAME = "refreshToken";

export const defaultCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/",
  maxAge: 7 * 24 * 60 * 60,
};

export function buildCookieHeader(
  name: string,
  value: string,
  options: CookieOptions = {},
): string {
  const merged = { ...defaultCookieOptions, ...options };
  let cookieString = `${name}=${value}`;

  if (merged.httpOnly) cookieString += "; HttpOnly";
  if (merged.secure) cookieString += "; Secure";
  if (merged.sameSite) cookieString += `; SameSite=${merged.sameSite}`;
  if (merged.path) cookieString += `; Path=${merged.path}`;
  if (merged.maxAge !== undefined) cookieString += `; Max-Age=${merged.maxAge}`;
  if (merged.domain) cookieString += `; Domain=${merged.domain}`;

  return cookieString;
}

export function parseCookies(
  cookieHeader: string | undefined,
): Record<string, string> {
  if (!cookieHeader) return {};

  return cookieHeader.split(";").reduce(
    (cookies, cookie) => {
      const [name, ...rest] = cookie.trim().split("=");
      if (name && rest.length > 0) {
        cookies[name] = rest.join("=");
      }
      return cookies;
    },
    {} as Record<string, string>,
  );
}
