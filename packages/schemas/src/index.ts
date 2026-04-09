import { z } from "zod";

// fastify-type-provider-zod handles Zod -> JSON Schema conversion automatically

// ============================================================================
// AUTH SCHEMAS
// ============================================================================

export const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(1, "Contraseña requerida"),
});

export const registerSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z
    .string()
    .min(12, "La contraseña debe tener al menos 12 caracteres")
    .regex(/[A-Z]/, "Debe contener al menos 1 mayúscula")
    .regex(/[a-z]/, "Debe contener al menos 1 minúscula")
    .regex(/[0-9]/, "Debe contener al menos 1 número")
    .regex(
      /[!@#$%^&*(),.?":{}|<>]/,
      "Debe contener al menos 1 carácter especial",
    ),
  firstName: z.string().min(1, "Nombre requerido").max(100),
  lastName: z.string().min(1, "Apellido requerido").max(100),
  roleId: z.string().uuid("ID de rol inválido").optional(),
});

export const registerRequestSchema = z.object({
  email: z
    .string()
    .email("Email inválido")
    .refine((email) => /^[\w.-]+@exprooftecmx\.com$/i.test(email), {
      message: "Solo se permiten correos con dominio @exprooftecmx.com",
    }),
  firstName: z.string().min(1, "Nombre requerido").max(100),
  lastName: z.string().min(1, "Apellido requerido").max(100),
});

export const registerVerifySchema = z.object({
  email: z.string().email("Email inválido"),
  code: z.string().length(6, "El código debe tener 6 dígitos"),
  password: z
    .string()
    .min(12, "La contraseña debe tener al menos 12 caracteres")
    .regex(/[A-Z]/, "Debe contener al menos 1 mayúscula")
    .regex(/[a-z]/, "Debe contener al menos 1 minúscula")
    .regex(/[0-9]/, "Debe contener al menos 1 número")
    .regex(
      /[!@#$%^&*(),.?":{}|<>]/,
      "Debe contener al menos 1 carácter especial",
    ),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, "Refresh token requerido"),
});

export const logoutSchema = z.object({
  refreshToken: z.string().min(1, "Refresh token requerido"),
});

export const requestPasswordResetSchema = z.object({
  email: z.string().email("Email inválido"),
});

export const confirmPasswordResetSchema = z.object({
  token: z.string().min(1, "Token requerido"),
  password: z
    .string()
    .min(12, "La contraseña debe tener al menos 12 caracteres")
    .regex(/[A-Z]/, "Debe contener al menos 1 mayúscula")
    .regex(/[a-z]/, "Debe contener al menos 1 minúscula")
    .regex(/[0-9]/, "Debe contener al menos 1 número")
    .regex(
      /[!@#$%^&*(),.?":{}|<>]/,
      "Debe contener al menos 1 carácter especial",
    ),
});

// ============================================================================
// EMAIL VERIFICATION SCHEMAS
// ============================================================================

export const verifyEmailSchema = z.object({
  token: z.string().min(1, "Token requerido"),
});

export const resendVerificationSchema = z.object({
  email: z.string().email("Email inválido"),
});

// ============================================================================
// TWO-FACTOR AUTHENTICATION SCHEMAS
// ============================================================================

export const setup2FASchema = z.object({});

export const verify2FASchema = z.object({
  code: z.string().length(6, "El código debe tener 6 dígitos"),
});

export const disable2FASchema = z.object({
  password: z.string().min(1, "Contraseña requerida"),
  code: z.string().length(6, "El código debe tener 6 dígitos"),
});

export const login2FAVerifySchema = z.object({
  tempToken: z.string().min(1, "Token temporal requerido"),
  code: z.string().length(6, "El código debe tener 6 dígitos"),
});

// ============================================================================
// STRONG PASSWORD SCHEMA
// ============================================================================

export const strongPasswordSchema = z
  .string()
  .min(12, "La contraseña debe tener al menos 12 caracteres")
  .regex(/[A-Z]/, "Debe contener al menos 1 mayúscula")
  .regex(/[a-z]/, "Debe contener al menos 1 minúscula")
  .regex(/[0-9]/, "Debe contener al menos 1 número")
  .regex(
    /[!@#$%^&*(),.?":{}|<>]/,
    "Debe contener al menos 1 carácter especial",
  );

// ============================================================================
// USER SCHEMAS
// ============================================================================

export const createUserSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z
    .string()
    .min(12, "La contraseña debe tener al menos 12 caracteres")
    .regex(/[A-Z]/, "Debe contener al menos 1 mayúscula")
    .regex(/[a-z]/, "Debe contener al menos 1 minúscula")
    .regex(/[0-9]/, "Debe contener al menos 1 número")
    .regex(
      /[!@#$%^&*(),.?":{}|<>]/,
      "Debe contener al menos 1 carácter especial",
    ),
  firstName: z.string().min(1, "Nombre requerido").max(100),
  lastName: z.string().min(1, "Apellido requerido").max(100),
  roleId: z.string().uuid("ID de rol inválido"),
});

export const updateUserSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  roleId: z.string().uuid("ID de rol inválido").optional(),
  isActive: z.boolean().optional(),
});

