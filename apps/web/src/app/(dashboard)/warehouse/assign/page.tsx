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
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";

interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  type: string;
  unit: string;
  currentStock: number;
  category: { id: string; name: string };
}

interface WHLocation {
  id: string;
  name: string;
  code: string;
  aisles?: WHAisle[];
}
interface WHAisle {
  id: string;
  name: string;
  code: string;
  racks?: WHRack[];
}
interface WHRack {
  id: string;
  name: string;
  code: string;
  rows?: WHRow[];
}
interface WHRow {
  id: string;
  name: string;
  code: string;
  containers?: WHContainer[];
}
interface WHContainer {
  id: string;
  name: string;
  code: string;
}

interface ItemStock {
  id: string;
  quantity: number;
  isPrimary: boolean;
  item: InventoryItem;
  container?: {
    name: string;
    code: string;
    row: {
      name: string;
      code: string;
      rack: {
        name: string;
        code: string;
        aisle: {
          name: string;
          code: string;
          location: { name: string; code: string };
        };
      };
    };
  };
}

type TabType = "sin-asignar" | "por-ubicacion" | "por-item";

export default function WarehouseAssignPage() {
  const router = useRouter();
  const { user, accessToken, isAuthenticated } = useAuthStore();
  const [activeTab, setActiveTab] = useState<TabType>("sin-asignar");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [locations, setLocations] = useState<WHLocation[]>([]);
  const [stocks, setStocks] = useState<ItemStock[]>([]);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [selectedStock, setSelectedStock] = useState<ItemStock | null>(null);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [selectedAisle, setSelectedAisle] = useState<string>("");
  const [selectedRack, setSelectedRack] = useState<string>("");
  const [selectedRow, setSelectedRow] = useState<string>("");
  const [selectedContainer, setSelectedContainer] = useState<string>("");
  const [assignQty, setAssignQty] = useState<number>(0);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const { toast, showToast, Toast: ToastCmp } = useToast();
  const [deleteDialog, setDeleteDialog] = useState({
    open: false,
    stockId: "",
  });

  const [aisles, setAisles] = useState<WHAisle[]>([]);
  const [racks, setRacks] = useState<WHRack[]>([]);
  const [rows, setRows] = useState<WHRow[]>([]);
  const [containers, setContainers] = useState<WHContainer[]>([]);

  const userLevel = user?.role?.level ?? 999;
  const canAssignWarehouse = user?.permissions?.includes("warehouse:assign");

  useEffect(() => {
    if (!isAuthenticated) router.push("/login");
    else if (!canAssignWarehouse && userLevel > 2) router.push("/dashboard");
  }, [isAuthenticated, canAssignWarehouse, userLevel]);

  useEffect(() => {
    if (isAuthenticated && canAssignWarehouse) {
      loadData();
    }
  }, [activeTab, page, search]);

  useEffect(() => {
    if (selectedAisle) {
      const aisle = aisles.find((a) => a.id === selectedAisle);
      if (aisle) {
        setRacks(aisle.racks || []);
        setSelectedRack("");
        setSelectedRow("");
        setSelectedContainer("");
        setRows([]);
        setContainers([]);
      }
    }
  }, [selectedAisle]);

  useEffect(() => {
    if (selectedRack) {
      const rack = racks.find((r) => r.id === selectedRack);
      if (rack) {
        setRows(rack.rows || []);
        setSelectedRow("");
        setSelectedContainer("");
        setContainers([]);
      }
    }
  }, [selectedRack]);

  useEffect(() => {
    if (selectedRow) {
      const row = rows.find((r) => r.id === selectedRow);
      if (row) {
        setContainers(row.containers || []);
        setSelectedContainer("");
      }
    }
  }, [selectedRow]);

  const loadData = async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      if (activeTab === "sin-asignar") {
        const res = (await inventoryApi.getItemsWithoutLocation(
          { page, limit: 20, search },
          accessToken,
        )) as {
          success: boolean;
          data: { items: InventoryItem[]; pagination: { total: number } };
        };
        if (res.success) {
          setItems(res.data.items);
          setTotal(res.data.pagination.total);
        }
      } else if (activeTab === "por-ubicacion") {
        const res = (await inventoryApi.getAllLocations(accessToken)) as {
          success: boolean;
          data: WHLocation[];
        };
        if (res.success) {
          setLocations(res.data);
          const allAisles = res.data.flatMap((l) => l.aisles || []);
          setAisles(allAisles);
        }
      } else {
        const res = (await inventoryApi.getItemsWithLocation(accessToken)) as {
          success: boolean;
          data: ItemStock[];
        };
        if (res.success) {
          setStocks(res.data);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleAssign = async () => {
    if (!accessToken || !selectedItem) {
      showToast("error", "Seleccione un item");
      return;
    }
    if (!selectedAisle && !selectedRack && !selectedRow && !selectedContainer) {
      showToast("error", "Seleccione al menos una ubicación");
      return;
    }

    setSaving(true);
    try {
      await inventoryApi.assignItemLocation(
        selectedItem.id,
        {
          aisleId: selectedAisle || undefined,
          rackId: selectedRack || undefined,
          rowId: selectedRow || undefined,
          containerId: selectedContainer || undefined,
          quantity: assignQty || selectedItem.currentStock,
          isPrimary: true,
        },
        accessToken,
      );
      showToast("success", "Ubicación asignada correctamente");
      setSelectedItem(null);
      setSelectedAisle("");
      setSelectedRack("");
      setSelectedRow("");
      setSelectedContainer("");
      setAssignQty(0);
      loadData();
    } catch (e: any) {
      const err = e?.response?.data?.error;
      showToast("error", err?.message || "Error al asignar");
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveLocation = async () => {
    if (!accessToken || !deleteDialog.stockId) return;
    setDeleteDialog({ open: false, stockId: "" });

    try {
      await inventoryApi.removeItemLocation(
        selectedStock!.item.id,
        deleteDialog.stockId,
        accessToken,
      );
      showToast("success", "Ubicación eliminada");
      loadData();
    } catch (e: any) {
      const err = e?.response?.data?.error;
      showToast("error", err?.message || "Error al eliminar");
    }
  };

  const renderTabs = () => (
    <div className="flex border-b">
      {(["sin-asignar", "por-ubicacion", "por-item"] as TabType[]).map(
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
            {tab === "sin-asignar" && "Sin asignar"}
            {tab === "por-ubicacion" && "Por ubicación"}
            {tab === "por-item" && "Por item"}
          </button>
        ),
      )}
    </div>
  );

  const renderUnassigned = () => (
    <div className="space-y-4">
      <div className="flex gap-4">
        <Input
          placeholder="Buscar item..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="max-w-sm"
        />
      </div>
      {loading ? (
        <div className="flex h-32 items-center justify-center">
          <Icon name="loader" className="h-8 w-8 animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-8 text-muted">
          <Icon name="package" className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>No hay items sin ubicación</p>
        </div>
      ) : (
        <>
          <div className="border rounded">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left p-3 font-medium">SKU</th>
                  <th className="text-left p-3 font-medium">Nombre</th>
                  <th className="text-left p-3 font-medium">Tipo</th>
                  <th className="text-left p-3 font-medium">Stock</th>
                  <th className="text-left p-3 font-medium">Categoría</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-t hover:bg-muted/50">
                    <td className="p-3 font-mono text-sm">{item.sku}</td>
                    <td className="p-3">{item.name}</td>
                    <td className="p-3">
                      <span className="capitalize">{item.type}</span>
                    </td>
                    <td className="p-3">
                      {item.currentStock} {item.unit}
                    </td>
                    <td className="p-3 text-muted-foreground">
                      {item.category.name}
                    </td>
                    <td className="p-3">
                      <Button
                        size="sm"
                        onClick={() => {
                          setSelectedItem(item);
                          setAssignQty(item.currentStock);
                        }}
                      >
                        <Icon name="map-pin" className="h-4 w-4 mr-1" />
                        Asignar
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {total > 20 && (
            <div className="flex justify-center gap-2">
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
    </div>
  );

  const renderByLocation = () => (
    <div className="space-y-4">
      {loading ? (
        <div className="flex h-32 items-center justify-center">
          <Icon name="loader" className="h-8 w-8 animate-spin" />
        </div>
      ) : locations.length === 0 ? (
        <div className="text-center py-8 text-muted">
          <Icon
            name="warehouse"
            className="h-12 w-12 mx-auto mb-4 opacity-50"
          />
          <p>No hay ubicaciones configuradas</p>
        </div>
      ) : (
        <div className="space-y-4">
          {locations.map((loc) => (
            <div key={loc.id} className="border rounded">
              <div className="bg-muted/50 p-3 font-medium flex items-center gap-2">
                <Icon name="warehouse" className="h-4 w-4" />
                {loc.name} ({loc.code})
              </div>
              {loc.aisles?.map((aisle) => (
                <div key={aisle.id} className="border-t">
                  <div className="p-2 pl-6 flex items-center gap-2 text-sm">
                    <Icon name="folder" className="h-4 w-4" />
                    {aisle.name} ({aisle.code})
                  </div>
                  {aisle.racks?.map((rack) => (
                    <div key={rack.id} className="border-t">
                      <div className="p-2 pl-10 text-sm text-muted-foreground">
                        Rack: {rack.name} ({rack.code})
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderByItem = () => (
    <div className="space-y-4">
      <Input
        placeholder="Buscar item..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-sm"
      />
      {loading ? (
        <div className="flex h-32 items-center justify-center">
          <Icon name="loader" className="h-8 w-8 animate-spin" />
        </div>
      ) : stocks.length === 0 ? (
        <div className="text-center py-8 text-muted">
          <Icon name="package" className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>No hay items con ubicación</p>
        </div>
      ) : (
        <div className="border rounded">
          <table className="w-full">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left p-3 font-medium">Item</th>
                <th className="text-left p-3 font-medium">Ubicación</th>
                <th className="text-right p-3 font-medium">Cantidad</th>
                <th className="text-center p-3 font-medium">Principal</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {stocks
                .filter(
                  (s) =>
                    !search ||
                    s.item.name.toLowerCase().includes(search.toLowerCase()) ||
                    s.item.sku.toLowerCase().includes(search.toLowerCase()),
                )
                .map((stock) => (
                  <tr key={stock.id} className="border-t hover:bg-muted/50">
                    <td className="p-3">
                      <div className="font-medium">{stock.item.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {stock.item.sku} | Stock: {stock.item.currentStock}{" "}
                        {stock.item.unit}
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="text-sm">
                        {stock.container
                          ? `${stock.container.row.rack.aisle.location.code} > ${stock.container.row.rack.aisle.code} > ${stock.container.row.rack.code} > ${stock.container.row.name} > ${stock.container.name}`
                          : "Sin ubicación"}
                      </div>
                    </td>
                    <td className="p-3 text-right font-medium">
                      {stock.quantity} {stock.item.unit}
                    </td>
                    <td className="p-3 text-center">
                      {stock.isPrimary && (
                        <span className="px-2 py-1 bg-primary/10 text-primary text-xs rounded">
                          Principal
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-500"
                        onClick={() => {
                          setSelectedStock(stock);
                          setDeleteDialog({ open: true, stockId: stock.id });
                        }}
                      >
                        <Icon name="trash-2" className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  if (loading && !items.length && !locations.length && !stocks.length) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Icon name="loader" className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Asignar ubicación</h1>
        <p className="text-muted-foreground">
          Gestionar ubicaciones de items de inventario
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{renderTabs()}</CardTitle>
        </CardHeader>
        <CardContent>
          {activeTab === "sin-asignar" && renderUnassigned()}
          {activeTab === "por-ubicacion" && renderByLocation()}
          {activeTab === "por-item" && renderByItem()}
        </CardContent>
      </Card>

      {selectedItem && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-background p-6 rounded-lg w-full max-w-lg">
            <h2 className="text-xl font-bold mb-4">
              Asignar ubicación: {selectedItem.name}
            </h2>
            <div className="space-y-4">
              <div className="p-3 bg-muted rounded">
                <p className="font-medium">{selectedItem.name}</p>
                <p className="text-sm text-muted-foreground">
                  SKU: {selectedItem.sku} | Stock: {selectedItem.currentStock}{" "}
                  {selectedItem.unit}
                </p>
              </div>
              <div className="space-y-2">
                <Label>Pasillo</Label>
                <select
                  className="w-full p-2 border rounded"
                  value={selectedAisle}
                  onChange={(e) => setSelectedAisle(e.target.value)}
                >
                  <option value="">Seleccionar pasillo</option>
                  {aisles.map((aisle) => (
                    <option key={aisle.id} value={aisle.id}>
                      {aisle.name} ({aisle.code})
                    </option>
                  ))}
                </select>
              </div>
              {selectedAisle && (
                <div className="space-y-2">
                  <Label>Rack</Label>
                  <select
                    className="w-full p-2 border rounded"
                    value={selectedRack}
                    onChange={(e) => setSelectedRack(e.target.value)}
                  >
                    <option value="">Seleccionar rack</option>
                    {racks.map((rack) => (
                      <option key={rack.id} value={rack.id}>
                        {rack.name} ({rack.code})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {selectedRack && (
                <div className="space-y-2">
                  <Label>Fila</Label>
                  <select
                    className="w-full p-2 border rounded"
                    value={selectedRow}
                    onChange={(e) => setSelectedRow(e.target.value)}
                  >
                    <option value="">Seleccionar fila</option>
                    {rows.map((row) => (
                      <option key={row.id} value={row.id}>
                        {row.name} ({row.code})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {selectedRow && (
                <div className="space-y-2">
                  <Label>Contenedor</Label>
                  <select
                    className="w-full p-2 border rounded"
                    value={selectedContainer}
                    onChange={(e) => setSelectedContainer(e.target.value)}
                  >
                    <option value="">Ninguno (opcional)</option>
                    {containers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="space-y-2">
                <Label>Cantidad</Label>
                <Input
                  type="number"
                  value={assignQty}
                  onChange={(e) => setAssignQty(Number(e.target.value))}
                  min={0}
                  max={selectedItem.currentStock}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <Button
                variant="outline"
                onClick={() => {
                  setSelectedItem(null);
                  setSelectedAisle("");
                  setSelectedRack("");
                  setSelectedRow("");
                  setSelectedContainer("");
                  setAssignQty(0);
                }}
              >
                Cancelar
              </Button>
              <Button onClick={handleAssign} disabled={saving}>
                {saving ? (
                  <Icon name="loader" className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Icon name="save" className="h-4 w-4 mr-2" />
                )}
                Guardar
              </Button>
            </div>
          </div>
        </div>
      )}

      {deleteDialog.open && (
        <ConfirmationDialog
          open={deleteDialog.open}
          title="Confirmar eliminación"
          message={`¿Eliminar ubicación de "${selectedStock?.item.name}"?`}
          variant="danger"
          confirmText="Eliminar"
          cancelText="Cancelar"
          onConfirm={handleRemoveLocation}
          onCancel={() => setDeleteDialog({ open: false, stockId: "" })}
        />
      )}

      <ToastCmp />
    </div>
  );
}
