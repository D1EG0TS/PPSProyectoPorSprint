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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Icon } from "@/components/icons";

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  isActive: boolean;
  role: {
    id: string;
    name: string;
    level: number;
  };
  createdAt: string;
}

interface Role {
  id: string;
  name: string;
  level: number;
}

export default function EditUserPage() {
  const router = useRouter();
  const params = useParams();
  const userId = params.id as string;

  const { user: currentUser, accessToken, isAuthenticated } = useAuthStore();
  const [user, setUser] = useState<User | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    roleId: "",
    isActive: true,
  });

  const userRoleLevel = currentUser?.role?.level ?? 999;
  const isSuperAdmin = userRoleLevel === 1;

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }

    if (!isSuperAdmin) {
      router.push("/dashboard");
      return;
    }

    loadData();
  }, [isAuthenticated, isSuperAdmin, userId]);

  const loadData = async () => {
    if (!accessToken) return;

    try {
      const [userRes, rolesRes] = (await Promise.all([
        usersApi.get(userId, accessToken),
        usersApi.getAvailableRoles(accessToken),
      ])) as [
        { success: boolean; data: User },
        { success: boolean; data: Role[] },
      ];

      if (userRes.success) {
        setUser(userRes.data);
        setFormData({
          firstName: userRes.data.firstName,
          lastName: userRes.data.lastName,
          roleId: userRes.data.role.id,
          isActive: userRes.data.isActive,
        });
      }

      if (rolesRes.success) {
        setRoles(rolesRes.data);
      }
    } catch (err) {
      console.error("Error loading data:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!accessToken) return;

    setSaving(true);

    try {
      const response = (await usersApi.update(
        userId,
        {
          firstName: formData.firstName,
          lastName: formData.lastName,
          roleId: formData.roleId,
          isActive: formData.isActive,
        },
        accessToken,
      )) as { success: boolean; message?: string };

      if (response.success) {
        setSuccess("Usuario actualizado correctamente");
        loadData();
      } else {
        setError(response.message || "Error al actualizar el usuario");
      }
    } catch (err) {
      setError("Error de conexión");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!accessToken) return;

    setSaving(true);
    try {
      const response = (await usersApi.toggleStatus(userId, accessToken)) as {
        success: boolean;
        message?: string;
        data?: { isActive: boolean };
      };
      if (response.success) {
        setFormData((prev) => ({ ...prev, isActive: !prev.isActive }));
        setSuccess(
          response.data?.isActive ? "Usuario activado" : "Usuario desactivado",
        );
      } else {
        setError(response.message || "Error al cambiar estado");
      }
    } catch (err) {
      setError("Error de conexión");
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

  if (!user) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Usuario no encontrado</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <Button variant="ghost" onClick={() => router.push("/users")}>
          <Icon name="chevron-right" className="mr-2 h-4 w-4 rotate-180" />
          Volver a usuarios
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Editar Usuario</CardTitle>
          <CardDescription>Modificar datos del usuario</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">Nombre</Label>
                <Input
                  id="firstName"
                  value={formData.firstName}
                  onChange={(e) =>
                    setFormData({ ...formData, firstName: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Apellido</Label>
                <Input
                  id="lastName"
                  value={formData.lastName}
                  onChange={(e) =>
                    setFormData({ ...formData, lastName: e.target.value })
                  }
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Correo electrónico</Label>
              <Input
                id="email"
                type="email"
                value={user.email}
                disabled
                className="bg-muted"
              />
              <p className="text-xs text-muted-foreground">
                El correo electrónico no puede ser modificado
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="role">Rol</Label>
              <select
                id="role"
                className="w-full border rounded-md px-3 py-2 bg-background"
                value={formData.roleId}
                onChange={(e) =>
                  setFormData({ ...formData, roleId: e.target.value })
                }
                required
              >
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name} (Nivel {role.level})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <Label className="text-base">Estado</Label>
                <p className="text-sm text-muted-foreground">
                  {formData.isActive ? "Usuario activo" : "Usuario inactivo"}
                </p>
              </div>
              <Button
                type="button"
                variant={formData.isActive ? "destructive" : "default"}
                size="sm"
                onClick={handleToggleStatus}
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
                onClick={() => router.push("/users")}
              >
                Cancelar
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Información adicional</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex items-center justify-between py-2 border-b">
            <span className="text-sm text-muted-foreground">ID</span>
            <span className="text-sm font-mono">{user.id}</span>
          </div>
          <div className="flex items-center justify-between py-2 border-b">
            <span className="text-sm text-muted-foreground">
              Fecha de creación
            </span>
            <span className="text-sm">
              {new Date(user.createdAt).toLocaleDateString("es-MX")}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
