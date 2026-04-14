"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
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
import { LocationSelector } from "@/components/ui/location-selector";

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

interface Material {
  id: string;
  name: string;
  sku: string;
  barcode?: string;
  description?: string;
  categoryId: string;
  type: string;
  unit: string;
  currentStock: number;
  minStock: number;
  maxStock?: number;
  purchasePrice?: number;
  salePrice?: number;
  warehouseId?: string;
  location?: string;
  requiresTracking: boolean;
  imageUrl?: string;
  images?: string[];
  documents?: Array<{
    type: string;
    name: string;
    url: string;
  }>;
  category: { name: string };
  warehouse?: { name: string };
  movements?: Array<{
    id: string;
    type: string;
    quantity: number;
    createdAt: string;
  }>;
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
  { value: "l", label: "Litro" },
  { value: "gal", label: "Galón" },
  { value: "par", label: "Par" },
  { value: "jgo", label: "Juego" },
  { value: "caja", label: "Caja" },
  { value: "rollo", label: "Rollo" },
  { value: "pack", label: "Pack" },
];

export default function EditMaterialPage() {
  const router = useRouter();
  const params = useParams();
  const materialId = params.id as string;

  const { user, accessToken, isAuthenticated } = useAuthStore();
  const [categories, setCategories] = useState<Category[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [material, setMaterial] = useState<Material | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [qrCodeData, setQrCodeData] = useState<{
    qrCode: string;
    info: {
      sku: string;
      name: string;
      category: string;
      warehouse: string;
      location: string;
      stock: number;
      unit: string;
      barcode?: string;
    };
  } | null>(null);
  const [loadingQR, setLoadingQR] = useState(false);
  const [auditLogs, setAuditLogs] = useState<
    Array<{
      id: string;
      action: string;
      createdAt: string;
      user?: { name: string; email: string };
      changes?: Record<string, unknown>;
    }>
  >([]);
  const [loadingAudit, setLoadingAudit] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    sku: "",
    barcode: "",
    description: "",
    categoryId: "",
    type: "material",
    unit: "pza",
    minStock: 0,
    maxStock: "",
    purchasePrice: "",
    salePrice: "",
    warehouseId: "",
    location: "",
    requiresTracking: false,
  });

  const userRoleLevel = user?.role?.level ?? 999;
  const canEditInventory = (user?.permissions || []).includes(
    "inventory:update",
  );

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }

    if (!canEditInventory && userRoleLevel > 2) {
      router.push("/inventory/materials");
      return;
    }

    loadData();
  }, [isAuthenticated, canEditInventory, userRoleLevel]);

  const loadData = async () => {
    if (!accessToken || !materialId) return;

    try {
      const matRes = (await inventoryApi.get(materialId, accessToken)) as {
        success: boolean;
        data: Material;
      };
      const catRes = (await inventoryApi.getCategories(accessToken)) as {
        success: boolean;
        data: Category[];
      };
      const whRes = (await inventoryApi.getWarehouses(accessToken)) as {
        success: boolean;
        data: Warehouse[];
      };

      if (matRes.success) {
        setMaterial(matRes.data);
        const mat = matRes.data;
        setFormData({
          name: mat.name,
          sku: mat.sku,
          barcode: mat.barcode || "",
          description: mat.description || "",
          categoryId: mat.categoryId,
          type: mat.type,
          unit: mat.unit,
          minStock: mat.minStock,
          maxStock: mat.maxStock?.toString() || "",
          purchasePrice: mat.purchasePrice?.toString() || "",
          salePrice: mat.salePrice?.toString() || "",
          warehouseId: mat.warehouseId || "",
          location: mat.location || "",
          requiresTracking: mat.requiresTracking,
        });
      }

      if (catRes.success) {
        const cats = catRes.data.filter((c: Category) => c.type === "material");
        setCategories(cats);
      }
      if (whRes.success) {
        setWarehouses(whRes.data);
      }
    } catch (err) {
      console.error("Error loading data:", err);
    } finally {
      setLoading(false);
    }
  };

  const loadQRCode = async () => {
    if (!accessToken || !materialId) return;
    setLoadingQR(true);
    try {
      const res = (await inventoryApi.getQRCode(materialId, accessToken)) as {
        success: boolean;
        data: typeof qrCodeData;
      };
      if (res.success && res.data) {
        setQrCodeData(res.data);
      }
    } catch (err) {
      console.error("Error loading QR code:", err);
    } finally {
      setLoadingQR(false);
    }
  };

  const printQR = () => {
    if (!qrCodeData) return;
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Imprimir QR - ${qrCodeData.info.name}</title>
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 20px; }
            .qr-container { border: 2px solid #000; padding: 20px; display: inline-block; }
            img { max-width: 200px; }
            .info { margin-top: 10px; font-size: 12px; }
            .name { font-weight: bold; font-size: 14px; }
          </style>
        </head>
        <body>
          <div class="qr-container">
            <img src="${qrCodeData.qrCode}" alt="QR Code" />
            <div class="info">
              <div class="name">${qrCodeData.info.name}</div>
              <div>SKU: ${qrCodeData.info.sku}</div>
              <div>Stock: ${qrCodeData.info.stock} ${qrCodeData.info.unit}</div>
              <div>Ubicación: ${qrCodeData.info.location}</div>
            </div>
          </div>
          <script>window.print();</script>
        </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  const loadAuditLog = async () => {
    if (!accessToken || !materialId) return;
    setLoadingAudit(true);
    try {
      const res = (await inventoryApi.getItemAuditLog(
        materialId,
        accessToken,
      )) as {
        success: boolean;
        data: { logs: typeof auditLogs };
      };
      if (res.success && res.data.logs) {
        setAuditLogs(res.data.logs);
      }
    } catch (err) {
      console.error("Error loading audit log:", err);
    } finally {
      setLoadingAudit(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!accessToken || !materialId) return;

    if (!formData.name || !formData.sku || !formData.categoryId) {
      setError("Los campos nombre, SKU y categoría son obligatorios");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        name: formData.name,
        barcode: formData.barcode || undefined,
        description: formData.description || undefined,
        categoryId: formData.categoryId,
        unit: formData.unit,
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
        warehouseId: formData.warehouseId || undefined,
        location: formData.location || undefined,
        requiresTracking: formData.requiresTracking,
      };

      const response = (await inventoryApi.update(
        materialId,
        payload,
        accessToken,
      )) as { success: boolean; message?: string; error?: { message: string } };

      if (response.success) {
        router.push("/inventory/materials");
      } else {
        setError(
          response.message ||
            response.error?.message ||
            "Error al actualizar el material",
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

  if (!material) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">Material no encontrado</p>
        <Button
          variant="link"
          onClick={() => router.push("/inventory/materials")}
        >
          Volver a materiales
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={() => router.push("/inventory/materials")}
        >
          <Icon name="chevron-right" className="mr-2 h-4 w-4 rotate-180" />
          Volver a materiales
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Stock Actual</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {material.currentStock} {material.unit}
            </div>
            <p className="text-xs text-muted-foreground">
              Mín: {material.minStock}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">SKU</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-mono">{material.sku}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Almacén</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">
              {material.warehouse?.name || "Sin asignar"}
            </div>
          </CardContent>
        </Card>
      </div>

      {accessToken && (
        <Card>
          <CardHeader>
            <CardTitle>Ubicación en Almacén</CardTitle>
            <CardDescription>
              Gestiona las ubicaciones donde se almacena este material
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LocationSelector itemId={materialId} token={accessToken} />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>QR y Código de Barras</CardTitle>
            <CardDescription>
              Código QR para identificación del item
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={loadQRCode}
            disabled={loadingQR}
          >
            <Icon name="qr-code" className="mr-2 h-4 w-4" />
            {loadingQR ? "Cargando..." : "Generar QR"}
          </Button>
        </CardHeader>
        {qrCodeData && (
          <CardContent>
            <div className="flex flex-col md:flex-row gap-6 items-center">
              <div className="border p-4 rounded-lg bg-white">
                <img
                  src={qrCodeData.qrCode}
                  alt="QR Code"
                  className="w-40 h-40"
                />
              </div>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="font-medium">Nombre:</span>{" "}
                  {qrCodeData.info.name}
                </div>
                <div>
                  <span className="font-medium">SKU:</span>{" "}
                  {qrCodeData.info.sku}
                </div>
                <div>
                  <span className="font-medium">Categoría:</span>{" "}
                  {qrCodeData.info.category}
                </div>
                <div>
                  <span className="font-medium">Almacén:</span>{" "}
                  {qrCodeData.info.warehouse}
                </div>
                <div>
                  <span className="font-medium">Ubicación:</span>{" "}
                  {qrCodeData.info.location}
                </div>
                <div>
                  <span className="font-medium">Stock:</span>{" "}
                  {qrCodeData.info.stock} {qrCodeData.info.unit}
                </div>
                {qrCodeData.info.barcode && (
                  <div>
                    <span className="font-medium">Barcode:</span>{" "}
                    {qrCodeData.info.barcode}
                  </div>
                )}
              </div>
              <Button onClick={printQR} className="ml-auto">
                <Icon name="printer" className="mr-2 h-4 w-4" />
                Imprimir
              </Button>
            </div>
          </CardContent>
        )}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Editar Material</CardTitle>
          <CardDescription>
            Modificar los datos del material en el inventario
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
                  disabled
                  className="bg-muted"
                  title="El SKU no se puede modificar"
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
                  disabled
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
                    Actualizar Material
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

      {material &&
        ((material.images && material.images.length > 0) ||
          (material.documents && material.documents.length > 0)) && (
          <Card>
            <CardHeader>
              <CardTitle>Imágenes y Documentos</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {material.images && material.images.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2">Imágenes</h4>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
                    {material.images.map((url, idx) => (
                      <div
                        key={idx}
                        className={`relative rounded-lg overflow-hidden border-2 ${url === material.imageUrl ? "border-primary" : "border-transparent"}`}
                      >
                        <img
                          src={url}
                          alt={`Imagen ${idx + 1}`}
                          className="w-full h-20 object-cover"
                        />
                        {url === material.imageUrl && (
                          <div className="absolute top-1 left-1 bg-primary text-white text-xs px-1 rounded">
                            Principal
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {material.documents && material.documents.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2">Documentos</h4>
                  <div className="space-y-1">
                    {material.documents.map((doc, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 p-2 border rounded"
                      >
                        <Icon
                          name="file-text"
                          className="h-4 w-4 text-muted-foreground"
                        />
                        <span className="text-sm">{doc.name}</span>
                        <span className="text-xs text-muted-foreground">
                          ({doc.type})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

      {material.movements && material.movements.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Últimos Movimientos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {material.movements.slice(0, 5).map((m) => (
                <div key={m.id} className="flex justify-between text-sm">
                  <span
                    className={
                      m.type === "IN" ? "text-green-600" : "text-red-600"
                    }
                  >
                    {m.type === "IN" ? "Entrada" : "Salida"}
                  </span>
                  <span>{m.quantity} unidades</span>
                  <span className="text-muted-foreground">
                    {new Date(m.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Historial de Auditoría</CardTitle>
            <CardDescription>
              Registro de cambios y acciones sobre este item
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={loadAuditLog}
            disabled={loadingAudit}
          >
            <Icon name="file-text" className="mr-2 h-4 w-4" />
            {loadingAudit ? "Cargando..." : "Ver Historial"}
          </Button>
        </CardHeader>
        {auditLogs.length > 0 && (
          <CardContent>
            <div className="space-y-3">
              {auditLogs.slice(0, 10).map((log) => (
                <div
                  key={log.id}
                  className="border-l-2 border-primary pl-3 py-1"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded ${
                        log.action === "CREATE"
                          ? "bg-green-100 text-green-800"
                          : log.action === "UPDATE"
                            ? "bg-blue-100 text-blue-800"
                            : log.action === "DELETE"
                              ? "bg-red-100 text-red-800"
                              : log.action === "RESTORE"
                                ? "bg-yellow-100 text-yellow-800"
                                : "bg-gray-100 text-gray-800"
                      }`}
                    >
                      {log.action}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(log.createdAt).toLocaleString("es-MX")}
                    </span>
                    {log.user && (
                      <span className="text-xs text-muted-foreground">
                        por {log.user.name || log.user.email}
                      </span>
                    )}
                  </div>
                  {log.changes && (
                    <pre className="text-xs mt-1 text-muted-foreground whitespace-pre-wrap">
                      {JSON.stringify(log.changes, null, 2)}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
