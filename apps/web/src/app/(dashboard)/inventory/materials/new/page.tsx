"use client";

import { useEffect, useState, useRef } from "react";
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
  parentId?: string;
  children?: Category[];
}

interface Warehouse {
  id: string;
  name: string;
  code: string;
}

interface Unit {
  id: string;
  name: string;
  abbreviation: string;
}

export default function NewMaterialPage() {
  const router = useRouter();
  const { user, accessToken, isAuthenticated } = useAuthStore();
  const [categories, setCategories] = useState<Category[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    name: "",
    sku: "",
    barcode: "",
    description: "",
    categoryId: "",
    type: "material",
    unit: "",
    unitEquivalence: "",
    minStock: 0,
    maxStock: "",
    purchasePrice: "",
    salePrice: "",
    warehouseId: "",
    location: "",
    requiresTracking: false,
    imageUrl: "",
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
      const [catRes, whRes, unitRes] = (await Promise.all([
        inventoryApi.getCategories(accessToken),
        inventoryApi.getWarehouses(accessToken),
        inventoryApi.getUnits(accessToken),
      ])) as [
        { success: boolean; data: Category[] },
        { success: boolean; data: Warehouse[] },
        { success: boolean; data: Unit[] },
      ];

      if (catRes.success) {
        const cats = catRes.data.filter(
          (c: Category) => c.type === "material" && !c.parentId,
        );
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
      if (unitRes.success && unitRes.data.length > 0) {
        setUnits(unitRes.data);
        const defaultUnit = unitRes.data.find(
          (u: Unit) => u.abbreviation === "pza",
        );
        if (defaultUnit) {
          setFormData((prev) => ({ ...prev, unit: defaultUnit.abbreviation }));
        } else {
          setFormData((prev) => ({
            ...prev,
            unit: unitRes.data[0].abbreviation,
          }));
        }
      }
    } catch (err) {
      console.error("Error loading data:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        setError("Por favor selecciona un archivo de imagen válido");
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError("La imagen no debe exceder 5MB");
        return;
      }
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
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
      let finalImageUrl = formData.imageUrl;

      if (selectedImage) {
        const itemRes = (await inventoryApi.create(
          { ...formData, imageUrl: "" },
          accessToken,
        )) as { success: boolean; data?: { id: string } };

        if (!itemRes.success) {
          throw new Error("Error al crear el material");
        }

        const itemId = itemRes.data?.id;
        if (itemId) {
          setUploadingImage(true);
          const uploadRes = await inventoryApi.uploadFile(
            itemId,
            selectedImage,
            "image",
            undefined,
            accessToken,
          );
          if (uploadRes.success) {
            finalImageUrl = uploadRes.data?.url || "";
          }
        }
      }

      if (!selectedImage) {
        const response = (await inventoryApi.create(formData, accessToken)) as {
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
          setSaving(false);
          return;
        }
      } else {
        router.push("/inventory/materials");
      }
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : "Error de conexión";
      setError(errorMessage);
    } finally {
      setSaving(false);
      setUploadingImage(false);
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                <Label htmlFor="unit">Unidad de Medida</Label>
                <select
                  id="unit"
                  className="w-full border rounded-md px-3 py-2 bg-background"
                  value={formData.unit}
                  onChange={(e) =>
                    setFormData({ ...formData, unit: e.target.value })
                  }
                >
                  <option value="">Seleccionar unidad</option>
                  {units.map((u) => (
                    <option key={u.id} value={u.abbreviation}>
                      {u.name} ({u.abbreviation})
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

            <div className="space-y-2">
              <Label>Imagen del Material</Label>
              <div className="flex items-center gap-4">
                <div className="border-2 border-dashed rounded-lg p-4 text-center cursor-pointer hover:border-primary transition-colors relative">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageSelect}
                    className="hidden"
                  />
                  {imagePreview ? (
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="max-h-40 mx-auto rounded"
                    />
                  ) : (
                    <div
                      className="py-8"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Icon
                        name="image"
                        className="mx-auto h-8 w-8 text-muted-foreground mb-2"
                      />
                      <p className="text-sm text-muted-foreground">
                        Clic para seleccionar imagen
                      </p>
                      <p className="text-xs text-muted-foreground">
                        JPG, PNG o WebP (max 5MB)
                      </p>
                    </div>
                  )}
                </div>
                {imagePreview && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedImage(null);
                      setImagePreview(null);
                      if (fileInputRef.current) {
                        fileInputRef.current.value = "";
                      }
                    }}
                  >
                    <Icon name="trash-2" className="mr-2 h-4 w-4" />
                    Eliminar
                  </Button>
                )}
              </div>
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
              <Button type="submit" disabled={saving || uploadingImage}>
                {saving || uploadingImage ? (
                  <>
                    <Icon name="loader" className="mr-2 h-4 w-4 animate-spin" />
                    {uploadingImage ? "Subiendo imagen..." : "Guardando..."}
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