export const queryUserSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  roleId: z.string().uuid().optional(),
  isActive: z.coerce.boolean().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
});

// ============================================================================
// COMMON SCHEMAS
// ============================================================================

export const idParamSchema = z.object({
  id: z.string().uuid("ID inválido"),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
});

// ============================================================================
// SESSION SCHEMAS
// ============================================================================

export const sessionIdParamSchema = z.object({
  id: z.string().uuid("ID de sesión inválido"),
});

// ============================================================================
// AUDIT SCHEMAS
// ============================================================================

export const queryAuditSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(50),
  userId: z.string().uuid().optional(),
  action: z.string().optional(),
  entity: z.string().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

// ============================================================================
// ROLES & PERMISSIONS SCHEMAS
// ============================================================================

export const createRoleSchema = z.object({
  name: z.string().min(1, "Nombre requerido").max(100),
  slug: z
    .string()
    .min(1)
    .max(50)
    .regex(/^[a-z_]+$/, "Solo minúsculas y guiones bajos"),
  level: z.number().int().min(1).max(6),
  description: z.string().max(500).optional(),
  hasAccount: z.boolean().default(true),
  permissionIds: z.array(z.string().uuid()).optional(),
});

export const updateRoleSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  isActive: z.boolean().optional(),
  permissionIds: z.array(z.string().uuid()).optional(),
});

export const queryRoleSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  includePermissions: z.coerce.boolean().optional(),
});

// ============================================================================
// PERMISSIONS SCHEMAS
// ============================================================================

export const queryPermissionSchema = z.object({
  includeModule: z.coerce.boolean().optional(),
});

// ============================================================================
// USERS ADMIN SCHEMAS
// ============================================================================

export const resetPasswordSchema = z.object({
  userId: z.string().uuid("ID de usuario inválido"),
});

export const toggleUserStatusSchema = z.object({
  userId: z.string().uuid("ID de usuario inválido"),
});

export const assignRoleSchema = z.object({
  userId: z.string().uuid("ID de usuario inválido"),
  roleId: z.string().uuid("ID de rol inválido"),
});

export const queryAvailableRolesSchema = z.object({
  excludeLevelLowerThan: z.coerce.number().int().min(1).max(6).optional(),
});

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type RegisterRequestInput = z.infer<typeof registerRequestSchema>;
export type RegisterVerifyInput = z.infer<typeof registerVerifySchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
export type LogoutInput = z.infer<typeof logoutSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type QueryUserInput = z.infer<typeof queryUserSchema>;
export type RequestPasswordResetInput = z.infer<
  typeof requestPasswordResetSchema
>;
export type ConfirmPasswordResetInput = z.infer<
  typeof confirmPasswordResetSchema
>;
export type Login2FAVerifyInput = z.infer<typeof login2FAVerifySchema>;
export type CreateRoleInput = z.infer<typeof createRoleSchema>;
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>;
export type QueryRoleInput = z.infer<typeof queryRoleSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ToggleUserStatusInput = z.infer<typeof toggleUserStatusSchema>;
export type AssignRoleInput = z.infer<typeof assignRoleSchema>;


export const updateUserPermissionsSchema = z.object({
  permissionIds: z.array(z.string().uuid()).default([]),
});

export type UpdateUserPermissionsInput = z.infer<typeof updateUserPermissionsSchema>;
