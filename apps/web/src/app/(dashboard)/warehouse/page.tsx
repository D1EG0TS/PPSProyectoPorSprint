"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { inventoryApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icons";

interface WarehouseStats {
  totalItems: number;
  outOfStock: number;
  lowStock: number;
  inStock: number;
  itemsWithoutLocation: number;
  locationsStats: {
    totalLocations: number;
    totalAisles: number;
    totalRacks: number;
  };
  locationStockMap: Record<string, number>;
  lowStockItems: Array<{
    id: string;
    name: string;
    sku: string;
    stock: number;
    minStock: number;
  }>;
}

export default function WarehouseDashboardPage() {
  const router = useRouter();
  const { user, accessToken, isAuthenticated } = useAuthStore();
  const [stats, setStats] = useState<WarehouseStats | null>(null);
  const [loading, setLoading] = useState(true);

  const userLevel = user?.role?.level ?? 999;
  const canView = user?.permissions?.some((p) => p.startsWith("warehouse:"));

  useEffect(() => {
    if (!isAuthenticated) router.push("/login");
    else if (!canView && userLevel > 2) router.push("/dashboard");
  }, [isAuthenticated, canView, userLevel]);

  useEffect(() => {
    if (accessToken && canView && userLevel <= 2) {
      loadData();
    }
  }, [accessToken, canView, userLevel]);

  const loadData = async () => {
    if (!accessToken) return;
    try {
      const res = (await inventoryApi.getWarehouseStats(accessToken)) as {
        success: boolean;
        data: WarehouseStats;
      };
      if (res.success) {
        setStats(res.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !stats) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Icon name="loader" className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const navigateTo = (path: string) => {
    router.push(path);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Panel de Almacén</h1>
        <p className="text-muted-foreground">Resumen del módulo de almacén</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card
          className="cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => navigateTo("/warehouse/locations")}
        >
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded">
                <Icon name="warehouse" className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {stats.locationsStats.totalLocations}
                </p>
                <p className="text-sm text-muted-foreground">Almacenes</p>
              </div>
            </div>
            <div className="mt-2 text-xs text-muted-foreground">
              {stats.locationsStats.totalAisles} pasillos |{" "}
              {stats.locationsStats.totalRacks} racks
            </div>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => navigateTo("/warehouse/assign")}
        >
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 rounded">
                <Icon name="map-pin" className="h-6 w-6 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {stats.itemsWithoutLocation}
                </p>
                <p className="text-sm text-muted-foreground">Sin ubicación</p>
              </div>
            </div>
            <div className="mt-2 text-xs text-muted-foreground">
              Items esperando asignación
            </div>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => navigateTo("/inventory/movements")}
        >
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded">
                <Icon name="package" className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.inStock}</p>
                <p className="text-sm text-muted-foreground">Con stock</p>
              </div>
            </div>
            <div className="mt-2 text-xs text-muted-foreground">
              de {stats.totalItems} items totales
            </div>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => navigateTo("/inventory/movements")}
        >
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-100 rounded">
                <Icon name="alert-triangle" className="h-6 w-6 text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.lowStock}</p>
                <p className="text-sm text-muted-foreground">Stock bajo</p>
              </div>
            </div>
            <div className="mt-2 text-xs text-muted-foreground">
              {stats.outOfStock} sin stock
            </div>
          </CardContent>
        </Card>
      </div>

      {stats.lowStockItems.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Icon name="alert-triangle" className="h-5 w-5 text-red-500" />
              Items con stock bajo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left p-3 font-medium">SKU</th>
                    <th className="text-left p-3 font-medium">Nombre</th>
                    <th className="text-right p-3 font-medium">Stock Actual</th>
                    <th className="text-right p-3 font-medium">Stock Mínimo</th>
                    <th className="p-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {stats.lowStockItems.map((item) => (
                    <tr key={item.id} className="border-t hover:bg-muted/50">
                      <td className="p-3 font-mono text-sm">{item.sku}</td>
                      <td className="p-3">{item.name}</td>
                      <td className="p-3 text-right">
                        <span
                          className={
                            item.stock === 0
                              ? "text-red-600 font-bold"
                              : "text-amber-600 font-bold"
                          }
                        >
                          {item.stock}
                        </span>
                      </td>
                      <td className="p-3 text-right text-muted-foreground">
                        {item.minStock}
                      </td>
                      <td className="p-3">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            router.push(`/inventory/materials/${item.id}`)
                          }
                        >
                          Ver
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {Object.keys(stats.locationStockMap).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Icon name="warehouse" className="h-5 w-5" />
              Stock por almacén
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Object.entries(stats.locationStockMap).map(([location, qty]) => (
                <div key={location} className="p-3 bg-muted/50 rounded">
                  <p className="font-medium">{location}</p>
                  <p className="text-2xl font-bold">{qty}</p>
                  <p className="text-xs text-muted-foreground">unidades</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex gap-4">
        <Button onClick={() => navigateTo("/warehouse/locations")}>
          <Icon name="map-pin" className="mr-2 h-4 w-4" />
          Gestionar Ubicaciones
        </Button>
        <Button
          variant="outline"
          onClick={() => navigateTo("/warehouse/assign")}
        >
          <Icon name="package" className="mr-2 h-4 w-4" />
          Asignar Ubicaciones
        </Button>
        <Button
          variant="outline"
          onClick={() => navigateTo("/inventory/movements")}
        >
          <Icon name="arrows-left-right" className="mr-2 h-4 w-4" />
          Movimientos
        </Button>
      </div>
    </div>
  );
}
