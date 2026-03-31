import { describe, it, expect } from "vitest";
import { z } from "zod";

describe("Login Schema Validation", () => {
  const loginSchema = z.object({
    email: z.string().email("Correo electrónico inválido"),
    password: z.string().min(1, "La contraseña es requerida"),
  });

  it("should validate correct login credentials", () => {
    const result = loginSchema.safeParse({
      email: "test@example.com",
      password: "password123",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe("test@example.com");
      expect(result.data.password).toBe("password123");
    }
  });

  it("should reject invalid email", () => {
    const result = loginSchema.safeParse({
      email: "invalid-email",
      password: "password123",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toContain("email");
    }
  });

  it("should reject empty password", () => {
    const result = loginSchema.safeParse({
      email: "test@example.com",
      password: "",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toContain("password");
    }
  });

  it("should reject missing fields", () => {
    const result = loginSchema.safeParse({});

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.length).toBeGreaterThanOrEqual(2);
    }
  });
});

describe("Register Schema Validation", () => {
  const registerSchema = z.object({
    email: z.string().email("Correo electrónico inválido"),
    password: z
      .string()
      .min(12, "La contraseña debe tener al menos 12 caracteres")
      .regex(/[A-Z]/, "Debe incluir al menos una mayúscula")
      .regex(/[a-z]/, "Debe incluir al menos una minúscula")
      .regex(/[0-9]/, "Debe incluir al menos un número")
      .regex(/[^A-Za-z0-9]/, "Debe incluir al menos un símbolo"),
    firstName: z.string().min(1, "El nombre es requerido").max(100),
    lastName: z.string().min(1, "El apellido es requerido").max(100),
  });

  it("should validate correct registration data", () => {
    const result = registerSchema.safeParse({
      email: "test@example.com",
      password: "Password123!",
      firstName: "John",
      lastName: "Doe",
    });

    expect(result.success).toBe(true);
  });

  it("should reject password without uppercase", () => {
    const result = registerSchema.safeParse({
      email: "test@example.com",
      password: "password123!",
      firstName: "John",
      lastName: "Doe",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const hasUppercaseError = result.error.issues.some(
        (issue) => issue.message === "Debe incluir al menos una mayúscula",
      );
      expect(hasUppercaseError).toBe(true);
    }
  });

  it("should reject password without lowercase", () => {
    const result = registerSchema.safeParse({
      email: "test@example.com",
      password: "PASSWORD123!",
      firstName: "John",
      lastName: "Doe",
    });

    expect(result.success).toBe(false);
  });

  it("should reject password without number", () => {
    const result = registerSchema.safeParse({
      email: "test@example.com",
      password: "Passwordabc!",
      firstName: "John",
      lastName: "Doe",
    });

    expect(result.success).toBe(false);
  });

  it("should reject password without special character", () => {
    const result = registerSchema.safeParse({
      email: "test@example.com",
      password: "Password1234",
      firstName: "John",
      lastName: "Doe",
    });

    expect(result.success).toBe(false);
  });

  it("should reject password shorter than 12 characters", () => {
    const result = registerSchema.safeParse({
      email: "test@example.com",
      password: "Pass123!",
      firstName: "John",
      lastName: "Doe",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const hasLengthError = result.error.issues.some(
        (issue) =>
          issue.message === "La contraseña debe tener al menos 12 caracteres",
      );
      expect(hasLengthError).toBe(true);
    }
  });

  it("should reject empty firstName", () => {
    const result = registerSchema.safeParse({
      email: "test@example.com",
      password: "Password123!",
      firstName: "",
      lastName: "Doe",
    });

    expect(result.success).toBe(false);
  });

  it("should reject empty lastName", () => {
    const result = registerSchema.safeParse({
      email: "test@example.com",
      password: "Password123!",
      firstName: "John",
      lastName: "",
    });

    expect(result.success).toBe(false);
  });
});

describe("Password Reset Schema Validation", () => {
  const requestResetSchema = z.object({
    email: z.string().email("Correo electrónico inválido"),
  });

  const confirmResetSchema = z.object({
    token: z.string().min(1, "Token requerido"),
    password: z
      .string()
      .min(12, "La contraseña debe tener al menos 12 caracteres")
      .regex(/[A-Z]/, "Debe incluir al menos una mayúscula")
      .regex(/[a-z]/, "Debe incluir al menos una minúscula")
      .regex(/[0-9]/, "Debe incluir al menos un número")
      .regex(/[^A-Za-z0-9]/, "Debe incluir al menos un símbolo"),
  });

  it("should validate correct password reset request", () => {
    const result = requestResetSchema.safeParse({
      email: "test@example.com",
    });

    expect(result.success).toBe(true);
  });

  it("should reject invalid email for password reset", () => {
    const result = requestResetSchema.safeParse({
      email: "invalid",
    });

    expect(result.success).toBe(false);
  });

  it("should validate correct password reset confirmation", () => {
    const result = confirmResetSchema.safeParse({
      token: "valid-token-123",
      password: "NewPassword123!",
    });

    expect(result.success).toBe(true);
  });

  it("should reject confirmation without token", () => {
    const result = confirmResetSchema.safeParse({
      token: "",
      password: "NewPassword123!",
    });

    expect(result.success).toBe(false);
  });

  it("should reject confirmation with weak password", () => {
    const result = confirmResetSchema.safeParse({
      token: "valid-token-123",
      password: "weak",
    });

    expect(result.success).toBe(false);
  });
});

describe("Email Verification Schema", () => {
  const verifyEmailSchema = z.object({
    token: z.string().min(1, "Token requerido"),
  });

  it("should validate correct verification token", () => {
    const result = verifyEmailSchema.safeParse({
      token: "verification-token-123",
    });

    expect(result.success).toBe(true);
  });

  it("should reject empty token", () => {
    const result = verifyEmailSchema.safeParse({
      token: "",
    });

    expect(result.success).toBe(false);
  });
});

describe("2FA Schema Validation", () => {
  const verify2FASchema = z.object({
    code: z.string().length(6, "El código debe tener 6 dígitos"),
  });

  it("should validate correct 2FA code", () => {
    const result = verify2FASchema.safeParse({
      code: "123456",
    });

    expect(result.success).toBe(true);
  });

  it("should reject 2FA code with wrong length", () => {
    const result = verify2FASchema.safeParse({
      code: "12345",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe(
        "El código debe tener 6 dígitos",
      );
    }
  });

  it("should accept 6 character string (no numeric validation in schema)", () => {
    const result = verify2FASchema.safeParse({
      code: "abcdef",
    });

    expect(result.success).toBe(true);
  });
});
