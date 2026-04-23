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
  getWarehouseStats: (token: string) =>
    api.get("/inventory/warehouse-stats", token),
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
  // Categories
  createCategory: (data: unknown, token: string) =>
    api.post("/inventory/categories", data, token),
  updateCategory: (id: string, data: unknown, token: string) =>
    api.put(`/inventory/categories/${id}`, data, token),
  deleteCategory: (id: string, token: string) =>
    api.delete(`/inventory/categories/${id}`, token),
  // Units
  getUnits: (token?: string) => api.get("/inventory/units", token),
  createUnit: (data: unknown, token: string) =>
    api.post("/inventory/units", data, token),
  updateUnit: (id: string, data: unknown, token: string) =>
    api.put(`/inventory/units/${id}`, data, token),
  deleteUnit: (id: string, token: string) =>
    api.delete(`/inventory/units/${id}`, token),
  // Warehouse Locations (Almacén)
  getLocations: (token?: string) =>
    api.get("/inventory/warehouse-locations", token),
  getLocation: (id: string, token: string) =>
    api.get(`/inventory/warehouse-locations/${id}`, token),
  createLocation: (data: unknown, token: string) =>
    api.post("/inventory/warehouse-locations", data, token),
  updateLocation: (id: string, data: unknown, token: string) =>
    api.put(`/inventory/warehouse-locations/${id}`, data, token),
  deleteLocation: (
    id: string,
    token: string,
    options?: { cascade?: boolean; confirm?: boolean },
  ) => {
    const params = new URLSearchParams();
    if (options?.cascade) params.set("cascade", "true");
    if (options?.confirm) params.set("confirm", "true");
    const query = params.toString() ? `?${params.toString()}` : "";
    return api.delete(`/inventory/warehouse-locations/${id}${query}`, token);
  },
  // Warehouse Aisles (Pasillos)
  getAisles: (params?: Record<string, string>, token?: string) => {
    const query = params ? `?${new URLSearchParams(params)}` : "";
    return api.get(`/inventory/warehouse-aisles${query}`, token);
  },
  createAisle: (data: unknown, token: string) =>
    api.post("/inventory/warehouse-aisles", data, token),
  updateAisle: (id: string, data: unknown, token: string) =>
    api.put(`/inventory/warehouse-aisles/${id}`, data, token),
  deleteAisle: (
    id: string,
    token: string,
    options?: { cascade?: boolean; confirm?: boolean },
  ) => {
    const params = new URLSearchParams();
    if (options?.cascade) params.set("cascade", "true");
    if (options?.confirm) params.set("confirm", "true");
    const query = params.toString() ? `?${params.toString()}` : "";
    return api.delete(`/inventory/warehouse-aisles/${id}${query}`, token);
  },
  // Warehouse Racks
  getRacks: (params?: Record<string, string>, token?: string) => {
    const query = params ? `?${new URLSearchParams(params)}` : "";
    return api.get(`/inventory/warehouse-racks${query}`, token);
  },
  createRack: (data: unknown, token: string) =>
    api.post("/inventory/warehouse-racks", data, token),
  updateRack: (id: string, data: unknown, token: string) =>
    api.put(`/inventory/warehouse-racks/${id}`, data, token),
  deleteRack: (
    id: string,
    token: string,
    options?: { cascade?: boolean; confirm?: boolean },
  ) => {
    const params = new URLSearchParams();
    if (options?.cascade) params.set("cascade", "true");
    if (options?.confirm) params.set("confirm", "true");
    const query = params.toString() ? `?${params.toString()}` : "";
    return api.delete(`/inventory/warehouse-racks/${id}${query}`, token);
  },
  // Warehouse Rows (Filas)
  getRows: (params?: Record<string, string>, token?: string) => {
    const query = params ? `?${new URLSearchParams(params)}` : "";
    return api.get(`/inventory/warehouse-rows${query}`, token);
  },
  createRow: (data: unknown, token: string) =>
    api.post("/inventory/warehouse-rows", data, token),
  updateRow: (id: string, data: unknown, token: string) =>
    api.put(`/inventory/warehouse-rows/${id}`, data, token),
  deleteRow: (
    id: string,
    token: string,
    options?: { cascade?: boolean; confirm?: boolean },
  ) => {
    const params = new URLSearchParams();
    if (options?.cascade) params.set("cascade", "true");
    if (options?.confirm) params.set("confirm", "true");
    const query = params.toString() ? `?${params.toString()}` : "";
    return api.delete(`/inventory/warehouse-rows/${id}${query}`, token);
  },
  // Warehouse Containers
  getContainers: (params?: Record<string, string>, token?: string) => {
    const query = params ? `?${new URLSearchParams(params)}` : "";
    return api.get(`/inventory/warehouse-containers${query}`, token);
  },
  getContainer: (id: string, token: string) =>
    api.get(`/inventory/warehouse-containers/${id}`, token),
  createContainer: (data: unknown, token: string) =>
    api.post("/inventory/warehouse-containers", data, token),
  updateContainer: (id: string, data: unknown, token: string) =>
    api.put(`/inventory/warehouse-containers/${id}`, data, token),
  deleteContainer: (id: string, token: string) =>
    api.delete(`/inventory/warehouse-containers/${id}`, token),
  // Item Location Stocks
  getItemStocks: (params?: Record<string, string>, token?: string) => {
    const query = params ? `?${new URLSearchParams(params)}` : "";
    return api.get(`/inventory/item-stocks${query}`, token);
  },
  addItemStock: (data: unknown, token: string) =>
    api.post("/inventory/item-stocks", data, token),
  updateItemStock: (id: string, data: unknown, token: string) =>
    api.put(`/inventory/item-stocks/${id}`, data, token),
  deleteItemStock: (id: string, token: string) =>
    api.delete(`/inventory/item-stocks/${id}`, token),
  transferItemStock: (data: unknown, token: string) =>
    api.post("/inventory/item-stocks/transfer", data, token),
  getItemLocations: (itemId: string, token: string) =>
    api.get(`/inventory/items/${itemId}/locations`, token),
  assignItemLocation: (itemId: string, data: unknown, token: string) =>
    api.post(`/inventory/items/${itemId}/locations`, data, token),
  updateItemLocation: (
    itemId: string,
    stockId: string,
    data: unknown,
    token: string,
  ) => api.put(`/inventory/items/${itemId}/locations/${stockId}`, data, token),
  removeItemLocation: (itemId: string, stockId: string, token: string) =>
    api.delete(`/inventory/items/${itemId}/locations/${stockId}`, token),
  getAllLocations: (token: string) =>
    api.get("/inventory/all-locations", token),
  getItemsWithoutLocation: (
    params: { page?: number; limit?: number; search?: string; type?: string },
    token: string,
  ) => {
    const query = new URLSearchParams();
    if (params.page) query.set("page", String(params.page));
    if (params.limit) query.set("limit", String(params.limit));
    if (params.search) query.set("search", params.search);
    if (params.type) query.set("type", params.type);
    const qs = query.toString();
    return api.get(
      `/inventory/items/without-location${qs ? `?${qs}` : ""}`,
      token,
    );
  },
  getItemsWithLocation: (token: string) => {
    return api.get("/inventory/item-stocks", token);
  },
  batchAssignLocation: (
    data: {
      itemIds: string[];
      aisleId?: string;
      rackId?: string;
      rowId?: string;
      containerId?: string;
      quantity?: number;
      isPrimary?: boolean;
    },
    token: string,
  ) => {
    return api.post("/inventory/items/batch-assign", data, token);
  },
};

