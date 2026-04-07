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

    const data = await response.json();

    if (!response.ok) {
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
  login2FA: (tempToken: string, code: string) =>
    api.post("/auth/login/2fa-verify", { tempToken, code }),
  register: (data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  }) => api.post("/auth/register", data),
  registerRequest: (data: {
    email: string;
    firstName: string;
    lastName: string;
  }) => api.post("/auth/register/request", data),
  registerVerify: (data: { email: string; code: string; password: string }) =>
    api.post("/auth/register/verify", data),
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
  getAvailableRoles: (token: string) => api.get("/users/roles", token),
  toggleStatus: (id: string, token: string) =>
    api.post(`/users/${id}/toggle-status`, {}, token),
};

export const rolesApi = {
  list: (params?: Record<string, string>, token?: string) => {
    const query = params ? `?${new URLSearchParams(params)}` : "";
    return api.get(`/roles${query}`, token);
  },
  get: (id: string, token: string) => api.get(`/roles/${id}`, token),
  update: (id: string, data: unknown, token: string) =>
    api.put(`/roles/${id}`, data, token),
};

export const permissionsApi = {
  list: (token?: string) => api.get("/permissions", token),
  listByModule: (token?: string) =>
    api.get("/permissions?includeModule=true", token),
};

export const auditApi = {
  list: (params?: Record<string, string>, token?: string) => {
    const query = params ? `?${new URLSearchParams(params)}` : "";
    return api.get(`/audit${query}`, token);
  },
  get: (id: string, token: string) => api.get(`/audit/${id}`, token),
};
