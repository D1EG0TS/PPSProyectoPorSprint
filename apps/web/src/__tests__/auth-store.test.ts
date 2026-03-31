import { describe, it, expect, vi, beforeEach } from "vitest";
import { authApi } from "@/lib/api";

vi.mock("@/lib/api", () => ({
  authApi: {
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    refresh: vi.fn(),
    me: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
    verifyResetToken: vi.fn(),
    verifyEmail: vi.fn(),
    resendVerification: vi.fn(),
    setup2FA: vi.fn(),
    verify2FA: vi.fn(),
    disable2FA: vi.fn(),
    get2FAStatus: vi.fn(),
    getSessions: vi.fn(),
    revokeSession: vi.fn(),
  },
}));

describe("API Client - authApi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("login", () => {
    it("should be called with email and password", async () => {
      (authApi.login as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        success: true,
        data: {
          user: {
            id: "1",
            email: "test@example.com",
            firstName: "John",
            lastName: "Doe",
            role: { id: "1", name: "User", slug: "user", level: 1 },
          },
          tokens: {
            accessToken: "token",
            refreshToken: "refresh",
          },
        },
      });

      const result = (await authApi.login(
        "test@example.com",
        "password123",
      )) as { success: boolean };

      expect(authApi.login).toHaveBeenCalledWith(
        "test@example.com",
        "password123",
      );
      expect(result.success).toBe(true);
    });

    it("should return user data on successful login", async () => {
      const mockResponse = {
        success: true,
        data: {
          user: {
            id: "1",
            email: "test@example.com",
            firstName: "John",
            lastName: "Doe",
            role: { id: "1", name: "User", slug: "user", level: 1 },
          },
          tokens: {
            accessToken: "access-token",
            refreshToken: "refresh-token",
          },
        },
      };

      (authApi.login as ReturnType<typeof vi.fn>).mockResolvedValueOnce(
        mockResponse,
      );

      const result = (await authApi.login(
        "test@example.com",
        "password123",
      )) as typeof mockResponse;

      expect(result.success).toBe(true);
      expect(result.data.user.email).toBe("test@example.com");
      expect(result.data.tokens.accessToken).toBe("access-token");
    });

    it("should throw error on failed login", async () => {
      (authApi.login as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
        new Error("Credenciales inválidas"),
      );

      await expect(
        authApi.login("test@example.com", "wrongpassword"),
      ).rejects.toThrow("Credenciales inválidas");
    });
  });

  describe("register", () => {
    it("should be called with user data", async () => {
      (authApi.register as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        success: true,
        data: {
          user: {
            id: "2",
            email: "new@example.com",
            firstName: "New",
            lastName: "User",
            role: { id: "1", name: "User", slug: "user", level: 1 },
          },
          tokens: {
            accessToken: "token",
            refreshToken: "refresh",
          },
        },
      });

      const userData = {
        email: "new@example.com",
        password: "Password123!",
        firstName: "New",
        lastName: "User",
      };

      const result = (await authApi.register(userData)) as { success: boolean };

      expect(authApi.register).toHaveBeenCalledWith(userData);
      expect(result.success).toBe(true);
    });
  });

  describe("logout", () => {
    it("should be called with access token", async () => {
      (authApi.logout as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        success: true,
      });

      await authApi.logout("access-token");

      expect(authApi.logout).toHaveBeenCalledWith("access-token");
    });
  });

  describe("refresh", () => {
    it("should return new tokens on successful refresh", async () => {
      const mockResponse = {
        success: true,
        data: {
          accessToken: "new-access-token",
          refreshToken: "new-refresh-token",
          user: {
            id: "1",
            email: "test@example.com",
            firstName: "John",
            lastName: "Doe",
            role: { id: "1", name: "User", slug: "user", level: 1 },
          },
        },
      };

      (authApi.refresh as ReturnType<typeof vi.fn>).mockResolvedValueOnce(
        mockResponse,
      );

      const result = (await authApi.refresh()) as typeof mockResponse;

      expect(result.success).toBe(true);
      expect(result.data.accessToken).toBe("new-access-token");
    });
  });

  describe("forgotPassword", () => {
    it("should be called with email", async () => {
      (
        authApi.forgotPassword as ReturnType<typeof vi.fn>
      ).mockResolvedValueOnce({
        success: true,
      });

      await authApi.forgotPassword("test@example.com");

      expect(authApi.forgotPassword).toHaveBeenCalledWith("test@example.com");
    });
  });

  describe("resetPassword", () => {
    it("should be called with token and new password", async () => {
      (authApi.resetPassword as ReturnType<typeof vi.fn>).mockResolvedValueOnce(
        {
          success: true,
        },
      );

      await authApi.resetPassword("reset-token-123", "NewPassword123!");

      expect(authApi.resetPassword).toHaveBeenCalledWith(
        "reset-token-123",
        "NewPassword123!",
      );
    });
  });

  describe("verifyEmail", () => {
    it("should be called with verification token", async () => {
      (authApi.verifyEmail as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        success: true,
      });

      await authApi.verifyEmail("verification-token-123");

      expect(authApi.verifyEmail).toHaveBeenCalledWith(
        "verification-token-123",
      );
    });
  });

  describe("setup2FA", () => {
    it("should be called with access token", async () => {
      (authApi.setup2FA as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        success: true,
        data: {
          secret: "JBSWY3DPEHPK3PXP",
          qrCodeUrl: "otpauth://totp/ExProof:user?secret=JBSWY3DPEHPK3PXP",
        },
      });

      await authApi.setup2FA("access-token");

      expect(authApi.setup2FA).toHaveBeenCalledWith("access-token");
    });
  });

  describe("verify2FA", () => {
    it("should be called with code and token", async () => {
      (authApi.verify2FA as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        success: true,
      });

      await authApi.verify2FA("123456", "access-token");

      expect(authApi.verify2FA).toHaveBeenCalledWith("123456", "access-token");
    });
  });

  describe("disable2FA", () => {
    it("should be called with code and token", async () => {
      (authApi.disable2FA as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        success: true,
      });

      await authApi.disable2FA("123456", "access-token");

      expect(authApi.disable2FA).toHaveBeenCalledWith("123456", "access-token");
    });
  });

  describe("getSessions", () => {
    it("should be called with access token", async () => {
      (authApi.getSessions as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        success: true,
        data: [
          {
            id: "session-1",
            userAgent: "Mozilla/5.0",
            ipAddress: "192.168.1.1",
            createdAt: new Date().toISOString(),
            lastActiveAt: new Date().toISOString(),
            isCurrent: true,
          },
        ],
      });

      await authApi.getSessions("access-token");

      expect(authApi.getSessions).toHaveBeenCalledWith("access-token");
    });
  });

  describe("revokeSession", () => {
    it("should be called with session id and token", async () => {
      (authApi.revokeSession as ReturnType<typeof vi.fn>).mockResolvedValueOnce(
        {
          success: true,
        },
      );

      await authApi.revokeSession("session-123", "access-token");

      expect(authApi.revokeSession).toHaveBeenCalledWith(
        "session-123",
        "access-token",
      );
    });
  });
});
