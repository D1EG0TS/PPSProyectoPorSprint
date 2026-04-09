"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { inventoryApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  location?: string;
  category: { name: string };
  warehouse?: { name: string };
}

interface Category {
  id: string;
  name: string;
  slug: string;
  type: string;
}

interface Stats {
  totalItems: number;
  lowStock: number;
  outOfStock: number;
  totalWarehouses: number;
}

interface Warehouse {
  id: string;
  name: string;
  code: string;
}

export default function ToolsPage() {
  const router = useRouter();
  const { user, accessToken, isAuthenticated } = useAuthStore();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    sku: "",
    barcode: "",
    description: "",
    categoryId: "",
    unit: "pza",
    minStock: 0,
    purchasePrice: "",
    warehouseId: "",
    location: "",
    requiresTracking: true,
  });

  const [warehouses, setWarehouses] = useState<
    Array<{ id: string; name: string; code: string }>
  >([]);

  const userRoleLevel = user?.role?.level ?? 999;
  const canViewInventory = (user?.permissions || []).some((p: string) =>
    p.startsWith("inventory:"),
  );
  const canCreateInventory = (user?.permissions || []).includes(
    "inventory:create",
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
      const [itemsRes, catRes, whRes, statsRes] = (await Promise.all([
        inventoryApi.list({ type: "tool", limit: "100" }, accessToken),
        inventoryApi.getCategories(accessToken),
        inventoryApi.getWarehouses(accessToken),
        inventoryApi.getStats(accessToken),
      ])) as [
        { success: boolean; data: { items: InventoryItem[] } },
        { success: boolean; data: Category[] },
        { success: boolean; data: Warehouse[] },
        { success: boolean; data: Stats },
      ];

      if (itemsRes.success) setItems(itemsRes.data.items);
      if (catRes.success) {
        const toolCats = catRes.data.filter((c: Category) => c.type === "tool");
        setCategories(toolCats);
        if (toolCats.length > 0)
          setFormData((prev) => ({ ...prev, categoryId: toolCats[0].id }));
      }
      if (whRes.success) setWarehouses(whRes.data);
      if (statsRes.success) setStats(statsRes.data);
    } catch (err) {
      console.error("Error loading tools:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;

    try {
      const payload = {
        ...formData,
        type: "tool",
        minStock: parseInt(formData.minStock.toString()) || 0,
        purchasePrice: formData.purchasePrice
          ? parseFloat(formData.purchasePrice.toString())
          : undefined,
      };

      const response = (await inventoryApi.create(payload, accessToken)) as {
        success: boolean;
        error?: { message: string };
      };
      if (response.success) {
        setShowForm(false);
        setFormData({
          name: "",
          sku: "",
          barcode: "",
          description: "",
          categoryId: categories[0]?.id || "",
          unit: "pza",
          minStock: 0,
          purchasePrice: "",
          warehouseId: "",
          location: "",
          requiresTracking: true,
        });
        loadData();
      } else {
        alert(response.error?.message || "Error al crear herramienta");
      }
    } catch (err) {
      console.error("Error:", err);
    }
  };

  const filteredItems = items.filter(
    (item) =>
      (item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.sku.toLowerCase().includes(search.toLowerCase())) &&
      (!selectedCategory || item.category?.name === selectedCategory),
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
          <h1 className="text-2xl font-bold">Inventario de Herramientas</h1>
          <p className="text-muted-foreground">
            Gestión de herramientas manuales y eléctricas
          </p>
        </div>
        {canCreateInventory && userRoleLevel <= 2 && (
          <Button onClick={() => setShowForm(true)}>
            <Icon name="plus" className="mr-2 h-4 w-4" />
            Nueva Herramienta
          </Button>
        )}
      </div>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">
                Total Herramientas
              </CardTitle>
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

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>Nueva Herramienta</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nombre *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    required
                    placeholder="Destornillador Phillips"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sku">SKU *</Label>
                  <Input
                    id="sku"
                    value={formData.sku}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        sku: e.target.value.toUpperCase(),
                      })
                    }
                    required
                    placeholder="HERR-DEST-PH-001"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="category">Categoría *</Label>
                  <select
                    id="category"
                    className="w-full border rounded-md px-3 py-2 bg-background"
                    value={formData.categoryId}
                    onChange={(e) =>
                      setFormData({ ...formData, categoryId: e.target.value })
                    }
                    required
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="unit">Unidad</Label>
                  <select
                    id="unit"
                    className="w-full border rounded-md px-3 py-2 bg-background"
                    value={formData.unit}
                    onChange={(e) =>
                      setFormData({ ...formData, unit: e.target.value })
                    }
                  >
                    <option value="pza">Pieza</option>
                    <option value="jgo">Juego</option>
                    <option value="set">Set</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="minStock">Stock Mínimo</Label>
                  <Input
                    id="minStock"
                    type="number"
                    min="0"
                    value={formData.minStock}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        minStock: parseInt(e.target.value) || 0,
                      })
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="warehouse">Almacén</Label>
                  <select
                    id="warehouse"
                    className="w-full border rounded-md px-3 py-2 bg-background"
                    value={formData.warehouseId}
                    onChange={(e) =>
                      setFormData({ ...formData, warehouseId: e.target.value })
                    }
                  >
                    <option value="">Seleccionar</option>
                    {warehouses.map((wh) => (
                      <option key={wh.id} value={wh.id}>
                        {wh.name} ({wh.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location">Ubicación</Label>
                  <Input
                    id="location"
                    value={formData.location}
                    onChange={(e) =>
                      setFormData({ ...formData, location: e.target.value })
                    }
                    placeholder="Estante A-1"
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <Button type="submit">
                  <Icon name="plus" className="mr-2 h-4 w-4" />
                  Guardar
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowForm(false)}
                >
                  Cancelar
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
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
            <select
              className="border rounded-md px-3 py-2 bg-background"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="">Todas las categorías</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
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
                  <th className="text-left p-3">Ubicación</th>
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
                    <td className="p-3 text-sm text-muted-foreground">
                      {item.location || "-"}
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          title="Ver QR"
                          onClick={() =>
                            router.push(
                              `/inventory/tools/${item.id}?showQR=true`,
                            )
                          }
                        >
                          <Icon name="qr-code" className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            router.push(`/inventory/tools/${item.id}`)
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
                      colSpan={6}
                      className="p-8 text-center text-muted-foreground"
                    >
                      No se encontraron herramientas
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
