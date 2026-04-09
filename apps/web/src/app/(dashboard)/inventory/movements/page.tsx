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

export default function MovementsPage() {
  const router = useRouter();
  const { user, accessToken, isAuthenticated } = useAuthStore();
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formType, setFormType] = useState<"IN" | "OUT">("IN");

  const [items, setItems] = useState<
    Array<{
      id: string;
      name: string;
      sku: string;
      currentStock: number;
      unit: string;
    }>
  >([]);
  const [warehouses, setWarehouses] = useState<
    Array<{ id: string; name: string; code: string }>
  >([]);

  const [formData, setFormData] = useState({
    itemId: "",
    quantity: 1,
    warehouseId: "",
    reference: "",
    notes: "",
    unitPrice: "",
  });

  const userRoleLevel = user?.role?.level ?? 999;
  const canViewInventory = (user?.permissions || []).includes("inventory:read");
  const canCreateMovement = (user?.permissions || []).includes(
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
      const [movRes, itemsRes, whRes] = (await Promise.all([
        inventoryApi.listMovements({}, accessToken),
        inventoryApi.list({ limit: "100" }, accessToken),
        inventoryApi.getWarehouses(accessToken),
      ])) as [
        { success: boolean; data: { movements: Movement[] } },
        {
          success: boolean;
          data: {
            items: {
              id: string;
              name: string;
              sku: string;
              currentStock: number;
              unit: string;
            }[];
          };
        },
        {
          success: boolean;
          data: { id: string; name: string; code: string }[];
        },
      ];

      if (movRes.success) setMovements(movRes.data.movements);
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
      const payload = {
        type: formType,
        itemId: formData.itemId,
        quantity: parseFloat(formData.quantity.toString()),
        ...(formType === "IN"
          ? { toWarehouseId: formData.warehouseId || undefined }
          : { fromWarehouseId: formData.warehouseId || undefined }),
        reference: formData.reference || undefined,
        notes: formData.notes || undefined,
        unitPrice: formData.unitPrice
          ? parseFloat(formData.unitPrice.toString())
          : undefined,
      };

      const response = (await inventoryApi.createMovement(
        payload,
        accessToken,
      )) as { success: boolean; error?: { message: string } };

      if (response.success) {
        setShowForm(false);
        setFormData({
          itemId: "",
          quantity: 1,
          warehouseId: "",
          reference: "",
          notes: "",
          unitPrice: "",
        });
        loadData();
      } else {
        alert(response.error?.message || "Error al registrar movimiento");
      }
    } catch (err) {
      console.error("Error:", err);
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "IN":
        return { label: "Entrada", class: "text-green-600 bg-green-50" };
      case "OUT":
        return { label: "Salida", class: "text-red-600 bg-red-50" };
      case "TRANSFER":
        return { label: "Transferencia", class: "text-blue-600 bg-blue-50" };
      default:
        return { label: type, class: "text-gray-600" };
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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Movimientos de Inventario</h1>
          <p className="text-muted-foreground">
            Registro de entradas y salidas de materiales
          </p>
        </div>
        {canCreateMovement && userRoleLevel <= 2 && (
          <div className="flex gap-2">
            <Button
              onClick={() => {
                setFormType("IN");
                setShowForm(true);
              }}
            >
              <Icon name="plus" className="mr-2 h-4 w-4" />
              Nueva Entrada
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setFormType("OUT");
                setShowForm(true);
              }}
            >
              <Icon name="x" className="mr-2 h-4 w-4" />
              Nueva Salida
            </Button>
          </div>
        )}
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>
              {formType === "IN" ? "Registrar Entrada" : "Registrar Salida"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="item">Material</Label>
                  <select
                    id="item"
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
                  <Label htmlFor="quantity">Cantidad</Label>
                  <Input
                    id="quantity"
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
                  <Label htmlFor="warehouse">
                    {formType === "IN" ? "Almacén Destino" : "Almacén Origen"}
                  </Label>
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
                <div className="space-y-2">
                  <Label htmlFor="unitPrice">Precio Unitario (opcional)</Label>
                  <Input
                    id="unitPrice"
                    type="number"
                    step="0.01"
                    value={formData.unitPrice}
                    onChange={(e) =>
                      setFormData({ ...formData, unitPrice: e.target.value })
                    }
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="reference">
                    Referencia (OC, Factura, etc.)
                  </Label>
                  <Input
                    id="reference"
                    value={formData.reference}
                    onChange={(e) =>
                      setFormData({ ...formData, reference: e.target.value })
                    }
                    placeholder="OC-00123"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notes">Notas</Label>
                  <Input
                    id="notes"
                    value={formData.notes}
                    onChange={(e) =>
                      setFormData({ ...formData, notes: e.target.value })
                    }
                    placeholder="Observaciones..."
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <Button type="submit">
                  <Icon name="plus" className="mr-2 h-4 w-4" />
                  Registrar {formType === "IN" ? "Entrada" : "Salida"}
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
          <CardTitle>Historial de Movimientos</CardTitle>
        </CardHeader>
        <CardContent>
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
                        {m.type === "OUT" ? "-" : "+"}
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
                      </td>
                      <td className="p-3 text-sm text-muted-foreground">
                        {m.reference || "-"}
                      </td>
                    </tr>
                  );
                })}
                {movements.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="p-8 text-center text-muted-foreground"
                    >
                      No hay movimientos registrados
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
