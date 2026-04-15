"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { inventoryApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Icon } from "@/components/icons";

interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  barcode?: string;
  description?: string;
  type: string;
  unit: string;
  currentStock: number;
  minStock: number;
  maxStock?: number;
  purchasePrice?: number;
  salePrice?: number;
  category: { name: string };
  warehouse?: { name: string };
}

interface Stats {
  totalItems: number;
  lowStock: number;
  outOfStock: number;
  totalWarehouses: number;
}

export default function MaterialsPage() {
  const router = useRouter();
  const { user, accessToken, isAuthenticated } = useAuthStore();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const userRoleLevel = user?.role?.level ?? 999;
  const canViewInventory = (user?.permissions || []).some((p: string) =>
    p.startsWith("inventory:"),
  );
  const canCreateInventory = (user?.permissions || []).includes(
    "inventory:create",
  );
  const canManageMovements = (user?.permissions || []).includes(
    "inventory:movement",
  );

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }

    if (!canViewInventory && userRoleLevel > 2) {
      router.push("/dashboard");
      return;
    }

    loadData();
  }, [isAuthenticated, canViewInventory, userRoleLevel]);

  const loadData = async () => {
    if (!accessToken) return;

    try {
      const [itemsRes, statsRes] = (await Promise.all([
        inventoryApi.list({}, accessToken),
        inventoryApi.getStats(accessToken),
      ])) as [
        { success: boolean; data: { items: InventoryItem[] } },
        { success: boolean; data: Stats },
      ];

      if (itemsRes.success) setItems(itemsRes.data.items);
      if (statsRes.success) setStats(statsRes.data);
    } catch (err) {
      console.error("Error loading inventory:", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredItems = items.filter(
    (item) =>
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.sku.toLowerCase().includes(search.toLowerCase()),
  );

  const getStockStatus = (item: InventoryItem) => {
    if (item.currentStock === 0) return "text-red-500";
    if (item.currentStock <= item.minStock) return "text-yellow-500";
    return "text-green-500";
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
          <h1 className="text-2xl font-bold">Inventario de Materiales</h1>
          <p className="text-muted-foreground">
            Gestión de materiales y consumibles
          </p>
        </div>
        {(canCreateInventory || canManageMovements) && (
          <div className="flex gap-2">
            {canCreateInventory && (
              <Button
                variant="outline"
                onClick={() =>
                  router.push("/inventory/materiales/configuracion")
                }
              >
                <Icon name="settings" className="mr-2 h-4 w-4" />
                Configuración
              </Button>
            )}
            {canCreateInventory && (
              <Button onClick={() => router.push("/inventory/materials/new")}>
                <Icon name="plus" className="mr-2 h-4 w-4" />
                Nuevo Material
              </Button>
            )}
            {canManageMovements && (
              <Button
                variant="outline"
                onClick={() => router.push("/inventory/movements")}
              >
                <Icon name="arrows-left-right" className="mr-2 h-4 w-4" />
                Movimientos
              </Button>
            )}
          </div>
        )}
      </div>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total Items</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalItems}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Stock Bajo</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-500">
                {stats.lowStock}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Sin Stock</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-500">
                {stats.outOfStock}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Almacenes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalWarehouses}</div>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <Input
              placeholder="Buscar por nombre o SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-sm"
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-3">SKU</th>
                  <th className="text-left p-3">Nombre</th>
                  <th className="text-left p-3">Categoría</th>
                  <th className="text-right p-3">Stock</th>
                  <th className="text-right p-3">Mín.</th>
                  <th className="text-right p-3">Precio</th>
                  <th className="text-right p-3">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => (
                  <tr key={item.id} className="border-b hover:bg-muted/50">
                    <td className="p-3 font-mono text-sm">{item.sku}</td>
                    <td className="p-3">{item.name}</td>
                    <td className="p-3">{item.category?.name || "-"}</td>
                    <td
                      className={`p-3 text-right font-medium ${getStockStatus(item)}`}
                    >
                      {item.currentStock} {item.unit}
                    </td>
                    <td className="p-3 text-right text-muted-foreground">
                      {item.minStock} {item.unit}
                    </td>
                    <td className="p-3 text-right">
                      {item.salePrice ? `$${item.salePrice}` : "-"}
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          title="Ver QR"
                          onClick={() =>
                            router.push(
                              `/inventory/materials/${item.id}?showQR=true`,
                            )
                          }
                        >
                          <Icon name="qr-code" className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            router.push(`/inventory/materials/${item.id}`)
                          }
                        >
                          <Icon name="search" className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredItems.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="p-8 text-center text-muted-foreground"
                    >
                      No se encontraron materiales
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
