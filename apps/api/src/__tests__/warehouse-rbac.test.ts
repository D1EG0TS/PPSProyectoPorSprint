/**
 * Tests Unitarios - Permisos RBAC de Almacén
 * Verificación de permisos para operaciones de warehouse
 */

import { describe, it, expect } from "vitest";

// ============================================
// Tipos y constantes
// ============================================

type Permission =
  | "warehouse:read"
  | "warehouse:create"
  | "warehouse:update"
  | "warehouse:delete"
  | "warehouse:assign"
  | "warehouse:transfer";

interface Role {
  id: string;
  name: string;
  level: number;
  permissions: Permission[];
}

interface User {
  id: string;
  email: string;
  role: Role;
}

// ============================================
// Configuración de roles y permisos
// ============================================

const ROLES: Record<string, Role> = {
  super_admin: {
    id: "1",
    name: "Super Administrador",
    level: 1,
    permissions: [
      "warehouse:read",
      "warehouse:create",
      "warehouse:update",
      "warehouse:delete",
      "warehouse:assign",
      "warehouse:transfer",
    ],
  },
  admin: {
    id: "2",
    name: "Administrador",
    level: 2,
    permissions: [
      "warehouse:read",
      "warehouse:create",
      "warehouse:update",
      "warehouse:delete",
      "warehouse:assign",
      "warehouse:transfer",
    ],
  },
  moderator: {
    id: "3",
    name: "Moderador",
    level: 3,
    permissions: [
      "warehouse:read",
      "warehouse:create",
      "warehouse:update",
      "warehouse:assign",
      "warehouse:transfer",
    ],
  },
  operative: {
    id: "4",
    name: "Personal Operativo",
    level: 4,
    permissions: ["warehouse:read"],
  },
  auditor: {
    id: "6",
    name: "Auditor",
    level: 6,
    permissions: ["warehouse:read"],
  },
};

// ============================================
// Funciones de verificación de permisos
// ============================================

/**
 * Verifica si un usuario tiene un permiso específico
 */
function hasPermission(user: User, permission: Permission): boolean {
  return user.role.permissions.includes(permission);
}

/**
 * Verifica si un usuario tiene todos los permisos especificados
 */
function hasAllPermissions(user: User, permissions: Permission[]): boolean {
  return permissions.every((p) => hasPermission(user, p));
}

/**
 * Verifica si un usuario tiene al menos uno de los permisos
 */
function hasAnyPermission(user: User, permissions: Permission[]): boolean {
  return permissions.some((p) => hasPermission(user, p));
}

/**
 * Obtiene los permisos faltantes
 */
function getMissingPermissions(
  user: User,
  requiredPermissions: Permission[],
): Permission[] {
  return requiredPermissions.filter((p) => !hasPermission(user, p));
}

/**
 * Verifica si el usuario puede realizar una operación CRUD
 */
function canPerformOperation(
  user: User,
  operation: "create" | "read" | "update" | "delete",
): boolean {
  const permissionMap: Record<string, Permission> = {
    create: "warehouse:create",
    read: "warehouse:read",
    update: "warehouse:update",
    delete: "warehouse:delete",
  };

  return hasPermission(user, permissionMap[operation]);
}

/**
 * Verifica si un usuario de nivel superior puede modificar datos de uno inferior
 */
function canManageUser(
  manager: User,
  target: User,
): { canManage: boolean; reason?: string } {
  // Super admin puede gestionar a todos
  if (manager.role.level === 1) {
    return { canManage: true };
  }

  // No puede gestionar a alguien de igual o mayor nivel
  if (manager.role.level >= target.role.level) {
    return {
      canManage: false,
      reason: "No puede gestionar usuarios de igual o mayor nivel",
    };
  }

  return { canManage: true };
}

/**
 * Verifica acceso a una funcionalidad específica
 */
function checkFeatureAccess(
  user: User,
  feature: "locations" | "transfers" | "assignments" | "reports",
): { allowed: boolean; requiredPermission: Permission } {
  const featurePermissions: Record<string, Permission> = {
    locations: "warehouse:read",
    transfers: "warehouse:transfer",
    assignments: "warehouse:assign",
    reports: "warehouse:read",
  };

  const requiredPermission = featurePermissions[feature];
  return {
    allowed: hasPermission(user, requiredPermission),
    requiredPermission,
  };
}

// ============================================
// Tests
// ============================================

