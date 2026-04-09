"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { rolesApi, permissionsApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icons";

interface Role {
  id: string;
  name: string;
  slug: string;
  level: number;
  description: string | null;
  hasAccount: boolean;
  isActive: boolean;
  permissions?: string[];
  userCount?: number;
}

interface PermissionGroup {
  [module: string]: Array<{
    id: string;
    module: string;
    action: string;
    description: string | null;
  }>;
}

export default function RolesPage() {
  const router = useRouter();
  const { user, accessToken, isAuthenticated } = useAuthStore();
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<PermissionGroup>({});
  const [loading, setLoading] = useState(true);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);

  const userRoleLevel = user?.role?.level ?? 999;
  const isSuperAdmin = userRoleLevel === 1;

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }

    if ((user?.roleLevel ?? 999) > 2) {
      router.push("/dashboard");
      return;
    }

    loadData();
  }, [isAuthenticated, user]);

  const loadData = async () => {
    if (!accessToken) return;
    try {
      const [rolesRes, permsRes] = (await Promise.all([
        rolesApi.list({ includePermissions: "true" }, accessToken),
        permissionsApi.listByModule(accessToken),
      ])) as [
        { success: boolean; data: { items: Role[] } },
        { success: boolean; data: PermissionGroup },
      ];

      if (rolesRes.success) {
        setRoles(rolesRes.data.items);
      }
      if (permsRes.success) {
        setPermissions(permsRes.data);
      }
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getLevelName = (level: number) => {
    const names: Record<number, string> = {
      1: "Super Admin",
      2: "Admin",
      3: "Moderador",
      4: "Operativo",
      5: "Visitante",
      6: "Auditor",
    };
    return names[level] || `Nivel ${level}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Icon name="loader" className="animate-spin h-8 w-8 text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Roles</h1>
          <p className="text-muted-foreground">
            Gestión de roles y permisos del sistema
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {roles.map((role) => (
          <Card
            key={role.id}
            className={`cursor-pointer transition-all hover:shadow-md ${
              selectedRole?.id === role.id ? "ring-2 ring-primary" : ""
            }`}
            onClick={() => setSelectedRole(role)}
          >
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{role.name}</CardTitle>
                <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">
                  Nivel {role.level}
                </span>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-3">
                {role.description || "Sin descripción"}
              </p>
              <div className="flex gap-2 flex-wrap">
                {role.hasAccount && (
                  <span className="text-xs bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 px-2 py-1 rounded">
                    Cuenta
                  </span>
                )}
                {role.isActive ? (
                  <span className="text-xs bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 px-2 py-1 rounded">
                    Activo
                  </span>
                ) : (
                  <span className="text-xs bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 px-2 py-1 rounded">
                    Inactivo
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {selectedRole && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Permisos - {selectedRole.name}</CardTitle>
              {isSuperAdmin && (
                <Button
                  size="sm"
                  onClick={() => router.push(`/users/roles/${selectedRole.id}`)}
                >
                  <Icon name="pencil" className="mr-2 h-4 w-4" />
                  Editar
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Object.entries(permissions).map(([module, perms]) => (
                <div key={module}>
                  <h4 className="font-medium text-sm uppercase text-muted-foreground mb-2">
                    {module}
                  </h4>
                  <div className="flex gap-2 flex-wrap">
                    {perms.map((perm) => {
                      const hasPermission = selectedRole.permissions?.includes(
                        `${perm.module}:${perm.action}`,
                      );
                      return (
                        <span
                          key={perm.id}
                          className={`text-xs px-2 py-1 rounded border ${
                            hasPermission
                              ? "bg-primary/10 border-primary/30 text-primary"
                              : "bg-muted text-muted-foreground border-muted"
                          }`}
                        >
                          {perm.action}
                        </span>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
