import * as jose from "jose";

const isProduction = process.env.NODE_ENV === "production";

if (isProduction && !process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET environment variable is required in production");
}

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "development-secret-do-not-use-in-production",
);

const ACCESS_TOKEN_EXPIRES = process.env.JWT_ACCESS_EXPIRES || "15m";
const REFRESH_TOKEN_EXPIRES = process.env.JWT_REFRESH_EXPIRES || "7d";
export const TEMP_TOKEN_EXPIRES = "5m";

export interface TokenPayload {
  sub: string;
  email: string;
  roleId: string;
  roleLevel: number;
  roleSlug: string;
  permissions: string[];
  type: "access" | "refresh" | "temp";
}

export type UserTokenPayload = Omit<TokenPayload, "type">;

export function buildUserTokenPayload(user: {
  id: string;
  email: string;
  roleId: string;
  role: {
    level: number;
    slug: string;
    permissions: Array<{ permission: { module: string; action: string } }>;
  };
}): UserTokenPayload {
  return {
    sub: user.id,
    email: user.email,
    roleId: user.roleId,
    roleLevel: user.role.level,
    roleSlug: user.role.slug,
    permissions: user.role.permissions.map(
      (rp) => `${rp.permission.module}:${rp.permission.action}`,
    ),
  };
}

export async function generateAccessToken(
  payload: Omit<TokenPayload, "type">,
): Promise<string> {
  return new jose.SignJWT({ ...payload, type: "access" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(ACCESS_TOKEN_EXPIRES)
    .sign(JWT_SECRET);
}

export async function generateRefreshToken(
  payload: Omit<TokenPayload, "type">,
): Promise<string> {
  return new jose.SignJWT({ ...payload, type: "refresh" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(REFRESH_TOKEN_EXPIRES)
    .sign(JWT_SECRET);
}

export async function verifyToken(token: string): Promise<TokenPayload> {
  try {
    const { payload } = await jose.jwtVerify(token, JWT_SECRET);
    return payload as unknown as TokenPayload;
  } catch {
    throw new Error("Token inválido o expirado");
  }
}

export function getAccessTokenExpiry(): number {
  switch (ACCESS_TOKEN_EXPIRES) {
    case "15m":
      return 15 * 60;
    case "30m":
      return 30 * 60;
    case "1h":
      return 60 * 60;
    default:
      return 15 * 60;
  }
}

export async function generateTempToken(
  payload: Omit<TokenPayload, "type">,
): Promise<string> {
  return new jose.SignJWT({ ...payload, type: "temp" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(TEMP_TOKEN_EXPIRES)
    .sign(JWT_SECRET);
}

export function getTempTokenExpiry(): number {
  return 5 * 60;
}
