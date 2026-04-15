"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { inventoryApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Icon } from "@/components/icons";
import Image from "next/image";

interface CatalogItem {
  id: string;
  name: string;
  sku: string;
  barcode?: string;
  description?: string;
  type: string;
  unit: string;
  currentStock: number;
  minStock: number;
  maxStock?: number;
  purchasePrice?: number;
  salePrice?: number;
  imageUrl?: string;
  requiresTracking?: boolean;
  trackingType?: string;
  category?: {
    name: string;
  };
  stocks?: Array<{
    quantity: number;
    isPrimary: boolean;
    location?: {
      name: string;
    };
    container?: {
      name: string;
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
    };
  }>;
}

export default function InternalCatalogPage() {
  const router = useRouter();
  const { user, accessToken, isAuthenticated } = useAuthStore();
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    loadItems();
  }, [isAuthenticated]);

  useEffect(() => {
    filterItems();
  }, [searchTerm, selectedType, items]);

  const loadItems = async () => {
    if (!accessToken) return;
    try {
      const response = (await inventoryApi.list(
        { limit: "100" },
        accessToken,
      )) as { success: boolean; data: { items: CatalogItem[] } };
      if (response.success) {
        setItems(response.data.items);
        setFilteredItems(response.data.items);
      }
    } catch (err) {
      console.error("Error loading items:", err);
    } finally {
      setLoading(false);
    }
  };

  const filterItems = () => {
    let filtered = items;

    if (selectedType !== "all") {
      filtered = filtered.filter((item) => item.type === selectedType);
    }

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.name.toLowerCase().includes(term) ||
          item.sku.toLowerCase().includes(term) ||
          item.barcode?.toLowerCase().includes(term) ||
          item.description?.toLowerCase().includes(term),
      );
    }

    setFilteredItems(filtered);
  };

  const getStockStatus = (item: CatalogItem) => {
    if (item.currentStock <= 0)
      return { label: "Agotado", color: "bg-red-500" };
    if (item.currentStock <= item.minStock)
      return { label: "Stock Bajo", color: "bg-yellow-500" };
    return { label: "Disponible", color: "bg-green-500" };
  };

  const getLocationString = (item: CatalogItem) => {
    if (!item.stocks || item.stocks.length === 0) return "Sin ubicación";
    const primaryStock = item.stocks.find((s) => s.isPrimary) || item.stocks[0];
    const parts = [];
    if (primaryStock.container?.row?.rack?.aisle?.location?.name) {
      parts.push(primaryStock.container.row.rack.aisle.location.name);
    }
    if (primaryStock.container?.name) {
      parts.push(primaryStock.container.name);
    }
    return parts.join(" > ") || "Ubicación no especificada";
  };

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      material: "Material",
      tool: "Herramienta",
      epp: "EPP",
      measurement: "Equipo de Medición",
      it: "Activo IT",
    };
    return labels[type] || type;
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
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Catálogo Interno</h1>
          <p className="text-muted-foreground">
            Vista completa del inventario con stock y ubicaciones
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[300px]">
              <Input
                placeholder="Buscar por nombre, SKU o código de barras..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full"
              />
            </div>
            <select
              className="border rounded-md px-3 py-2 bg-background"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
            >
              <option value="all">Todos los tipos</option>
              <option value="material">Materiales</option>
              <option value="tool">Herramientas</option>
              <option value="epp">EPP</option>
              <option value="measurement">Equipo de Medición</option>
            </select>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredItems.map((item) => {
          const stockStatus = getStockStatus(item);
          return (
            <Card
              key={item.id}
              className="overflow-hidden hover:shadow-lg transition-shadow"
            >
              <div className="relative h-48 bg-muted">
                {item.imageUrl ? (
                  <Image
                    src={item.imageUrl}
                    alt={item.name}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <Icon
                      name="package"
                      className="h-16 w-16 text-muted-foreground"
                    />
                  </div>
                )}
                <div
                  className={`absolute top-2 right-2 ${stockStatus.color} text-white text-xs px-2 py-1 rounded-full`}
                >
                  {stockStatus.label}
                </div>
              </div>
              <CardContent className="p-4">
                <div className="space-y-2">
                  <div className="flex justify-between items-start">
                    <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-1 rounded">
                      {getTypeLabel(item.type)}
                    </span>
                    {item.requiresTracking && (
                      <span title="Requiere seguimiento">
                        <Icon
                          name="activity"
                          className="h-4 w-4 text-blue-500"
                        />
                      </span>
                    )}
                  </div>
                  <h3 className="font-semibold line-clamp-2">{item.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    SKU: {item.sku}
                  </p>
                  <div className="flex justify-between items-center text-sm">
                    <span>
                      Stock:{" "}
                      <strong>
                        {item.currentStock} {item.unit}
                      </strong>
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-1">
                    {getLocationString(item)}
                  </p>
                  {item.purchasePrice && item.salePrice && (
                    <div className="flex justify-between text-sm pt-2 border-t">
                      <span className="text-muted-foreground">
                        Compra: ${item.purchasePrice}
                      </span>
                      <span className="font-medium">
                        Venta: ${item.salePrice}
                      </span>
                    </div>
                  )}
                  <div className="flex gap-2 pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() =>
                        router.push(`/inventory/${item.type}s/${item.id}`)
                      }
                    >
                      Ver Detalle
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filteredItems.length === 0 && (
        <div className="text-center py-12">
          <Icon
            name="search"
            className="h-12 w-12 text-muted-foreground mx-auto mb-4"
          />
          <h3 className="text-lg font-medium">No se encontraron items</h3>
          <p className="text-muted-foreground">
            Intenta con otros términos de búsqueda o filtros
          </p>
        </div>
      )}
    </div>
  );
}
