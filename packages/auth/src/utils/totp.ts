import { generateSecret, generate, verify, generateURI } from "otplib";

const TOTP_ISSUER = process.env.TOTP_ISSUER || "ExProof";

export interface TwoFactorSetup {
  secret: string;
  otpauthUrl: string;
}

export function createTwoFactorSecret(): string {
  return generateSecret();
}

export function createOtpAuthUrl(secret: string, email: string): string {
  return generateURI({ secret, issuer: TOTP_ISSUER, label: email });
}

export async function validateTwoFactorCode(
  secret: string,
  code: string,
): Promise<boolean> {
  try {
    const result = await verify({ secret, token: code });
    return result.valid;
  } catch {
    return false;
  }
}

export async function generateTotpToken(secret: string): Promise<string> {
  return generate({ secret });
}
