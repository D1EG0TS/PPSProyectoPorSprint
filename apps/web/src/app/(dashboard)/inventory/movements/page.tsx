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
import { useToast } from "@/components/ui/toast";

interface Movement {
  id: string;
  type: string;
  quantity: number;
  reference?: string;
  notes?: string;
  status: string;
  createdAt: string;
  item: { id: string; name: string; sku: string; unit: string };
  fromWarehouse?: { id: string; name: string; code: string };
  toWarehouse?: { id: string; name: string; code: string };
}

interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  currentStock: number;
  unit: string;
}

interface Warehouse {
  id: string;
  name: string;
  code: string;
}

type TabType = "entradas" | "salidas" | "traspasos" | "ajustes";

export default function MovementsPage() {
  const router = useRouter();
  const { user, accessToken, isAuthenticated } = useAuthStore();
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>("entradas");
  const [showForm, setShowForm] = useState(false);
  const [formType, setFormType] = useState<"IN" | "OUT" | "TRANSFER">("IN");

  const [items, setItems] = useState<InventoryItem[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);

  const [formData, setFormData] = useState({
    itemId: "",
    quantity: 1,
    warehouseId: "",
    warehouseToId: "",
    reference: "",
    notes: "",
    unitPrice: "",
  });

  const [adjustmentData, setAdjustmentData] = useState({
    itemId: "",
    quantity: 0,
    adjustmentType: "INCREASE",
    reason: "AUDIT",
    notes: "",
  });

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const { toast, showToast, Toast: ToastCmp } = useToast();

  const userLevel = user?.role?.level ?? 999;
  const canViewInventory = (user?.permissions || []).includes("inventory:read");
  const canCreateMovement = (user?.permissions || []).includes(
    "inventory:movement",
  );
  const canCreateAdjustment = (user?.permissions || []).includes(
    "inventory:adjust",
  );
  const canDeleteMovement = (user?.permissions || []).includes(
    "inventory:delete",
  );

  useEffect(() => {
    if (!isAuthenticated) router.push("/login");
    else if (!canViewInventory && userLevel > 2) router.push("/dashboard");
  }, [isAuthenticated, canViewInventory, userLevel]);

  useEffect(() => {
    // Todos con permiso inventory:read o inventory:movement pueden ver movimientos
    if (accessToken && (canViewInventory || canCreateMovement)) {
      loadData();
    }
  }, [activeTab, page, search, accessToken]);

  const loadData = async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const typeMap: Record<TabType, string> = {
        entradas: "IN",
        salidas: "OUT",
        traspasos: "TRANSFER",
        ajustes: "ADJUST",
      };

      const searchParams: Record<string, string> = {
        page: String(page),
        limit: "20",
        type: typeMap[activeTab],
      };
      if (search) {
        searchParams.search = search;
      }

      const [movRes, itemsRes, whRes] = (await Promise.all([
        inventoryApi.listMovements(searchParams, accessToken) as Promise<any>,
        inventoryApi.list({ limit: "100" }, accessToken) as Promise<any>,
        inventoryApi.getWarehouses(accessToken) as Promise<any>,
      ])) as [
        {
          success: boolean;
          data: { movements: Movement[]; pagination: { total: number } };
        },
        { success: boolean; data: { items: InventoryItem[] } },
        { success: boolean; data: Warehouse[] },
      ];

      if (movRes.success) {
        setMovements(movRes.data.movements);
        setTotal(movRes.data.pagination.total);
      }
      if (itemsRes.success) setItems(itemsRes.data.items);
      if (whRes.success) setWarehouses(whRes.data);
    } catch (err) {
      console.error("Error loading data:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;

    try {
      let payload: Record<string, unknown>;
      const qty = parseFloat(formData.quantity.toString());

      if (formType === "TRANSFER") {
        payload = {
          type: "TRANSFER",
          itemId: formData.itemId,
          quantity: qty,
          fromWarehouseId: formData.warehouseId || undefined,
          toWarehouseId: formData.warehouseToId || undefined,
          reference: formData.reference || undefined,
          notes: formData.notes || undefined,
        };
      } else {
        payload = {
          type: formType,
          itemId: formData.itemId,
          quantity: qty,
          ...(formType === "IN"
            ? { toWarehouseId: formData.warehouseId || undefined }
            : { fromWarehouseId: formData.warehouseId || undefined }),
          reference: formData.reference || undefined,
          notes: formData.notes || undefined,
          unitPrice: formData.unitPrice
            ? parseFloat(formData.unitPrice.toString())
            : undefined,
        };
      }

      const response = (await inventoryApi.createMovement(
        payload,
        accessToken,
      )) as { success: boolean; error?: { message: string } };

      if (response.success) {
        showToast(
          "success",
          `${formType === "IN" ? "Entrada" : formType === "OUT" ? "Salida" : "Traspaso"} registrado correctamente`,
        );
        setShowForm(false);
        setFormData({
          itemId: "",
          quantity: 1,
          warehouseId: "",
          warehouseToId: "",
          reference: "",
          notes: "",
          unitPrice: "",
        });
        loadData();
      } else {
        showToast(
          "error",
          response.error?.message || "Error al registrar movimiento",
        );
      }
    } catch (err: any) {
      showToast(
        "error",
        err?.response?.data?.error?.message || "Error al registrar",
      );
    }
  };

  const handleQuickAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !adjustmentData.itemId) return;

    try {
      const item = items.find((i) => i.id === adjustmentData.itemId);
      if (!item) {
        showToast("error", "Item no encontrado");
        return;
      }

      let newStock = item.currentStock;
      if (adjustmentData.adjustmentType === "INCREASE") {
        newStock += adjustmentData.quantity;
      } else if (adjustmentData.adjustmentType === "DECREASE") {
        newStock -= adjustmentData.quantity;
      } else {
        newStock = adjustmentData.quantity;
      }

      const payload = {
        type: "ADJUST",
        itemId: adjustmentData.itemId,
        quantity:
          adjustmentData.adjustmentType === "CORRECTION"
            ? newStock - item.currentStock
            : adjustmentData.quantity,
        notes: `[${adjustmentData.reason}] ${adjustmentData.notes || ""}`,
      };

      const response = (await inventoryApi.createMovement(
        payload,
        accessToken,
      )) as { success: boolean; error?: { message: string } };

      if (response.success) {
        showToast("success", "Ajuste registrado correctamente");
        setAdjustmentData({
          itemId: "",
          quantity: 0,
          adjustmentType: "INCREASE",
          reason: "AUDIT",
          notes: "",
        });
        loadData();
      } else {
        showToast(
          "error",
          response.error?.message || "Error al registrar ajuste",
        );
      }
    } catch (err: any) {
      showToast(
        "error",
        err?.response?.data?.error?.message || "Error al registrar",
      );
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "IN":
        return { label: "Entrada", class: "text-green-600 bg-green-50" };
      case "OUT":
        return { label: "Salida", class: "text-red-600 bg-red-50" };
      case "TRANSFER":
        return { label: "Traspaso", class: "text-blue-600 bg-blue-50" };
      case "ADJUST":
        return { label: "Ajuste", class: "text-amber-600 bg-amber-50" };
      default:
        return { label: type, class: "text-gray-600" };
    }
  };

  const renderTabs = () => (
    <div className="flex border-b">
      {(["entradas", "salidas", "traspasos", "ajustes"] as TabType[]).map(
        (tab) => (
          <button
            key={tab}
            onClick={() => {
              setActiveTab(tab);
              setPage(1);
              loadData();
            }}
            className={`px-4 py-2 border-b-2 transition-colors ${
              activeTab === tab
                ? "border-primary font-medium"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab === "entradas" && "Entradas"}
            {tab === "salidas" && "Salidas"}
            {tab === "traspasos" && "Traspasos"}
            {tab === "ajustes" && "Ajustes"}
          </button>
        ),
      )}
    </div>
  );

  const openForm = (type: "IN" | "OUT" | "TRANSFER") => {
    setFormType(type);
    setShowForm(true);
  };

  if (loading && !movements.length) {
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
          <h1 className="text-2xl font-bold">Movimientos</h1>
          <p className="text-muted-foreground">
            Registro de movimientos de inventario
          </p>
        </div>
        {/* Botones para crear movimientos - basado en permisos */}
        {(canCreateMovement || canCreateAdjustment) && (
          <div className="flex gap-2">
            {activeTab === "entradas" && canCreateMovement && (
              <Button onClick={() => openForm("IN")}>
                <Icon name="plus" className="mr-2 h-4 w-4" />
                Nueva Entrada
              </Button>
            )}
            {activeTab === "salidas" && canCreateMovement && (
              <Button onClick={() => openForm("OUT")}>
                <Icon name="plus" className="mr-2 h-4 w-4" />
                Nueva Salida
              </Button>
            )}
            {activeTab === "traspasos" && canCreateMovement && (
              <Button onClick={() => openForm("TRANSFER")}>
                <Icon name="plus" className="mr-2 h-4 w-4" />
                Nuevo Traspaso
              </Button>
            )}
          </div>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{renderTabs()}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2 mb-4">
            <Input
              placeholder="Buscar..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="max-w-xs"
            />
          </div>

          {loading ? (
            <div className="flex h-32 items-center justify-center">
              <Icon name="loader" className="animate-spin h-8 w-8" />
            </div>
          ) : movements.length === 0 ? (
            <div className="text-center py-8 text-muted">
              <Icon
                name="package"
                className="h-12 w-12 mx-auto mb-4 opacity-50"
              />
              <p>No hay movimientos</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-3">Fecha</th>
                      <th className="text-left p-3">Tipo</th>
                      <th className="text-left p-3">Material</th>
                      <th className="text-right p-3">Cantidad</th>
                      <th className="text-left p-3">Almacén</th>
                      <th className="text-left p-3">Referencia</th>
                    </tr>
                  </thead>
                  <tbody>
                    {movements.map((m) => {
                      const typeInfo = getTypeLabel(m.type);
                      return (
                        <tr key={m.id} className="border-b hover:bg-muted/50">
                          <td className="p-3 text-sm">
                            {new Date(m.createdAt).toLocaleDateString("es-MX", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </td>
                          <td className="p-3">
                            <span
                              className={`px-2 py-1 rounded text-xs font-medium ${typeInfo.class}`}
                            >
                              {typeInfo.label}
                            </span>
                          </td>
                          <td className="p-3">
                            <div className="font-medium">{m.item.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {m.item.sku}
                            </div>
                          </td>
                          <td className="p-3 text-right font-medium">
                            {m.type === "OUT"
                              ? "-"
                              : m.type === "ADJUST" && m.quantity < 0
                                ? ""
                                : "+"}
                            {m.quantity} {m.item.unit}
                          </td>
                          <td className="p-3 text-sm">
                            {m.fromWarehouse && (
                              <span className="text-red-600">
                                {m.fromWarehouse.code}
                              </span>
                            )}
                            {m.fromWarehouse && m.toWarehouse && (
                              <span className="mx-1">→</span>
                            )}
                            {m.toWarehouse && (
                              <span className="text-green-600">
                                {m.toWarehouse.code}
                              </span>
                            )}
                            {!m.fromWarehouse && !m.toWarehouse && (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </td>
                          <td className="p-3 text-sm text-muted-foreground">
                            {m.reference || "-"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {total > 20 && (
                <div className="flex justify-center gap-2 mt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page === 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    <span className="sr-only">Anterior</span>
                  </Button>
                  <span className="flex items-center px-2">
                    {page} / {Math.ceil(total / 20)}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= Math.ceil(total / 20)}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    <span className="sr-only">Siguiente</span>
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>
              {formType === "IN"
                ? "Registrar Entrada"
                : formType === "OUT"
                  ? "Registrar Salida"
                  : "Registrar Traspaso"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Material</Label>
                  <select
                    className="w-full border rounded-md px-3 py-2 bg-background"
                    value={formData.itemId}
                    onChange={(e) =>
                      setFormData({ ...formData, itemId: e.target.value })
                    }
                    required
                  >
                    <option value="">Seleccionar material</option>
                    {items.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.sku} - {item.name} (Stock: {item.currentStock}{" "}
                        {item.unit})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Cantidad</Label>
                  <Input
                    type="number"
                    min="1"
                    step="1"
                    value={formData.quantity}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        quantity: parseInt(e.target.value) || 1,
                      })
                    }
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>
                    {formType === "TRANSFER"
                      ? "Almacén Origen"
                      : formType === "IN"
                        ? "Almacén Destino"
                        : "Almacén Origen"}
                  </Label>
                  <select
                    className="w-full border rounded-md px-3 py-2 bg-background"
                    value={formData.warehouseId}
                    onChange={(e) =>
                      setFormData({ ...formData, warehouseId: e.target.value })
                    }
                  >
                    <option value="">Seleccionar almacén (opcional)</option>
                    {warehouses.map((wh) => (
                      <option key={wh.id} value={wh.id}>
                        {wh.name} ({wh.code})
                      </option>
                    ))}
                  </select>
                </div>
                {formType === "TRANSFER" && (
                  <div className="space-y-2">
                    <Label>Almacén Destino</Label>
                    <select
                      className="w-full border rounded-md px-3 py-2 bg-background"
                      value={formData.warehouseToId}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          warehouseToId: e.target.value,
                        })
                      }
                    >
                      <option value="">Seleccionar almacén</option>
                      {warehouses
                        .filter((wh) => wh.id !== formData.warehouseId)
                        .map((wh) => (
                          <option key={wh.id} value={wh.id}>
                            {wh.name} ({wh.code})
                          </option>
                        ))}
                    </select>
                  </div>
                )}
                {formType !== "TRANSFER" && (
                  <div className="space-y-2">
                    <Label>Precio Unitario (opcional)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={formData.unitPrice}
                      onChange={(e) =>
                        setFormData({ ...formData, unitPrice: e.target.value })
                      }
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Referencia</Label>
                  <Input
                    value={formData.reference}
                    onChange={(e) =>
                      setFormData({ ...formData, reference: e.target.value })
                    }
                    placeholder="OC-00123, Factura..."
                  />
                </div>
                <div className="space-y-2">
                  <Label>Notas</Label>
                  <Input
                    value={formData.notes}
                    onChange={(e) =>
                      setFormData({ ...formData, notes: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <Button type="submit">
                  <Icon name="plus" className="mr-2 h-4 w-4" />
                  Registrar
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

      {activeTab === "ajustes" && canCreateAdjustment && (
        <Card>
          <CardHeader>
            <CardTitle>Registro de Ajuste</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleQuickAdjust} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Material</Label>
                  <select
                    className="w-full border rounded-md px-3 py-2 bg-background"
                    value={adjustmentData.itemId}
                    onChange={(e) => {
                      const item = items.find((i) => i.id === e.target.value);
                      setAdjustmentData({
                        ...adjustmentData,
                        itemId: e.target.value,
                        quantity: item?.currentStock || 0,
                      });
                    }}
                    required
                  >
                    <option value="">Seleccionar material</option>
                    {items.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.sku} - {item.name} (Stock actual:{" "}
                        {item.currentStock})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Tipo de Ajuste</Label>
                  <select
                    className="w-full border rounded-md px-3 py-2 bg-background"
                    value={adjustmentData.adjustmentType}
                    onChange={(e) =>
                      setAdjustmentData({
                        ...adjustmentData,
                        adjustmentType: e.target.value,
                      })
                    }
                  >
                    <option value="INCREASE">Aumentar stock</option>
                    <option value="DECREASE">Disminuir stock</option>
                    <option value="CORRECTION">Corregir stock</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Cantidad</Label>
                  <Input
                    type="number"
                    value={adjustmentData.quantity}
                    onChange={(e) =>
                      setAdjustmentData({
                        ...adjustmentData,
                        quantity: parseFloat(e.target.value) || 0,
                      })
                    }
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Motivo</Label>
                  <select
                    className="w-full border rounded-md px-3 py-2 bg-background"
                    value={adjustmentData.reason}
                    onChange={(e) =>
                      setAdjustmentData({
                        ...adjustmentData,
                        reason: e.target.value,
                      })
                    }
                  >
                    <option value="AUDIT">Auditoría</option>
                    <option value="DAMAGE">Daño</option>
                    <option value="EXPIRY">Vencimiento</option>
                    <option value="OTHER">Otro</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Notas</Label>
                  <Input
                    value={adjustmentData.notes}
                    onChange={(e) =>
                      setAdjustmentData({
                        ...adjustmentData,
                        notes: e.target.value,
                      })
                    }
                    placeholder="Detalles del ajuste..."
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Button type="submit" disabled={!adjustmentData.itemId}>
                  <Icon name="save" className="mr-2 h-4 w-4" />
                  Registrar Ajuste
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <ToastCmp />
    </div>
  );
}
