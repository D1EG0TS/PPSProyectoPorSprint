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

interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  type: string;
  parentId?: string;
  isActive: boolean;
  children?: Category[];
  _count?: { items: number };
}

interface Unit {
  id: string;
  name: string;
  abbreviation: string;
  type: string;
  isDefault: boolean;
  isActive: boolean;
}

const INVENTORY_TYPES = [
  { value: "material", label: "Material" },
  { value: "tool", label: "Herramienta" },
  { value: "measurement", label: "Equipo de Medición" },
  { value: "epp", label: "EPP" },
  { value: "it", label: "Activo Informático" },
  { value: "other", label: "Otro" },
];

const UNIT_TYPES = [
  { value: "count", label: "Conteo (pzas, pares, cajas)" },
  { value: "weight", label: "Peso (kg, g, ton)" },
  { value: "length", label: "Longitud (m, cm, pulg)" },
  { value: "volume", label: "Volumen (l, gal, m3)" },
];

export default function InventoryConfigPage() {
  const router = useRouter();
  const { user, accessToken, isAuthenticated } = useAuthStore();
  const [activeTab, setActiveTab] = useState<"categories" | "units">(
    "categories",
  );
  const [loading, setLoading] = useState(true);

  const userRoleLevel = user?.role?.level ?? 999;
  const canManage = userRoleLevel <= 2;

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    if (!canManage) {
      router.push("/dashboard");
      return;
    }
    setLoading(false);
  }, [isAuthenticated, canManage]);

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
          <h1 className="text-2xl font-bold">Configuración de Inventario</h1>
          <p className="text-muted-foreground">
            Administrar categorías, subcategorías y unidades de medida
          </p>
        </div>
      </div>

      <div className="flex gap-2 border-b">
        <Button
          variant={activeTab === "categories" ? "default" : "ghost"}
          onClick={() => setActiveTab("categories")}
        >
          <Icon name="folder" className="mr-2 h-4 w-4" />
          Categorías y Subcategorías
        </Button>
        <Button
          variant={activeTab === "units" ? "default" : "ghost"}
          onClick={() => setActiveTab("units")}
        >
          <Icon name="list" className="mr-2 h-4 w-4" />
          Unidades de Medida
        </Button>
      </div>

      {activeTab === "categories" && <CategoriesTab canManage={canManage} />}
      {activeTab === "units" && <UnitsTab canManage={canManage} />}
    </div>
  );
}

