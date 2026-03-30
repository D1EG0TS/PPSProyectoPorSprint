const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

interface RequestOptions extends RequestInit {
  token?: string;
}

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  private async request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
    const { token, ...fetchOptions } = options;

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    };

    if (token) {
      (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...fetchOptions,
      headers,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error?.message || 'Request failed');
    }

    return data;
  }

  async get<T>(endpoint: string, token?: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET', token });
  }

  async post<T>(endpoint: string, body: unknown, token?: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'POST', body: JSON.stringify(body), token });
  }

  async put<T>(endpoint: string, body: unknown, token?: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'PUT', body: JSON.stringify(body), token });
  }

  async delete<T>(endpoint: string, token?: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE', token });
  }
}

export const api = new ApiClient(API_URL);

// Auth API
export const authApi = {
  login: (email: string, password: string) => api.post('/auth/login', { email, password }),
  register: (data: { email: string; password: string; firstName: string; lastName: string }) =>
    api.post('/auth/register', data),
  logout: (refreshToken: string, token: string) => api.post('/auth/logout', { refreshToken }, token),
  refresh: (refreshToken: string) => api.post('/auth/refresh', { refreshToken }),
  me: (token: string) => api.get('/auth/me', token),
};

// Users API
export const usersApi = {
  list: (params?: Record<string, string>, token?: string) => {
    const query = params ? `?${new URLSearchParams(params)}` : '';
    return api.get(`/users${query}`, token);
  },
  get: (id: string, token: string) => api.get(`/users/${id}`, token),
  create: (data: unknown, token: string) => api.post('/users', data, token),
  update: (id: string, data: unknown, token: string) => api.put(`/users/${id}`, data, token),
  delete: (id: string, token: string) => api.delete(`/users/${id}`, token),
};
