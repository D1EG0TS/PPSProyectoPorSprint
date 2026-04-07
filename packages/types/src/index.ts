// ============================================================================
// SHARED TYPES - ExProof System
// ============================================================================

// User & Auth Types
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  roleId: string;
  role?: Role;
  roleLevel?: number;
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Role {
  id: string;
  slug: string;
  name: string;
  level: number;
  description?: string;
  hasAccount: boolean;
  isActive: boolean;
  permissions?: Permission[];
  createdAt?: Date;
  updatedAt?: Date;
}

export interface Permission {
  id: string;
  module: string;
  action: string;
  description?: string;
}

export interface PermissionByModule {
  module: string;
  permissions: Permission[];
}

export interface Session {
  id: string;
  userId: string;
  refreshToken: string;
  expiresAt: Date;
  createdAt: Date;
  revokedAt?: Date;
}

// Auth Types
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  roleId?: string;
}

export interface AuthResponse {
  user: User;
  tokens: AuthTokens;
}

// API Response Types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: ApiError;
}

export interface ApiError {
  code: string;
  message: string;
  details?: FieldError[];
}

export interface FieldError {
  field: string;
  message: string;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: PaginationMeta;
}

// Role Slugs
export const ROLE_SLUGS = {
  SUPER_ADMIN: "super_admin",
  ADMIN: "admin",
  MODERATOR: "moderator",
  OPERATIVE: "operative",
  VISITOR: "visitor",
  AUDITOR: "auditor",
} as const;

export type RoleSlug = (typeof ROLE_SLUGS)[keyof typeof ROLE_SLUGS];

// Permission Modules
export const PERMISSION_MODULES = {
  AUTH: "auth",
  USERS: "users",
  EMPLOYEES: "employees",
  INVENTORY: "inventory",
  WAREHOUSE: "warehouse",
  ASSETS: "assets",
  FLEET: "fleet",
  REQUESTS: "requests",
  REPORTS: "reports",
  SETTINGS: "settings",
  AUDIT: "audit",
} as const;

export type PermissionModule =
  (typeof PERMISSION_MODULES)[keyof typeof PERMISSION_MODULES];

// Permission Actions
export const PERMISSION_ACTIONS = {
  LOGIN: "login",
  LOGOUT: "logout",
  REFRESH: "refresh",
  READ: "read",
  CREATE: "create",
  UPDATE: "update",
  DELETE: "delete",
  APPROVE: "approve",
  REJECT: "reject",
  EXPORT: "export",
  ADJUST: "adjust",
  TRANSFER: "transfer",
  MAINTENANCE: "maintenance",
  ASSIGN: "assign",
  VIEW: "view",
  SYSTEM: "system",
  PUBLIC: "public",
} as const;

// Re-export commonly used types
export type { User as UserType, Role as RoleType };
