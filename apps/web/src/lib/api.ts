const API_URL = "/api";

interface RequestOptions extends RequestInit {
  token?: string;
  credentials?: RequestCredentials;
}

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  private async request<T>(
    endpoint: string,
    options: RequestOptions = {},
  ): Promise<T> {
    const { token, credentials = "include", ...fetchOptions } = options;

    // DEBUG: Log request details
    console.log(`[API DEBUG] ${options.method || "GET"} ${endpoint}`);
    console.log("[API DEBUG] Current cookies:", document.cookie);

    const headers: HeadersInit = {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    };

    if (token) {
      (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...fetchOptions,
      headers,
      credentials,
    });

    // DEBUG: Log response details
    console.log(`[API DEBUG] Response status: ${response.status}`);
    console.log(
      "[API DEBUG] Response Set-Cookie header:",
      response.headers.get("set-cookie"),
    );

    const data = await response.json();

    // DEBUG: Log response data (redacted for security)
    console.log("[API DEBUG] Response success:", data.success);

    if (!response.ok) {
      console.log("[API DEBUG] Response error:", data.error);
      throw new Error(data.error?.message || "Request failed");
    }

    return data;
  }

  async get<T>(endpoint: string, token?: string): Promise<T> {
    return this.request<T>(endpoint, { method: "GET", token });
  }

  async post<T>(endpoint: string, body: unknown, token?: string): Promise<T> {
    return this.request<T>(endpoint, {
      method: "POST",
      body: JSON.stringify(body),
      token,
    });
  }

  async put<T>(endpoint: string, body: unknown, token?: string): Promise<T> {
    return this.request<T>(endpoint, {
      method: "PUT",
      body: JSON.stringify(body),
      token,
    });
  }

  async delete<T>(endpoint: string, token?: string): Promise<T> {
    return this.request<T>(endpoint, { method: "DELETE", token });
  }
}

export const api = new ApiClient(API_URL);

export const authApi = {
  login: (email: string, password: string) =>
    api.post("/auth/login", { email, password }),
  register: (data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  }) => api.post("/auth/register", data),
  logout: (token?: string) => api.post("/auth/logout", {}, token),
  refresh: () => api.post("/auth/refresh", {}),
  me: (token: string) => api.get("/auth/me", token),
  forgotPassword: (email: string) =>
    api.post("/auth/password-reset/request", { email }),
  resetPassword: (token: string, password: string) =>
    api.post("/auth/password-reset/confirm", { token, password }),
  verifyResetToken: (token: string) =>
    api.post("/auth/password-reset/verify", { token }),
  verifyEmail: (token: string) => api.post("/auth/email/verify", { token }),
  resendVerification: (email: string) =>
    api.post("/auth/email/resend", { email }),
  setup2FA: (token: string) => api.post("/auth/2fa/setup", {}, token),
  verify2FA: (code: string, token: string) =>
    api.post("/auth/2fa/verify", { code }, token),
  disable2FA: (code: string, token: string) =>
    api.post("/auth/2fa/disable", { code }, token),
  get2FAStatus: (token: string) => api.get("/auth/2fa/status", token),
  getSessions: (token: string) => api.get("/auth/sessions", token),
  revokeSession: (sessionId: string, token: string) =>
    api.delete(`/auth/sessions/${sessionId}`, token),
};

export const usersApi = {
  list: (params?: Record<string, string>, token?: string) => {
    const query = params ? `?${new URLSearchParams(params)}` : "";
    return api.get(`/users${query}`, token);
  },
  get: (id: string, token: string) => api.get(`/users/${id}`, token),
  create: (data: unknown, token: string) => api.post("/users", data, token),
  update: (id: string, data: unknown, token: string) =>
    api.put(`/users/${id}`, data, token),
  delete: (id: string, token: string) => api.delete(`/users/${id}`, token),
};

export const auditApi = {
  list: (params?: Record<string, string>, token?: string) => {
    const query = params ? `?${new URLSearchParams(params)}` : "";
    return api.get(`/audit${query}`, token);
  },
  get: (id: string, token: string) => api.get(`/audit/${id}`, token),
};