export const fleetApi = {
  listVehicles: (params?: Record<string, string>, token?: string) => {
    const query = params ? `?${new URLSearchParams(params)}` : "";
    return api.get(`/fleet/vehicles${query}`, token);
  },
  getVehicle: (id: string, token: string) => api.get(`/fleet/vehicles/${id}`, token),
  createVehicle: (data: unknown, token: string) => api.post("/fleet/vehicles", data, token),
  updateVehicle: (id: string, data: unknown, token: string) =>
    api.put(`/fleet/vehicles/${id}`, data, token),
  deleteVehicle: (id: string, token: string) => api.delete(`/fleet/vehicles/${id}`, token),
  listAssignments: (params?: Record<string, string>, token?: string) => {
    const query = params ? `?${new URLSearchParams(params)}` : "";
    return api.get(`/fleet/assignments${query}`, token);
  },
  assignVehicle: (vehicleId: string, data: unknown, token: string) =>
    api.post(`/fleet/vehicles/${vehicleId}/assign`, data, token),
  unassignVehicle: (vehicleId: string, token: string) =>
    api.post(`/fleet/vehicles/${vehicleId}/unassign`, {}, token),
  listMaintenances: (params?: Record<string, string>, token?: string) => {
    const query = params ? `?${new URLSearchParams(params)}` : "";
    return api.get(`/fleet/maintenance${query}`, token);
  },
  addMaintenance: (vehicleId: string, data: unknown, token: string) =>
    api.post(`/fleet/vehicles/${vehicleId}/maintenance`, data, token),
  listInsurances: (vehicleId: string, params?: Record<string, string>, token?: string) => {
    const query = params ? `?${new URLSearchParams(params)}` : "";
    return api.get(`/fleet/vehicles/${vehicleId}/insurances${query}`, token);
  },
  createInsurance: (vehicleId: string, data: unknown, token: string) =>
    api.post(`/fleet/vehicles/${vehicleId}/insurances`, data, token),
  updateInsurance: (vehicleId: string, policyId: string, data: unknown, token: string) =>
    api.put(`/fleet/vehicles/${vehicleId}/insurances/${policyId}`, data, token),
  deleteInsurance: (vehicleId: string, policyId: string, token: string) =>
    api.delete(`/fleet/vehicles/${vehicleId}/insurances/${policyId}`, token),
  uploadInsuranceFile: async (
    vehicleId: string,
    policyId: string,
    file: File,
    token: string,
  ) => {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(
      `${API_URL}/fleet/vehicles/${vehicleId}/insurances/${policyId}/upload`,
      {
        method: "POST",
        body: formData,
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      },
    );

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || "Request failed");
    }
    return data;
  },
};
