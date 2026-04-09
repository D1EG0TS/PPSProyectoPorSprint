"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { usersApi } from "@/lib/api";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icons";

interface PermissionItem {
  id: string;
  action: string;
  description: string | null;
  isInherited: boolean;
  isCustom: boolean;
}

interface PermissionsData {
  rolePermissions: string[];
  customPermissions: string[];
  permissionsByModule: Record<string, PermissionItem[]>;
  roleName: string;
  roleLevel: number;
}

export default function UserPermissionsPage() {
  const router = useRouter();
  const params = useParams();
  const userId = params.id as string;

  const { user: currentUser, accessToken, isAuthenticated } = useAuthStore();
  const [permissionsData, setPermissionsData] =
    useState<PermissionsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedPermissions, setSelectedPermissions] = useState<Set<string>>(
    new Set(),
  );
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const userRoleLevel = currentUser?.role?.level ?? 999;
  const canManagePermissions = userRoleLevel <= 2;

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }

    if (!canManagePermissions) {
      router.push("/users");
      return;
    }

    loadPermissions();
  }, [isAuthenticated, canManagePermissions, userId]);

  const loadPermissions = async () => {
    if (!accessToken) return;

    try {
      const response = (await usersApi.getPermissions(userId, accessToken)) as {
        success: boolean;
        data: PermissionsData;
      };
      if (response.success) {
        setPermissionsData(response.data);

        const allSelected = new Set<string>();
        response.data.customPermissions.forEach((p: string) => {
          allSelected.add(p);
        });

        const allPerms = response.data.rolePermissions.concat(
          response.data.customPermissions,
        );
        Object.values(response.data.permissionsByModule)
          .flat()
          .forEach((perm: PermissionItem) => {
            if (allPerms.includes(`${perm.action}`)) {
              allSelected.add(perm.id);
            }
          });

        setSelectedPermissions(allSelected);
      }
    } catch (err) {
      console.error("Error loading permissions:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePermission = (permId: string) => {
    setSelectedPermissions((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(permId)) {
        newSet.delete(permId);
      } else {
        newSet.add(permId);
      }
      return newSet;
    });
  };

  const handleSave = async () => {
    if (!accessToken) return;

    setSaving(true);
    setMessage(null);

    try {
      const response = (await usersApi.updatePermissions(
        userId,
        Array.from(selectedPermissions),
        accessToken,
      )) as { success: boolean; message?: string };

      if (response.success) {
        setMessage({
          type: "success",
          text: "Permisos actualizados correctamente",
        });
        loadPermissions();
      } else {
        setMessage({
          type: "error",
          text: response.message || "Error al guardar permisos",
        });
      }
    } catch (err) {
      setMessage({ type: "error", text: "Error de conexión" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Icon name="loader" className="animate-spin h-8 w-8 text-primary" />
      </div>
    );
  }

  if (!permissionsData) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Error cargando permisos</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Button variant="ghost" onClick={() => router.push("/users")}>
            <Icon name="chevron-right" className="mr-2 h-4 w-4 rotate-180" />
            Volver a usuarios
          </Button>
          <h1 className="text-2xl font-bold mt-4">Permisos de Usuario</h1>
          <p className="text-muted-foreground">
            Rol: {permissionsData.roleName} (Nivel {permissionsData.roleLevel})
          </p>
        </div>
        {canManagePermissions && (
          <Button onClick={handleSave} disabled={saving}>
            {saving ? (
              <>
                <Icon name="loader" className="mr-2 h-4 w-4 animate-spin" />
                Guardando...
              </>
            ) : (
              <>
                <Icon name="check" className="mr-2 h-4 w-4" />
                Guardar Permisos
              </>
            )}
          </Button>
        )}
      </div>

      {message && (
        <div
          className={`p-3 rounded-lg text-sm ${
            message.type === "success"
              ? "bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400"
              : "bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400"
          }`}
        >
          {message.text}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Permisos por Módulo</CardTitle>
          <CardDescription>
            Los permisos marcados como "Heredado" vienen del rol. Los permisos
            personalizados complementan los del rol.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {Object.entries(permissionsData.permissionsByModule).map(
              ([module, perms]) => (
                <div key={module}>
                  <h4 className="font-medium text-lg capitalize mb-3">
                    {module}
                  </h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                    {perms.map((perm) => {
                      const isEnabled =
                        perm.isInherited || selectedPermissions.has(perm.id);
                      const isDisabled = perm.isInherited;

                      return (
                        <label
                          key={perm.id}
                          className={`flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition-colors ${
                            isEnabled
                              ? "bg-primary/10 border-primary/30"
                              : "hover:bg-muted"
                          } ${isDisabled && !canManagePermissions ? "opacity-50 cursor-not-allowed" : ""}`}
                        >
                          <input
                            type="checkbox"
                            checked={isEnabled}
                            disabled={isDisabled && !canManagePermissions}
                            onChange={() => handleTogglePermission(perm.id)}
                            className="rounded border-gray-300"
                          />
                          <div className="flex-1">
                            <span className="text-sm font-medium">
                              {perm.action}
                            </span>
                            <div className="flex gap-1 mt-1">
                              {perm.isInherited && (
                                <span className="text-xs bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 px-1.5 py-0.5 rounded">
                                  Heredado
                                </span>
                              )}
                              {perm.isCustom && (
                                <span className="text-xs bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 px-1.5 py-0.5 rounded">
                                  Personal
                                </span>
                              )}
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ),
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Resumen de Permisos</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-muted rounded-lg">
              <div className="text-2xl font-bold">
                {permissionsData.rolePermissions.length}
              </div>
              <div className="text-sm text-muted-foreground">
                Permisos del Rol
              </div>
            </div>
            <div className="p-4 bg-muted rounded-lg">
              <div className="text-2xl font-bold">
                {permissionsData.customPermissions.length}
              </div>
              <div className="text-sm text-muted-foreground">
                Permisos Personalizados
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