describe("RBAC Warehouse - hasPermission", () => {
  const superAdmin: User = {
    id: "1",
    email: "super@example.com",
    role: ROLES.super_admin,
  };

  const operative: User = {
    id: "2",
    email: "operative@example.com",
    role: ROLES.operative,
  };

  it("should return true for existing permission", () => {
    expect(hasPermission(superAdmin, "warehouse:read")).toBe(true);
    expect(hasPermission(superAdmin, "warehouse:create")).toBe(true);
  });

  it("should return false for missing permission", () => {
    expect(hasPermission(operative, "warehouse:create")).toBe(false);
    expect(hasPermission(operative, "warehouse:delete")).toBe(false);
  });

  it("should return true for read permission on operative", () => {
    expect(hasPermission(operative, "warehouse:read")).toBe(true);
  });
});

describe("RBAC Warehouse - hasAllPermissions", () => {
  const admin: User = {
    id: "1",
    email: "admin@example.com",
    role: ROLES.admin,
  };

  const moderator: User = {
    id: "2",
    email: "moderator@example.com",
    role: ROLES.moderator,
  };

  it("should return true when all permissions exist", () => {
    const permissions: Permission[] = ["warehouse:read", "warehouse:create"];
    expect(hasAllPermissions(admin, permissions)).toBe(true);
  });

  it("should return false when any permission is missing", () => {
    const permissions: Permission[] = ["warehouse:read", "warehouse:delete"];
    expect(hasAllPermissions(moderator, permissions)).toBe(false);
  });

  it("should return true for empty permissions array", () => {
    expect(hasAllPermissions(admin, [])).toBe(true);
  });
});

describe("RBAC Warehouse - hasAnyPermission", () => {
  const operative: User = {
    id: "1",
    email: "operative@example.com",
    role: ROLES.operative,
  };

  it("should return true when at least one permission exists", () => {
    const permissions: Permission[] = ["warehouse:read", "warehouse:create"];
    expect(hasAnyPermission(operative, permissions)).toBe(true);
  });

  it("should return false when no permissions exist", () => {
    const permissions: Permission[] = ["warehouse:create", "warehouse:delete"];
    expect(hasAnyPermission(operative, permissions)).toBe(false);
  });
});

describe("RBAC Warehouse - getMissingPermissions", () => {
  const moderator: User = {
    id: "1",
    email: "moderator@example.com",
    role: ROLES.moderator,
  };

  it("should return empty array when all permissions exist", () => {
    const required: Permission[] = ["warehouse:read", "warehouse:create"];
    const missing = getMissingPermissions(moderator, required);
    expect(missing).toHaveLength(0);
  });

  it("should return missing permissions", () => {
    const required: Permission[] = ["warehouse:read", "warehouse:delete"];
    const missing = getMissingPermissions(moderator, required);
    expect(missing).toHaveLength(1);
    expect(missing[0]).toBe("warehouse:delete");
  });

  it("should return all permissions when user has none", () => {
    const auditor: User = {
      id: "2",
      email: "auditor@example.com",
      role: ROLES.auditor,
    };
    const required: Permission[] = ["warehouse:create", "warehouse:update"];
    const missing = getMissingPermissions(auditor, required);
    expect(missing).toHaveLength(2);
  });
});

describe("RBAC Warehouse - canPerformOperation", () => {
  const superAdmin: User = {
    id: "1",
    email: "super@example.com",
    role: ROLES.super_admin,
  };

  const auditor: User = {
    id: "2",
    email: "auditor@example.com",
    role: ROLES.auditor,
  };

  it("should allow super admin all operations", () => {
    expect(canPerformOperation(superAdmin, "create")).toBe(true);
    expect(canPerformOperation(superAdmin, "read")).toBe(true);
    expect(canPerformOperation(superAdmin, "update")).toBe(true);
    expect(canPerformOperation(superAdmin, "delete")).toBe(true);
  });

  it("should allow auditor only read operation", () => {
    expect(canPerformOperation(auditor, "read")).toBe(true);
    expect(canPerformOperation(auditor, "create")).toBe(false);
    expect(canPerformOperation(auditor, "update")).toBe(false);
    expect(canPerformOperation(auditor, "delete")).toBe(false);
  });
});

