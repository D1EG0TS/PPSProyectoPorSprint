"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { inventoryApi } from "@/lib/api";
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

interface Category {
  id: string;
  name: string;
  slug: string;
  type: string;
}

interface Warehouse {
  id: string;
  name: string;
  code: string;
}

const MATERIAL_TYPES = [
  { value: "material", label: "Material" },
  { value: "tool", label: "Herramienta" },
  { value: "measurement", label: "Equipo de Medición" },
  { value: "epp", label: "EPP" },
  { value: "it", label: "Activo Informático" },
];

const UNITS = [
  { value: "pza", label: "Pieza" },
  { value: "kg", label: "Kilogramo" },
  { value: "m", label: "Metro" },
  { value: "kg", label: "Kilogramo" },
  { value: "l", label: "Litro" },
  { value: "gal", label: "Galón" },
  { value: "par", label: "Par" },
  { value: "jgo", label: "Juego" },
  { value: "caja", label: "Caja" },
  { value: "rollo", label: "Rollo" },
  { value: "pack", label: "Pack" },
];

export default function NewMaterialPage() {
  const router = useRouter();
  const { user, accessToken, isAuthenticated } = useAuthStore();
  const [categories, setCategories] = useState<Category[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    sku: "",
    barcode: "",
    description: "",
    categoryId: "",
    type: "material",
    unit: "pza",
    unitEquivalence: "",
    minStock: 0,
    maxStock: "",
    purchasePrice: "",
    salePrice: "",
    warehouseId: "",
    location: "",
    requiresTracking: false,
  });

  const userRoleLevel = user?.role?.level ?? 999;
  const canCreateInventory = (user?.permissions || []).includes(
    "inventory:create",
  );

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }

    if (!canCreateInventory && userRoleLevel > 2) {
      router.push("/inventory/materials");
      return;
    }

    loadData();
  }, [isAuthenticated, canCreateInventory, userRoleLevel]);

  const loadData = async () => {
    if (!accessToken) return;

    try {
      const [catRes, whRes] = (await Promise.all([
        inventoryApi.getCategories(accessToken),
        inventoryApi.getWarehouses(accessToken),
      ])) as [
        { success: boolean; data: Category[] },
        { success: boolean; data: Warehouse[] },
      ];

      if (catRes.success) {
        const cats = catRes.data.filter((c: Category) => c.type === "material");
        setCategories(cats);
        if (cats.length > 0) {
          setFormData((prev) => ({ ...prev, categoryId: cats[0].id }));
        }
      }
      if (whRes.success) {
        setWarehouses(whRes.data);
        if (whRes.data.length > 0) {
          setFormData((prev) => ({ ...prev, warehouseId: whRes.data[0].id }));
        }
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

    if (!accessToken) return;

    if (!formData.name || !formData.sku || !formData.categoryId) {
      setError("Los campos nombre, SKU y categoría son obligatorios");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        ...formData,
        unitEquivalence: formData.unitEquivalence
          ? parseFloat(formData.unitEquivalence.toString())
          : undefined,
        minStock: parseFloat(formData.minStock.toString()) || 0,
        maxStock: formData.maxStock
          ? parseFloat(formData.maxStock.toString())
          : undefined,
        purchasePrice: formData.purchasePrice
          ? parseFloat(formData.purchasePrice.toString())
          : undefined,
        salePrice: formData.salePrice
          ? parseFloat(formData.salePrice.toString())
          : undefined,
      };

      const response = (await inventoryApi.create(payload, accessToken)) as {
        success: boolean;
        message?: string;
        error?: { message: string };
      };

      if (response.success) {
        router.push("/inventory/materials");
      } else {
        setError(
          response.message ||
            response.error?.message ||
            "Error al crear el material",
        );
      }
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : "Error de conexión";
      setError(errorMessage);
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

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={() => router.push("/inventory/materials")}
        >
          <Icon name="chevron-right" className="mr-2 h-4 w-4 rotate-180" />
          Volver a materiales
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Nuevo Material</CardTitle>
          <CardDescription>
            Registrar un nuevo material en el inventario
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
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
                  placeholder="Cable THW 12 AWG"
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
                  placeholder="ELC-CAB-THW-12"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="barcode">Código de Barras</Label>
                <Input
                  id="barcode"
                  value={formData.barcode}
                  onChange={(e) =>
                    setFormData({ ...formData, barcode: e.target.value })
                  }
                  placeholder="7501234567890"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="type">Tipo</Label>
                <select
                  id="type"
                  className="w-full border rounded-md px-3 py-2 bg-background"
                  value={formData.type}
                  onChange={(e) =>
                    setFormData({ ...formData, type: e.target.value })
                  }
                >
                  {MATERIAL_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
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
                  {UNITS.map((u) => (
                    <option key={u.value} value={u.value}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  <option value="">Seleccionar categoría</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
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
                  <option value="">Seleccionar almacén</option>
                  {warehouses.map((wh) => (
                    <option key={wh.id} value={wh.id}>
                      {wh.name} ({wh.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Descripción</Label>
              <textarea
                id="description"
                className="w-full border rounded-md px-3 py-2 bg-background min-h-[80px]"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Descripción detallada del material..."
              />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label htmlFor="minStock">Stock Mínimo</Label>
                <Input
                  id="minStock"
                  type="number"
                  min="0"
                  step="1"
                  value={formData.minStock}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      minStock: parseInt(e.target.value) || 0,
                    })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="maxStock">Stock Máximo</Label>
                <Input
                  id="maxStock"
                  type="number"
                  min="0"
                  step="1"
                  value={formData.maxStock}
                  onChange={(e) =>
                    setFormData({ ...formData, maxStock: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="purchasePrice">Precio Compra</Label>
                <Input
                  id="purchasePrice"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.purchasePrice}
                  onChange={(e) =>
                    setFormData({ ...formData, purchasePrice: e.target.value })
                  }
                  placeholder="0.00"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="salePrice">Precio Venta</Label>
                <Input
                  id="salePrice"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.salePrice}
                  onChange={(e) =>
                    setFormData({ ...formData, salePrice: e.target.value })
                  }
                  placeholder="0.00"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="location">Ubicación</Label>
                <Input
                  id="location"
                  value={formData.location}
                  onChange={(e) =>
                    setFormData({ ...formData, location: e.target.value })
                  }
                  placeholder="Pasillo A, Estante 3"
                />
              </div>
              <div className="flex items-center space-x-2 pt-6">
                <input
                  type="checkbox"
                  id="requiresTracking"
                  checked={formData.requiresTracking}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      requiresTracking: e.target.checked,
                    })
                  }
                  className="h-4 w-4"
                />
                <Label htmlFor="requiresTracking" className="font-normal">
                  Requiere seguimiento de lote/serie
                </Label>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400 text-sm">
                {error}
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
                    <Icon name="plus" className="mr-2 h-4 w-4" />
                    Guardar Material
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/inventory/materials")}
              >
                Cancelar
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
