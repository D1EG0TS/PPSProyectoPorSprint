"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { inventoryApi } from "@/lib/api";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icons";

interface InventoryStats {
  totalItems: number;
  lowStock: number;
  outOfStock: number;
  totalWarehouses: number;
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, accessToken, isAuthenticated } = useAuthStore();
  const [stats, setStats] = useState<InventoryStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    loadStats();
  }, [isAuthenticated]);

  const loadStats = async () => {
    if (!accessToken) return;
    setLoadingStats(true);
    try {
      const res = (await inventoryApi.getStats(accessToken)) as {
        success: boolean;
        data: InventoryStats;
      };
      if (res.success) {
        setStats(res.data);
      }
    } catch (err) {
      console.error("Error loading stats:", err);
    } finally {
      setLoadingStats(false);
    }
  };

  const statCards = [
    {
      label: "Total Items",
      value: stats?.totalItems ?? 0,
      icon: "package" as const,
      color: "text-blue-600",
      bg: "bg-blue-50",
      route: "/inventory/materials",
    },
    {
      label: "Stock Bajo",
      value: stats?.lowStock ?? 0,
      icon: "alert-triangle" as const,
      color: "text-yellow-600",
      bg: "bg-yellow-50",
      route: "/inventory/materials?lowStock=true",
    },
    {
      label: "Sin Stock",
      value: stats?.outOfStock ?? 0,
      icon: "x-circle" as const,
      color: "text-red-600",
      bg: "bg-red-50",
      route: "/inventory/materials?outOfStock=true",
    },
    {
      label: "Almacenes",
      value: stats?.totalWarehouses ?? 0,
      icon: "warehouse" as const,
      color: "text-green-600",
      bg: "bg-green-50",
      route: "/warehouse",
    },
  ];

  const quickLinks = [
    { label: "Materiales", icon: "box", route: "/inventory/materials" },
    { label: "Herramientas", icon: "wrench", route: "/inventory/tools" },
    {
      label: "Equipos de Medición",
      icon: "activity",
      route: "/inventory/measurement",
    },
    { label: "EPP", icon: "hard-hat", route: "/inventory/epp" },
    { label: "Activos IT", icon: "cpu", route: "/inventory/it" },
    {
      label: "Movimientos",
      icon: "arrows-left-right",
      route: "/inventory/movements",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
          Bienvenido, {user?.firstName}
        </h2>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Has iniciado sesión en el sistema de gestión empresarial de Tecnología
          Electromecánica y Exproof.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => (
          <Card
            key={stat.label}
            className="cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => router.push(stat.route)}
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {stat.label}
              </CardTitle>
              <div className={`p-2 rounded-lg ${stat.bg}`}>
                <Icon name={stat.icon} size={20} className={stat.color} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {quickLinks.map((link) => (
          <Card
            key={link.label}
            className="cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => router.push(link.route)}
          >
            <CardContent className="flex items-center gap-3 p-4">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Icon
                  name={link.icon as "package"}
                  size={24}
                  className="text-primary"
                />
              </div>
              <span className="font-medium">{link.label}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Información de tu cuenta</CardTitle>
          <CardDescription>
            Resumen de tu perfil y accesos en el sistema
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Nombre completo
              </p>
              <p className="text-base">
                {user?.firstName} {user?.lastName}
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Correo electrónico
              </p>
              <p className="text-base">{user?.email}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Rol
              </p>
              <p className="text-base">{user?.role?.name || "N/A"}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Nivel de acceso
              </p>
              <p className="text-base">Nivel {user?.role?.level || 0}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Permisos del sistema</CardTitle>
          <CardDescription>
            Módulos y acciones a las que tienes acceso
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {user?.permissions?.map((permission) => (
              <span
                key={permission}
                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary dark:bg-primary/20"
              >
                {permission}
              </span>
            )) || (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                No tienes permisos adicionales asignados.
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
