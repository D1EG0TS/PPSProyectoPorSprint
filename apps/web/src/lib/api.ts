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
  getPermissions: (id: string, token: string) =>
    api.get(`/users/${id}/permissions`, token),
  updatePermissions: (id: string, permissionIds: string[], token: string) =>
    api.put(`/users/${id}/permissions`, { permissionIds }, token),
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

export const inventoryApi = {
  list: (params?: Record<string, string>, token?: string) => {
    const query = params ? `?${new URLSearchParams(params)}` : "";
    return api.get(`/inventory/items${query}`, token);
  },
  get: (id: string, token: string) => api.get(`/inventory/items/${id}`, token),
  create: (data: unknown, token: string) =>
    api.post("/inventory/items", data, token),
  update: (id: string, data: unknown, token: string) =>
    api.put(`/inventory/items/${id}`, data, token),
  delete: (id: string, token: string) =>
    api.delete(`/inventory/items/${id}`, token),
  listMovements: (params?: Record<string, string>, token?: string) => {
    const query = params ? `?${new URLSearchParams(params)}` : "";
    return api.get(`/inventory/movements${query}`, token);
  },
  createMovement: (data: unknown, token: string) =>
    api.post("/inventory/movements", data, token),
  getCategories: (token?: string) => api.get("/inventory/categories", token),
  getWarehouses: (token?: string) => api.get("/inventory/warehouses", token),
  getStats: (token?: string) => api.get("/inventory/stats", token),
  uploadFile: async (
    itemId: string,
    file: File,
    type: string,
    documentType?: string,
    token?: string,
  ) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", type);
    if (documentType) formData.append("documentType", documentType);

    const response = await fetch(
      `${API_URL}/inventory/items/${itemId}/upload`,
      {
        method: "POST",
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
        },
        body: formData,
        credentials: "include",
      },
    );

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || "Error uploading file");
    }
    return data;
  },
  deleteFile: (itemId: string, filename: string, token: string) =>
    api.delete(
      `/inventory/items/${itemId}/files/${encodeURIComponent(filename)}`,
      token,
    ),
  setPrimaryImage: (itemId: string, imageUrl: string, token: string) =>
    api.put(`/inventory/items/${itemId}/primary-image`, { imageUrl }, token),
  getQRCode: (itemId: string, token: string) =>
    api.get(`/inventory/items/${itemId}/qr`, token),
  getDeletedItems: (
    token: string,
    query?: { page?: number; limit?: number; type?: string; search?: string },
  ) => {
    const params = new URLSearchParams();
    if (query?.page) params.set("page", query.page.toString());
    if (query?.limit) params.set("limit", query.limit.toString());
    if (query?.type) params.set("type", query.type);
    if (query?.search) params.set("search", query.search);
    const qs = params.toString();
    return api.get(`/inventory/items-deleted${qs ? `?${qs}` : ""}`, token);
  },
  restoreItem: (itemId: string, token: string) =>
    api.post(`/inventory/items/${itemId}/restore`, {}, token),
  getItemAuditLog: (
    itemId: string,
    token: string,
    query?: { page?: number; limit?: number },
  ) => {
    const params = new URLSearchParams();
    if (query?.page) params.set("page", query.page.toString());
    if (query?.limit) params.set("limit", query.limit.toString());
    const qs = params.toString();
    return api.get(
      `/inventory/items/${itemId}/audit-log${qs ? `?${qs}` : ""}`,
      token,
    );
  },
};
