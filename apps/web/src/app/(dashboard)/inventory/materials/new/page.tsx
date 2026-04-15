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

interface Unit {
  id: string;
  name: string;
  abbreviation: string;
}

interface FormErrors {
  [key: string]: string;
}

export default function NewMaterialPage() {
  const router = useRouter();
  const { user, accessToken, isAuthenticated } = useAuthStore();
  const [parentCategories, setParentCategories] = useState<Category[]>([]);
  const [subCategories, setSubCategories] = useState<Category[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    name: "",
    sku: "",
    barcode: "",
    description: "",
    categoryId: "",
    subCategoryId: "",
    type: "material",
    unit: "",
    unitEquivalence: "",
    minStock: 0,
    maxStock: "",
    purchasePrice: "",
    salePrice: "",
    requiresTracking: false,
    trackingType: "" as "BATCH" | "SERIAL" | "",
    hasExpiration: false,
    defaultShelfLife: "",
    serialPattern: "",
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
      const [catRes, unitRes] = (await Promise.all([
        inventoryApi.getCategories(accessToken),
        inventoryApi.getUnits(accessToken),
      ])) as [
        { success: boolean; data: Category[] },
        { success: boolean; data: Unit[] },
      ];

      if (catRes.success) {
        const materialCats = catRes.data.filter(
          (c: Category) => c.type === "material",
        );

        // Organizar jerarquía
        const parents = materialCats.filter((c) => !c.parentId);
        const children = materialCats.filter((c) => c.parentId);

        // Agregar hijos a cada padre
        const parentsWithChildren = parents.map((parent) => ({
          ...parent,
          children: children.filter((c) => c.parentId === parent.id),
        }));

        setParentCategories(parentsWithChildren);
      }

      if (unitRes.success && unitRes.data.length > 0) {
        setUnits(unitRes.data);
        const defaultUnit = unitRes.data.find(
          (u: Unit) => u.abbreviation === "pza",
        );
        if (defaultUnit) {
          setFormData((prev) => ({ ...prev, unit: defaultUnit.abbreviation }));
        }
      }
    } catch (err) {
      console.error("Error loading data:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleParentCategoryChange = (parentId: string) => {
    setFormData((prev) => ({
      ...prev,
      categoryId: parentId,
      subCategoryId: "",
    }));

    const parent = parentCategories.find((c) => c.id === parentId);
    if (parent?.children) {
      setSubCategories(parent.children);
    } else {
      setSubCategories([]);
    }

    // Limpiar error si existe
    if (errors.categoryId) {
      setErrors((prev) => ({ ...prev, categoryId: "" }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    // Validaciones básicas
    if (!formData.name.trim()) {
      newErrors.name = "El nombre es obligatorio";
    }

    if (!formData.sku.trim()) {
      newErrors.sku = "El SKU es obligatorio";
    } else if (!/^[A-Z0-9\-_]+$/.test(formData.sku)) {
      newErrors.sku =
        "SKU solo puede contener mayúsculas, números, guiones y guiones bajos";
    }

    if (!formData.categoryId) {
      newErrors.categoryId = "La categoría es obligatoria";
    }

    if (!formData.unit) {
      newErrors.unit = "La unidad de medida es obligatoria";
    }

    // Validaciones de seguimiento
    if (formData.requiresTracking) {
      if (!formData.trackingType) {
        newErrors.trackingType = "Debes seleccionar el tipo de seguimiento";
      }

      if (formData.trackingType === "BATCH" && formData.hasExpiration) {
        const shelfLife = parseInt(formData.defaultShelfLife);
        if (!formData.defaultShelfLife || isNaN(shelfLife) || shelfLife < 1) {
          newErrors.defaultShelfLife = "La vida útil debe ser al menos 1 día";
        }
        if (shelfLife > 3650) {
          newErrors.defaultShelfLife =
            "La vida útil no puede exceder 3650 días (10 años)";
        }
      }

      if (formData.trackingType === "SERIAL" && formData.serialPattern) {
        const validMarkers = [
          "{YYYY}",
          "{YY}",
          "{MM}",
          "{DD}",
          "{#}",
          "{##}",
          "{###}",
          "{####}",
        ];
        const hasValidMarker = validMarkers.some((marker) =>
          formData.serialPattern.includes(marker),
        );
        if (!hasValidMarker) {
          newErrors.serialPattern =
            "Patrón inválido. Use marcadores como {YYYY} o {####}";
        }
      }
    }

    // Validaciones de stock
    if (formData.maxStock) {
      const maxStock = parseInt(formData.maxStock);
      if (!isNaN(maxStock) && maxStock <= formData.minStock) {
        newErrors.maxStock = "El stock máximo debe ser mayor que el mínimo";
      }
    }

    // Validaciones de precio
    if (formData.purchasePrice && formData.salePrice) {
      const purchasePrice = parseFloat(formData.purchasePrice);
      const salePrice = parseFloat(formData.salePrice);
      if (
        !isNaN(purchasePrice) &&
        !isNaN(salePrice) &&
        salePrice <= purchasePrice
      ) {
        newErrors.salePrice =
          "El precio de venta debe ser mayor que el de compra";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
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

    if (!validateForm()) {
      return;
    }

    if (!accessToken) return;

    setSaving(true);

    try {
      const payload = {
        ...formData,
        unitEquivalence: formData.unitEquivalence
          ? parseFloat(formData.unitEquivalence)
          : undefined,
        maxStock: formData.maxStock ? parseInt(formData.maxStock) : undefined,
        purchasePrice: formData.purchasePrice
          ? parseFloat(formData.purchasePrice)
          : undefined,
        salePrice: formData.salePrice
          ? parseFloat(formData.salePrice)
          : undefined,
        defaultShelfLife: formData.defaultShelfLife
          ? parseInt(formData.defaultShelfLife)
          : undefined,
      };

      let finalImageUrl = formData.imageUrl;

      if (selectedImage) {
        const itemRes = (await inventoryApi.create(
          { ...payload, imageUrl: "" },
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
      } else {
        const response = (await inventoryApi.create(payload, accessToken)) as {
          success: boolean;
          message?: string;
          error?: { message: string; code?: string };
        };

        if (!response.success) {
          setError(
            response.message ||
              response.error?.message ||
              "Error al crear el material",
          );
          setSaving(false);
          return;
        }
      }

      router.push("/inventory/materials");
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
    <div className="max-w-4xl">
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
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Sección: Información Básica */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium border-b pb-2">
                Información Básica
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">
                    Nombre <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder="Cable THW 12 AWG"
                    className={errors.name ? "border-red-500" : ""}
                  />
                  {errors.name && (
                    <p className="text-sm text-red-500">{errors.name}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sku">
                    SKU <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="sku"
                    value={formData.sku}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        sku: e.target.value.toUpperCase(),
                      })
                    }
                    placeholder="ELC-CAB-THW-12"
                    className={errors.sku ? "border-red-500" : ""}
                  />
                  {errors.sku && (
                    <p className="text-sm text-red-500">{errors.sku}</p>
                  )}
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
                  <Label htmlFor="unit">
                    Unidad de Medida <span className="text-red-500">*</span>
                  </Label>
                  <select
                    id="unit"
                    className={`w-full border rounded-md px-3 py-2 bg-background ${
                      errors.unit ? "border-red-500" : ""
                    }`}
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
                  {errors.unit && (
                    <p className="text-sm text-red-500">{errors.unit}</p>
                  )}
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
            </div>

            {/* Sección: Clasificación */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium border-b pb-2">
                Clasificación
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="parentCategory">
                    Categoría Principal <span className="text-red-500">*</span>
                  </Label>
                  <select
                    id="parentCategory"
                    className={`w-full border rounded-md px-3 py-2 bg-background ${
                      errors.categoryId ? "border-red-500" : ""
                    }`}
                    value={formData.categoryId}
                    onChange={(e) => handleParentCategoryChange(e.target.value)}
                  >
                    <option value="">Seleccionar categoría</option>
                    {parentCategories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  {errors.categoryId && (
                    <p className="text-sm text-red-500">{errors.categoryId}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="subCategory">Subcategoría</Label>
                  <select
                    id="subCategory"
                    className="w-full border rounded-md px-3 py-2 bg-background"
                    value={formData.subCategoryId}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        subCategoryId: e.target.value,
                      })
                    }
                    disabled={subCategories.length === 0}
                  >
                    <option value="">
                      {subCategories.length === 0
                        ? "Sin subcategorías disponibles"
                        : "Seleccionar subcategoría"}
                    </option>
                    {subCategories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  {formData.subCategoryId && (
                    <p className="text-xs text-muted-foreground">
                      Se guardará como subcategoría para búsquedas avanzadas
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Sección: Stock y Precios */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium border-b pb-2">
                Stock y Precios
              </h3>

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
                    className={errors.maxStock ? "border-red-500" : ""}
                  />
                  {errors.maxStock && (
                    <p className="text-sm text-red-500">{errors.maxStock}</p>
                  )}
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
                      setFormData({
                        ...formData,
                        purchasePrice: e.target.value,
                      })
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
                    className={errors.salePrice ? "border-red-500" : ""}
                  />
                  {errors.salePrice && (
                    <p className="text-sm text-red-500">{errors.salePrice}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Sección: Seguimiento y Control */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium border-b pb-2">
                Seguimiento y Control
              </h3>

              <div
                className={`flex items-start space-x-3 p-4 border rounded-lg transition-colors ${
                  formData.requiresTracking
                    ? "bg-primary/5 border-primary/20"
                    : "bg-muted/30"
                }`}
              >
                <input
                  type="checkbox"
                  id="requiresTracking"
                  checked={formData.requiresTracking}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setFormData({
                      ...formData,
                      requiresTracking: checked,
                      trackingType: checked ? formData.trackingType : "",
                      hasExpiration: false,
                      defaultShelfLife: "",
                      serialPattern: "",
                    });
                    if (errors.trackingType) {
                      setErrors((prev) => ({ ...prev, trackingType: "" }));
                    }
                  }}
                  className="h-5 w-5 mt-0.5"
                />
                <div className="flex-1">
                  <Label
                    htmlFor="requiresTracking"
                    className="font-medium text-base cursor-pointer"
                  >
                    Requiere seguimiento de lote o número de serie
                  </Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    Activa esta opción para materiales que necesitan control de:
                    <span className="block mt-1 ml-4">
                      • <strong>Lotes:</strong> Para productos con fecha de
                      caducidad o producción por lotes
                      <br />• <strong>Número de serie:</strong> Para equipos o
                      herramientas con identificador único
                    </span>
                  </p>
                </div>
              </div>

              {/* Formulario condicional de seguimiento */}
              {formData.requiresTracking && (
                <div className="border rounded-lg p-6 space-y-6 bg-muted/20">
                  <h4 className="font-medium flex items-center gap-2 text-primary">
                    <Icon name="activity" className="h-5 w-5" />
                    Configuración de Seguimiento
                  </h4>

                  {/* Tipo de seguimiento */}
                  <div className="space-y-3">
                    <Label>
                      Tipo de Seguimiento{" "}
                      <span className="text-red-500">*</span>
                    </Label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <label
                        className={`flex items-start gap-3 p-4 border rounded-lg cursor-pointer transition-all ${
                          formData.trackingType === "BATCH"
                            ? "border-primary bg-primary/5"
                            : "hover:border-primary/50"
                        }`}
                      >
                        <input
                          type="radio"
                          name="trackingType"
                          value="BATCH"
                          checked={formData.trackingType === "BATCH"}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              trackingType: e.target.value as
                                | "BATCH"
                                | "SERIAL",
                              hasExpiration: false,
                              serialPattern: "",
                            })
                          }
                          className="h-4 w-4 mt-1"
                        />
                        <div>
                          <div className="font-medium">Por Lote</div>
                          <p className="text-sm text-muted-foreground">
                            Agrupa unidades por número de lote. Ideal para
                            materiales con caducidad.
                          </p>
                        </div>
                      </label>

                      <label
                        className={`flex items-start gap-3 p-4 border rounded-lg cursor-pointer transition-all ${
                          formData.trackingType === "SERIAL"
                            ? "border-primary bg-primary/5"
                            : "hover:border-primary/50"
                        }`}
                      >
                        <input
                          type="radio"
                          name="trackingType"
                          value="SERIAL"
                          checked={formData.trackingType === "SERIAL"}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              trackingType: e.target.value as
                                | "BATCH"
                                | "SERIAL",
                              hasExpiration: false,
                              defaultShelfLife: "",
                            })
                          }
                          className="h-4 w-4 mt-1"
                        />
                        <div>
                          <div className="font-medium">Por Número de Serie</div>
                          <p className="text-sm text-muted-foreground">
                            Cada unidad tiene un identificador único. Ideal para
                            equipos y herramientas.
                          </p>
                        </div>
                      </label>
                    </div>
                    {errors.trackingType && (
                      <p className="text-sm text-red-500">
                        {errors.trackingType}
                      </p>
                    )}
                  </div>

                  {/* Campos para LOTE */}
                  {formData.trackingType === "BATCH" && (
                    <div className="space-y-4 border-t pt-4">
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          id="hasExpiration"
                          checked={formData.hasExpiration}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              hasExpiration: e.target.checked,
                              defaultShelfLife: e.target.checked
                                ? formData.defaultShelfLife
                                : "",
                            })
                          }
                          className="h-4 w-4 mt-1"
                        />
                        <div className="flex-1">
                          <Label
                            htmlFor="hasExpiration"
                            className="font-medium cursor-pointer"
                          >
                            Requiere control de caducidad
                          </Label>
                          <p className="text-sm text-muted-foreground">
                            Activa esta opción si el material tiene fecha de
                            vencimiento (ej: químicos, EPP)
                          </p>
                        </div>
                      </div>

                      {formData.hasExpiration && (
                        <div className="space-y-2 pl-7">
                          <Label htmlFor="defaultShelfLife">
                            Vida útil por defecto (días){" "}
                            <span className="text-red-500">*</span>
                          </Label>
                          <Input
                            id="defaultShelfLife"
                            type="number"
                            min="1"
                            max="3650"
                            placeholder="Ej: 365 (1 año)"
                            value={formData.defaultShelfLife}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                defaultShelfLife: e.target.value,
                              })
                            }
                            className={
                              errors.defaultShelfLife ? "border-red-500" : ""
                            }
                          />
                          {errors.defaultShelfLife ? (
                            <p className="text-sm text-red-500">
                              {errors.defaultShelfLife}
                            </p>
                          ) : (
                            <p className="text-xs text-muted-foreground">
                              Tiempo en días antes de que el producto venza. Se
                              usará como valor por defecto al crear lotes.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Campos para SERIE */}
                  {formData.trackingType === "SERIAL" && (
                    <div className="space-y-4 border-t pt-4">
                      <div className="space-y-2">
                        <Label htmlFor="serialPattern">
                          Patrón de Número de Serie
                        </Label>
                        <Input
                          id="serialPattern"
                          placeholder="Ej: SN-{YYYY}-{####}"
                          value={formData.serialPattern}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              serialPattern: e.target.value,
                            })
                          }
                          className={
                            errors.serialPattern ? "border-red-500" : ""
                          }
                        />
                        {errors.serialPattern ? (
                          <p className="text-sm text-red-500">
                            {errors.serialPattern}
                          </p>
                        ) : (
                          <div className="text-xs text-muted-foreground space-y-1">
                            <p>Marcadores disponibles:</p>
                            <ul className="ml-4 space-y-0.5">
                              <li>
                                <code>{`{YYYY}`}</code> = Año completo (2024)
                              </li>
                              <li>
                                <code>{`{YY}`}</code> = Año corto (24)
                              </li>
                              <li>
                                <code>{`{MM}`}</code> = Mes (01-12)
                              </li>
                              <li>
                                <code>{`{DD}`}</code> = Día (01-31)
                              </li>
                              <li>
                                <code>{`{###}`}</code> = Número secuencial (3
                                dígitos)
                              </li>
                              <li>
                                <code>{`{####}`}</code> = Número secuencial (4
                                dígitos)
                              </li>
                            </ul>
                            <p className="mt-2">
                              Si no especificas un patrón, se generará
                              automáticamente.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Sección: Imagen */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium border-b pb-2">Imagen</h3>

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

            {/* Errores generales */}
            {error && (
              <div className="p-4 rounded-lg bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400">
                <div className="flex items-center gap-2">
                  <Icon name="help" className="h-5 w-5" />
                  <span>{error}</span>
                </div>
              </div>
            )}

            {/* Botones de acción */}
            <div className="flex gap-4 pt-4 border-t">
              <Button
                type="submit"
                disabled={saving || uploadingImage}
                size="lg"
              >
                {saving || uploadingImage ? (
                  <>
                    <Icon name="loader" className="mr-2 h-4 w-4 animate-spin" />
                    {uploadingImage ? "Subiendo imagen..." : "Guardando..."}
                  </>
                ) : (
                  <>
                    <Icon name="save" className="mr-2 h-4 w-4" />
                    Guardar Material
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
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