describe("RBAC Warehouse - canManageUser", () => {
  const superAdmin: User = {
    id: "1",
    email: "super@example.com",
    role: ROLES.super_admin,
  };

  const admin: User = {
    id: "2",
    email: "admin@example.com",
    role: ROLES.admin,
  };

  const moderator: User = {
    id: "3",
    email: "moderator@example.com",
    role: ROLES.moderator,
  };

  const operative: User = {
    id: "4",
    email: "operative@example.com",
    role: ROLES.operative,
  };

  it("should allow super admin to manage everyone", () => {
    expect(canManageUser(superAdmin, admin).canManage).toBe(true);
    expect(canManageUser(superAdmin, moderator).canManage).toBe(true);
    expect(canManageUser(superAdmin, operative).canManage).toBe(true);
    expect(canManageUser(superAdmin, superAdmin).canManage).toBe(true);
  });

  it("should allow admin to manage moderator and operative", () => {
    expect(canManageUser(admin, moderator).canManage).toBe(true);
    expect(canManageUser(admin, operative).canManage).toBe(true);
  });

  it("should not allow admin to manage another admin", () => {
    const anotherAdmin: User = {
      id: "5",
      email: "admin2@example.com",
      role: ROLES.admin,
    };
    const result = canManageUser(admin, anotherAdmin);
    expect(result.canManage).toBe(false);
    expect(result.reason).toContain("igual o mayor nivel");
  });

  it("should not allow moderator to manage admin", () => {
    const result = canManageUser(moderator, admin);
    expect(result.canManage).toBe(false);
  });

  it("should allow moderator to manage operative", () => {
    expect(canManageUser(moderator, operative).canManage).toBe(true);
  });
});

describe("RBAC Warehouse - checkFeatureAccess", () => {
  const moderator: User = {
    id: "1",
    email: "moderator@example.com",
    role: ROLES.moderator,
  };

  const operative: User = {
    id: "2",
    email: "operative@example.com",
    role: ROLES.operative,
  };

  it("should allow moderator access to locations", () => {
    const result = checkFeatureAccess(moderator, "locations");
    expect(result.allowed).toBe(true);
    expect(result.requiredPermission).toBe("warehouse:read");
  });

  it("should allow moderator access to transfers", () => {
    const result = checkFeatureAccess(moderator, "transfers");
    expect(result.allowed).toBe(true);
    expect(result.requiredPermission).toBe("warehouse:transfer");
  });

  it("should allow moderator access to assignments", () => {
    const result = checkFeatureAccess(moderator, "assignments");
    expect(result.allowed).toBe(true);
    expect(result.requiredPermission).toBe("warehouse:assign");
  });

  it("should deny operative access to transfers", () => {
    const result = checkFeatureAccess(operative, "transfers");
    expect(result.allowed).toBe(false);
    expect(result.requiredPermission).toBe("warehouse:transfer");
  });

  it("should deny operative access to assignments", () => {
    const result = checkFeatureAccess(operative, "assignments");
    expect(result.allowed).toBe(false);
    expect(result.requiredPermission).toBe("warehouse:assign");
  });

  it("should allow operative access to reports (read only)", () => {
    const result = checkFeatureAccess(operative, "reports");
    expect(result.allowed).toBe(true);
    expect(result.requiredPermission).toBe("warehouse:read");
  });
});

describe("RBAC Warehouse - Role Levels", () => {
  it("should have correct level for each role", () => {
    expect(ROLES.super_admin.level).toBe(1);
    expect(ROLES.admin.level).toBe(2);
    expect(ROLES.moderator.level).toBe(3);
    expect(ROLES.operative.level).toBe(4);
    expect(ROLES.auditor.level).toBe(6);
  });

  it("should verify level hierarchy", () => {
    expect(ROLES.super_admin.level).toBeLessThan(ROLES.admin.level);
    expect(ROLES.admin.level).toBeLessThan(ROLES.moderator.level);
    expect(ROLES.moderator.level).toBeLessThan(ROLES.operative.level);
    expect(ROLES.operative.level).toBeLessThan(ROLES.auditor.level);
  });

  it("should have all required warehouse permissions defined", () => {
    const allPermissions: Permission[] = [
      "warehouse:read",
      "warehouse:create",
      "warehouse:update",
      "warehouse:delete",
      "warehouse:assign",
      "warehouse:transfer",
    ];

    // Super admin debe tener todos los permisos
    expect(ROLES.super_admin.permissions).toEqual(
      expect.arrayContaining(allPermissions),
    );
  });
});

console.log("✅ Tests de permisos RBAC de almacén completados");
