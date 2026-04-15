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
  currentStock: number;
  unit: string;
}

interface WarehouseContainer {
  id: string;
  name: string;
  code: string;
  barcode?: string;
  row?: {
    name: string;
    rack?: {
      name: string;
      aisle?: {
        name: string;
        location?: {
          name: string;
        };
      };
    };
  };
}

interface ItemLocationStock {
  id: string;
  quantity: number;
  containerId?: string;
  locationId?: string;
  location?: WarehouseContainer;
  item?: InventoryItem;
}

interface Transfer {
  id: string;
  fromContainerId: string;
  toContainerId: string;
  itemId: string;
  quantity: number;
  notes?: string;
  createdAt: string;
  fromContainer?: WarehouseContainer;
  toContainer?: WarehouseContainer;
  item?: InventoryItem;
}

export default function WarehouseTransfersPage() {
  const router = useRouter();
  const { user, accessToken, isAuthenticated } = useAuthStore();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [containers, setContainers] = useState<WarehouseContainer[]>([]);
  const [itemStocks, setItemStocks] = useState<ItemLocationStock[]>([]);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    itemId: "",
    fromContainerId: "",
    toContainerId: "",
    quantity: 1,
    notes: "",
  });

  const userRoleLevel = user?.role?.level ?? 999;
  const canTransferWarehouse = (user?.permissions || []).includes(
    "warehouse:transfer",
  );

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    if (!canTransferWarehouse && userRoleLevel > 2) {
      router.push("/dashboard");
      return;
    }
    loadData();
  }, [isAuthenticated, canTransferWarehouse, userRoleLevel]);

  const loadData = async () => {
    if (!accessToken) return;
    try {
      const [itemsRes, containersRes, stocksRes] = await Promise.all([
        inventoryApi.list({ type: "material" }, accessToken) as Promise<{
          success: boolean;
          data: { items: InventoryItem[] };
        }>,
        inventoryApi.getContainers({}, accessToken) as Promise<{
          success: boolean;
          data: WarehouseContainer[];
        }>,
        inventoryApi.getItemStocks({}, accessToken) as Promise<{
          success: boolean;
          data: ItemLocationStock[];
        }>,
      ]);

      if (itemsRes.success) setItems(itemsRes.data.items);
      if (containersRes.success) setContainers(containersRes.data);
      if (stocksRes.success) setItemStocks(stocksRes.data);
    } catch (err) {
      console.error("Error loading data:", err);
    } finally {
      setLoading(false);
    }
  };

  const getContainersForItem = (itemId: string) => {
    return itemStocks
      .filter((s) => s.item?.id === itemId && s.containerId)
      .map((s) => ({
        id: s.containerId!,
        name: s.location?.name || s.location?.code || "Contenedor",
        code: s.location?.code || "",
        quantity: s.quantity,
      }));
  };

  const getAvailableItems = () => {
    const itemIdsWithStock = new Set(
      itemStocks
        .filter((s) => s.quantity > 0 && s.containerId)
        .map((s) => s.item?.id),
    );
    return items.filter((item) => itemIdsWithStock.has(item.id));
  };

  const handleTransfer = async () => {
    if (!accessToken) return;
    if (
      !formData.itemId ||
      !formData.fromContainerId ||
      !formData.toContainerId
    ) {
      alert("Por favor complete todos los campos");
      return;
    }
    if (formData.quantity <= 0) {
      alert("La cantidad debe ser mayor a 0");
      return;
    }

    const fromStock = itemStocks.find(
      (s) =>
        s.item?.id === formData.itemId &&
        s.containerId === formData.fromContainerId,
    );
    if (fromStock && fromStock.quantity < formData.quantity) {
      alert(`Stock insuficiente. Stock disponible: ${fromStock.quantity}`);
      return;
    }

    try {
      await inventoryApi.transferItemStock(
        {
          itemId: formData.itemId,
          fromContainerId: formData.fromContainerId,
          toContainerId: formData.toContainerId,
          quantity: formData.quantity,
          notes: formData.notes || undefined,
        },
        accessToken,
      );

      setShowModal(false);
      setFormData({
        itemId: "",
        fromContainerId: "",
        toContainerId: "",
        quantity: 1,
        notes: "",
      });
      loadData();
      alert("Transferencia realizada exitosamente");
    } catch (err) {
      console.error("Error transfer:", err);
      alert("Error al realizar transferencia");
    }
  };

  const getContainerPath = (container: WarehouseContainer | undefined) => {
    if (!container) return "-";
    const loc = container.row?.rack?.aisle?.location?.name || "";
    const aisle = container.row?.rack?.aisle?.name || "";
    const rack = container.row?.rack?.name || "";
    const row = container.row?.name || "";
    const name = container.name;
    if (loc) return `${loc} > ${aisle} > ${rack} > ${row} > ${name}`;
    return name;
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
          <h1 className="text-2xl font-bold">Transferencias de Almacén</h1>
          <p className="text-muted-foreground">
            Transferir items entre contenedores
          </p>
        </div>
        {userRoleLevel <= 2 && (
          <Button onClick={() => setShowModal(true)}>
            <Icon name="truck" className="mr-2 h-4 w-4" />
            Nueva Transferencia
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Items con Stock
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {getAvailableItems().length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Contenedores</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{containers.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Movimientos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{transfers.length}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Stock por Contenedor</CardTitle>
        </CardHeader>
        <CardContent>
          {itemStocks.filter((s) => s.quantity > 0 && s.containerId).length ===
          0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Icon
                name="package"
                className="h-12 w-12 mx-auto mb-4 opacity-50"
              />
              <p>No hay stock en contenedores</p>
              <p className="text-sm">Asigna ubicaciones a los items primero</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3">Item</th>
                    <th className="text-left p-3">Contenedor</th>
                    <th className="text-right p-3">Stock</th>
                    <th className="text-right p-3">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {itemStocks
                    .filter((s) => s.quantity > 0 && s.containerId)
                    .map((stock) => (
                      <tr key={stock.id} className="border-b hover:bg-muted/50">
                        <td className="p-3">
                          <div className="font-medium">{stock.item?.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {stock.item?.sku}
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="text-sm">
                            {getContainerPath(stock.location)}
                          </div>
                          <div className="text-xs text-muted-foreground font-mono">
                            {stock.location?.code}
                          </div>
                        </td>
                        <td className="p-3 text-right font-medium">
                          {stock.quantity} {stock.item?.unit}
                        </td>
                        <td className="p-3 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setFormData({
                                ...formData,
                                itemId: stock.item?.id || "",
                                fromContainerId: stock.containerId || "",
                                toContainerId: "",
                                quantity: 1,
                                notes: "",
                              });
                              setShowModal(true);
                            }}
                          >
                            <Icon name="truck" className="h-4 w-4 mr-1" />
                            Transferir
                          </Button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-background p-6 rounded-lg w-full max-w-lg">
            <h2 className="text-xl font-bold mb-4">Nueva Transferencia</h2>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="item">Item</Label>
                <select
                  id="item"
                  className="w-full p-2 border rounded-md"
                  value={formData.itemId}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      itemId: e.target.value,
                      fromContainerId: "",
                      toContainerId: "",
                    })
                  }
                >
                  <option value="">Seleccionar item...</option>
                  {getAvailableItems().map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} ({item.sku})
                    </option>
                  ))}
                </select>
              </div>

              {formData.itemId && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="fromContainer">Origen (Contenedor)</Label>
                    <select
                      id="fromContainer"
                      className="w-full p-2 border rounded-md"
                      value={formData.fromContainerId}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          fromContainerId: e.target.value,
                        })
                      }
                    >
                      <option value="">Seleccionar contenedor...</option>
                      {getContainersForItem(formData.itemId).map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.code}) - Stock: {c.quantity}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="toContainer">Destino (Contenedor)</Label>
                    <select
                      id="toContainer"
                      className="w-full p-2 border rounded-md"
                      value={formData.toContainerId}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          toContainerId: e.target.value,
                        })
                      }
                    >
                      <option value="">Seleccionar contenedor...</option>
                      {containers
                        .filter((c) => c.id !== formData.fromContainerId)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {getContainerPath(c)} ({c.code})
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
                      value={formData.quantity}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          quantity: parseInt(e.target.value) || 1,
                        })
                      }
                    />
                    {formData.fromContainerId && (
                      <p className="text-xs text-muted-foreground">
                        Stock disponible:{" "}
                        {getContainersForItem(formData.itemId).find(
                          (c) => c.id === formData.fromContainerId,
                        )?.quantity || 0}
                      </p>
                    )}
                  </div>
                </>
              )}

              <div className="space-y-2">
                <Label htmlFor="notes">Notas (opcional)</Label>
                <Input
                  id="notes"
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData({ ...formData, notes: e.target.value })
                  }
                  placeholder="Notas sobre la transferencia"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <Button
                variant="outline"
                onClick={() => {
                  setShowModal(false);
                  setFormData({
                    itemId: "",
                    fromContainerId: "",
                    toContainerId: "",
                    quantity: 1,
                    notes: "",
                  });
                }}
              >
                Cancelar
              </Button>
              <Button
                onClick={handleTransfer}
                disabled={
                  !formData.itemId ||
                  !formData.fromContainerId ||
                  !formData.toContainerId ||
                  formData.fromContainerId === formData.toContainerId
                }
              >
                <Icon name="truck" className="mr-2 h-4 w-4" />
                Transferir
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
