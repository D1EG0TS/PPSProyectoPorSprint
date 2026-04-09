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
import { Icon } from "@/components/icons";

interface DeletedItem {
  id: string;
  name: string;
  sku: string;
  type: string;
  unit: string;
  currentStock: number;
  category: { name: string };
  warehouse?: { name: string };
  deletedAt: string;
  deletedBy?: string;
}

export default function DeletedItemsPage() {
  const router = useRouter();
  const { user, accessToken, isAuthenticated } = useAuthStore();
  const [items, setItems] = useState<DeletedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  const canDelete = (user?.permissions || []).includes("inventory:delete");

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    loadData();
  }, [isAuthenticated]);

  const loadData = async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const res = (await inventoryApi.getDeletedItems(accessToken, {
        search: search || undefined,
        type: typeFilter || undefined,
      })) as { success: boolean; data: { items: DeletedItem[] } };
      if (res.success) {
        setItems(res.data.items);
      }
    } catch (err) {
      console.error("Error loading deleted items:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async (itemId: string) => {
    if (!accessToken) return;
    if (!confirm("¿Está seguro de restaurar este item?")) return;

    try {
      const res = (await inventoryApi.restoreItem(itemId, accessToken)) as {
        success: boolean;
      };
      if (res.success) {
        alert("Item restaurado exitosamente");
        loadData();
      }
    } catch (err) {
      console.error("Error restoring item:", err);
      alert("Error al restaurar el item");
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 300);
    return () => clearTimeout(timer);
  }, [search, typeFilter]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Icon name="loader" className="animate-spin h-8 w-8 text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Items Eliminados</h1>
          <p className="text-muted-foreground">
            Gestión de items eliminados del inventario
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => router.push("/inventory/materials")}
        >
          <Icon name="chevron-right" className="mr-2 h-4 w-4 rotate-180" />
          Volver al inventario
        </Button>
      </div>

      <div className="flex gap-4">
        <Input
          placeholder="Buscar por nombre o SKU..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-md"
        />
        <select
          className="border rounded-md px-3 py-2 bg-background"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          <option value="">Todos los tipos</option>
          <option value="material">Materiales</option>
          <option value="tool">Herramientas</option>
          <option value="measurement">Equipos de Medición</option>
          <option value="epp">EPP</option>
          <option value="it">Activos IT</option>
        </select>
      </div>

      {items.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center">
            <Icon
              name="trash-2"
              className="h-12 w-12 mx-auto text-muted-foreground mb-4"
            />
            <p className="text-muted-foreground">No hay items eliminados</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {items.map((item) => (
            <Card key={item.id}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <h3 className="font-semibold">{item.name}</h3>
                      <span className="text-sm text-muted-foreground font-mono">
                        {item.sku}
                      </span>
                      <span className="text-xs px-2 py-1 bg-red-100 text-red-800 rounded">
                        {item.type}
                      </span>
                    </div>
                    <div className="text-sm text-muted-foreground mt-1">
                      Categoría: {item.category.name} | Stock:{" "}
                      {item.currentStock} {item.unit}
                      {item.warehouse && ` | Almacén: ${item.warehouse.name}`}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      Eliminado:{" "}
                      {new Date(item.deletedAt).toLocaleString("es-MX")}
                    </div>
                  </div>
                  {canDelete && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleRestore(item.id)}
                    >
                      <Icon name="trash-2" className="mr-2 h-4 w-4" />
                      Restaurar
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