function CategoriesTab({ canManage }: { canManage: boolean }) {
  const { accessToken } = useAuthStore();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [filterType, setFilterType] = useState("material");
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    description: "",
    type: "material",
    parentId: "",
  });

  useEffect(() => {
    loadCategories();
  }, [filterType]);

  const loadCategories = async () => {
    if (!accessToken) return;
    try {
      const res = (await inventoryApi.getCategories(accessToken)) as {
        success: boolean;
        data: Category[];
      };
      if (res.success) {
        const filtered = res.data.filter((c) => c.type === filterType);
        setCategories(filtered);
      }
    } catch (err) {
      console.error("Error loading categories:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;

    try {
      const payload = {
        name: formData.name,
        slug: formData.slug || formData.name.toLowerCase().replace(/\s+/g, "-"),
        description: formData.description,
        type: formData.type,
        parentId: formData.parentId || undefined,
      };

      if (editingCategory) {
        await inventoryApi.updateCategory(
          editingCategory.id,
          payload,
          accessToken,
        );
      } else {
        await inventoryApi.createCategory(payload, accessToken);
      }

      setShowForm(false);
      setEditingCategory(null);
      setFormData({
        name: "",
        slug: "",
        description: "",
        type: "material",
        parentId: "",
      });
      loadCategories();
    } catch (err) {
      console.error("Error saving category:", err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!accessToken) return;
    if (!confirm("¿Estás seguro de eliminar esta categoría?")) return;

    try {
      await inventoryApi.deleteCategory(id, accessToken);
      loadCategories();
    } catch (err) {
      console.error("Error deleting category:", err);
    }
  };

  const openEdit = (cat: Category) => {
    setEditingCategory(cat);
    setFormData({
      name: cat.name,
      slug: cat.slug,
      description: cat.description || "",
      type: cat.type,
      parentId: cat.parentId || "",
    });
    setShowForm(true);
  };

  const rootCategories = categories.filter((c) => !c.parentId);

  return (
    <div className="space-y-4">
      <div className="flex gap-4 items-center">
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="border rounded-md px-3 py-2 bg-background"
        >
          {INVENTORY_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        {canManage && (
          <Button
            onClick={() => {
              setShowForm(true);
              setEditingCategory(null);
              setFormData({
                name: "",
                slug: "",
                description: "",
                type: filterType,
                parentId: "",
              });
            }}
          >
            <Icon name="plus" className="mr-2 h-4 w-4" />
            Nueva Categoría
          </Button>
        )}
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>
              {editingCategory ? "Editar Categoría" : "Nueva Categoría"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Nombre *</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    required
                    placeholder="Ej: Electricidad"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Slug (URL)</Label>
                  <Input
                    value={formData.slug}
                    onChange={(e) =>
                      setFormData({ ...formData, slug: e.target.value })
                    }
                    placeholder="electricidad"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Tipo</Label>
                  <select
                    value={formData.type}
                    onChange={(e) =>
                      setFormData({ ...formData, type: e.target.value })
                    }
                    className="w-full border rounded-md px-3 py-2 bg-background"
                  >
                    {INVENTORY_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Categoría Padre (Subcategoría)</Label>
                  <select
                    value={formData.parentId}
                    onChange={(e) =>
                      setFormData({ ...formData, parentId: e.target.value })
                    }
                    className="w-full border rounded-md px-3 py-2 bg-background"
                  >
                    <option value="">Ninguna (es categoría principal)</option>
                    {rootCategories
                      .filter((c) => c.id !== editingCategory?.id)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Descripción</Label>
                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className="w-full border rounded-md px-3 py-2 bg-background min-h-[60px]"
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit">
                  {editingCategory ? "Actualizar" : "Crear"}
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

      {loading ? (
        <div className="flex items-center justify-center h-32">
          <Icon name="loader" className="animate-spin h-6 w-6 text-primary" />
        </div>
      ) : (
        <div className="space-y-2">
          {rootCategories.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              No hay categorías
            </p>
          ) : (
            rootCategories.map((cat) => (
              <CategoryItem
                key={cat.id}
                category={cat}
                categories={categories}
                onEdit={canManage ? () => openEdit(cat) : undefined}
                onDelete={canManage ? () => handleDelete(cat.id) : undefined}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}

function CategoryItem({
  category,
  categories,
  onEdit,
  onDelete,
}: {
  category: Category;
  categories: Category[];
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const children = categories.filter((c) => c.parentId === category.id);

  return (
    <div className="border rounded-lg">
      <div className="flex items-center justify-between p-4 bg-muted/30">
        <div className="flex items-center gap-3">
          {children.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setExpanded(!expanded)}
            >
              <Icon
                name={expanded ? "chevron-down" : "chevron-right"}
                className="h-4 w-4"
              />
            </Button>
          )}
          <div>
            <p className="font-medium">{category.name}</p>
            <p className="text-sm text-muted-foreground">{category.slug}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">
            {category._count?.items || 0} items
          </span>
          {onEdit && (
            <Button variant="ghost" size="sm" onClick={onEdit}>
              <Icon name="pencil" className="h-4 w-4" />
            </Button>
          )}
          {onDelete && (
            <Button variant="ghost" size="sm" onClick={onDelete}>
              <Icon name="trash-2" className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
      {expanded && children.length > 0 && (
        <div className="pl-8 border-t">
          {children.map((child) => (
            <div
              key={child.id}
              className="flex items-center justify-between p-3 border-b last:border-0"
            >
              <div>
                <p className="font-medium text-sm">{child.name}</p>
                <p className="text-xs text-muted-foreground">{child.slug}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  {child._count?.items || 0} items
                </span>
                {onEdit && (
                  <Button variant="ghost" size="sm" onClick={() => onEdit()}>
                    <Icon name="pencil" className="h-3 w-3" />
                  </Button>
                )}
                {onDelete && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onDelete?.()}
                  >
                    <Icon name="trash-2" className="h-3 w-3" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function UnitsTab({ canManage }: { canManage: boolean }) {
  const { accessToken } = useAuthStore();
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingUnit, setEditingUnit] = useState<Unit | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    abbreviation: "",
    type: "count",
    isDefault: false,
  });

  useEffect(() => {
    loadUnits();
  }, []);

  const loadUnits = async () => {
    if (!accessToken) return;
    try {
      const res = (await inventoryApi.getUnits(accessToken)) as {
        success: boolean;
        data: Unit[];
      };
      if (res.success) setUnits(res.data);
    } catch (err) {
      console.error("Error loading units:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;

    try {
      if (editingUnit) {
        await inventoryApi.updateUnit(editingUnit.id, formData, accessToken);
      } else {
        await inventoryApi.createUnit(formData, accessToken);
      }
      setShowForm(false);
      setEditingUnit(null);
      setFormData({
        name: "",
        abbreviation: "",
        type: "count",
        isDefault: false,
      });
      loadUnits();
    } catch (err) {
      console.error("Error saving unit:", err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!accessToken) return;
    if (!confirm("¿Estás seguro de eliminar esta unidad?")) return;

    try {
      await inventoryApi.deleteUnit(id, accessToken);
      loadUnits();
    } catch (err) {
      console.error("Error deleting unit:", err);
    }
  };

  const openEdit = (unit: Unit) => {
    setEditingUnit(unit);
    setFormData({
      name: unit.name,
      abbreviation: unit.abbreviation,
      type: unit.type,
      isDefault: unit.isDefault,
    });
    setShowForm(true);
  };

  const groupedUnits = units.reduce(
    (acc, unit) => {
      if (!acc[unit.type]) acc[unit.type] = [];
      acc[unit.type].push(unit);
      return acc;
    },
    {} as Record<string, Unit[]>,
  );

  return (
    <div className="space-y-4">
      {canManage && (
        <Button
          onClick={() => {
            setShowForm(true);
            setEditingUnit(null);
            setFormData({
              name: "",
              abbreviation: "",
              type: "count",
              isDefault: false,
            });
          }}
        >
          <Icon name="plus" className="mr-2 h-4 w-4" />
          Nueva Unidad de Medida
        </Button>
      )}

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>
              {editingUnit ? "Editar Unidad" : "Nueva Unidad de Medida"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Nombre *</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    required
                    placeholder="Ej: Pieza"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Abreviatura *</Label>
                  <Input
                    value={formData.abbreviation}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        abbreviation: e.target.value.toLowerCase(),
                      })
                    }
                    required
                    placeholder="Ej: pza"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Tipo</Label>
                  <select
                    value={formData.type}
                    onChange={(e) =>
                      setFormData({ ...formData, type: e.target.value })
                    }
                    className="w-full border rounded-md px-3 py-2 bg-background"
                  >
                    {UNIT_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2 pt-6">
                  <input
                    type="checkbox"
                    id="isDefault"
                    checked={formData.isDefault}
                    onChange={(e) =>
                      setFormData({ ...formData, isDefault: e.target.checked })
                    }
                    className="h-4 w-4"
                  />
                  <Label htmlFor="isDefault" className="font-normal">
                    Unidad predeterminada
                  </Label>
                </div>
              </div>
              <div className="flex gap-2">
                <Button type="submit">
                  {editingUnit ? "Actualizar" : "Crear"}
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

      {loading ? (
        <div className="flex items-center justify-center h-32">
          <Icon name="loader" className="animate-spin h-6 w-6 text-primary" />
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedUnits).map(([type, typeUnits]) => (
            <div key={type}>
              <h3 className="font-medium text-lg mb-2">
                {UNIT_TYPES.find((t) => t.value === type)?.label || type}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                {typeUnits.map((unit) => (
                  <Card key={unit.id} className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{unit.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {unit.abbreviation}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        {unit.isDefault && (
                          <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">
                            Default
                          </span>
                        )}
                        {canManage && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEdit(unit)}
                            >
                              <Icon name="pencil" className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(unit.id)}
                            >
                              <Icon name="trash-2" className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ))}
          {units.length === 0 && (
            <p className="text-muted-foreground text-center py-8">
              No hay unidades de medida
            </p>
          )}
        </div>
      )}
    </div>
  );
}
