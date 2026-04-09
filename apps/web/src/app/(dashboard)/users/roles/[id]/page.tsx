"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { rolesApi, permissionsApi } from "@/lib/api";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Icon } from "@/components/icons";

interface Permission {
  id: string;
  module: string;
  action: string;
  description: string | null;
}

interface Role {
  id: string;
  name: string;
  slug: string;
  level: number;
  description: string | null;
  hasAccount: boolean;
  isActive: boolean;
  permissions: string[];
}

interface PermissionGroup {
  [module: string]: Permission[];
}

export default function EditRolePage() {
  const router = useRouter();
  const params = useParams();
  const roleId = params.id as string;

  const { user, accessToken, isAuthenticated } = useAuthStore();
  const [role, setRole] = useState<Role | null>(null);
  const [allPermissions, setAllPermissions] = useState<PermissionGroup>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    isActive: true,
    permissions: [] as string[],
  });

  const userRoleLevel = user?.role?.level ?? 999;
  const isSuperAdmin = userRoleLevel === 1;

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }

    if (!isSuperAdmin) {
      router.push("/users/roles");
      return;
    }

    loadData();
  }, [isAuthenticated, isSuperAdmin, roleId]);

  const loadData = async () => {
    if (!accessToken) return;

    try {
      const [roleRes, permsRes] = (await Promise.all([
        rolesApi.get(roleId, accessToken),
        permissionsApi.listByModule(accessToken),
      ])) as [
        { success: boolean; data: Role },
        { success: boolean; data: Permission[] },
      ];

      if (roleRes.success) {
        setRole(roleRes.data);
        setFormData({
          name: roleRes.data.name,
          description: roleRes.data.description || "",
          isActive: roleRes.data.isActive,
          permissions: roleRes.data.permissions || [],
        });
      }

      if (permsRes.success) {
        const grouped: PermissionGroup = {};
        permsRes.data.forEach((perm: Permission) => {
          if (!grouped[perm.module]) grouped[perm.module] = [];
          grouped[perm.module].push(perm);
        });
        setAllPermissions(grouped);
      }
    } catch (err) {
      console.error("Error loading data:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePermission = (permKey: string) => {
    setFormData((prev) => {
      const newPerms = prev.permissions.includes(permKey)
        ? prev.permissions.filter((p) => p !== permKey)
        : [...prev.permissions, permKey];
      return { ...prev, permissions: newPerms };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!accessToken) return;

    setSaving(true);

    try {
      const response = (await rolesApi.update(
        roleId,
        {
          name: formData.name,
          description: formData.description || undefined,
          isActive: formData.isActive,
          permissionIds: formData.permissions,
        },
        accessToken,
      )) as { success: boolean; message?: string };

      if (response.success) {
        setSuccess("Rol actualizado correctamente");
        loadData();
      } else {
        setError(response.message || "Error al actualizar el rol");
      }
    } catch (err) {
      setError("Error de conexión");
    } finally {
      setSaving(false);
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

  if (!role) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Rol no encontrado</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="mb-6">
        <Button variant="ghost" onClick={() => router.push("/users/roles")}>
          <Icon name="chevron-right" className="mr-2 h-4 w-4 rotate-180" />
          Volver a roles
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Editar Rol</CardTitle>
          <CardDescription>
            Modificar permisos y configuración del rol
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nombre del rol</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Nivel</Label>
                <div className="px-3 py-2 bg-muted rounded-md">
                  {getLevelName(role.level)} (Nivel {role.level})
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Descripción</Label>
              <Input
                id="description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Descripción opcional del rol"
              />
            </div>

            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <Label className="text-base">Estado</Label>
                <p className="text-sm text-muted-foreground">
                  {formData.isActive ? "Rol activo" : "Rol inactivo"}
                </p>
              </div>
              <Button
                type="button"
                variant={formData.isActive ? "destructive" : "default"}
                size="sm"
                onClick={() =>
                  setFormData((prev) => ({ ...prev, isActive: !prev.isActive }))
                }
                disabled={saving}
              >
                <Icon
                  name={formData.isActive ? "ban" : "check"}
                  className="mr-2 h-4 w-4"
                />
                {formData.isActive ? "Desactivar" : "Activar"}
              </Button>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400 text-sm">
                {error}
              </div>
            )}

            {success && (
              <div className="p-3 rounded-lg bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400 text-sm">
                {success}
              </div>
            )}

            <div className="flex gap-2">
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <>
                    <Icon name="loader" className="mr-2 h-4 w-4 animate-spin" />
                    Guardando...
                  </>
                ) : (
                  <>
                    <Icon name="check" className="mr-2 h-4 w-4" />
                    Guardar cambios
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/users/roles")}
              >
                Cancelar
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Permisos del Rol</CardTitle>
          <CardDescription>
            Selecciona los permisos que tendrá este rol
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {Object.entries(allPermissions).map(([module, perms]) => (
              <div key={module}>
                <h4 className="font-medium text-sm uppercase text-muted-foreground mb-3">
                  {module}
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                  {perms.map((perm) => {
                    const permKey = `${perm.module}:${perm.action}`;
                    const isSelected = formData.permissions.includes(permKey);
                    return (
                      <label
                        key={perm.id}
                        className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-colors ${
                          isSelected
                            ? "bg-primary/10 border-primary/30"
                            : "hover:bg-muted"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleTogglePermission(permKey)}
                          className="rounded border-gray-300"
                        />
                        <span className="text-sm">{perm.action}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
