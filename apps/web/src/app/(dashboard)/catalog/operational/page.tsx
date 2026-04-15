"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { inventoryApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Icon } from "@/components/icons";

interface CatalogItem {
  id: string;
  name: string;
  sku: string;
  description?: string;
  type: string;
  unit: string;
  currentStock: number;
  imageUrl?: string;
  requiresTracking?: boolean;
  category?: {
    name: string;
  };
}

export default function OperationalCatalogPage() {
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
          item.description?.toLowerCase().includes(term),
      );
    }

    setFilteredItems(filtered);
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
          <h1 className="text-3xl font-bold">Catálogo Operativo</h1>
          <p className="text-muted-foreground">
            Consulta disponibilidad y realiza solicitudes
          </p>
        </div>
        <Button onClick={() => router.push("/requests")}>
          <Icon name="file-text" className="mr-2 h-4 w-4" />
          Mis Solicitudes
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[300px]">
              <Input
                placeholder="Buscar producto..."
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
            </select>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredItems.map((item) => (
          <Card
            key={item.id}
            className="overflow-hidden hover:shadow-lg transition-shadow"
          >
            <div className="relative h-40 bg-muted flex items-center justify-center">
              {item.imageUrl ? (
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Icon
                  name="package"
                  className="h-16 w-16 text-muted-foreground"
                />
              )}
              {item.currentStock > 0 ? (
                <div className="absolute top-2 right-2 bg-green-500 text-white text-xs px-2 py-1 rounded-full">
                  Disponible
                </div>
              ) : (
                <div className="absolute top-2 right-2 bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                  Agotado
                </div>
              )}
            </div>
            <CardContent className="p-4">
              <div className="space-y-2">
                <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-1 rounded">
                  {getTypeLabel(item.type)}
                </span>
                <h3 className="font-semibold line-clamp-2">{item.name}</h3>
                <p className="text-sm text-muted-foreground">
                  Unidad: {item.unit}
                </p>
                <p className="text-sm">
                  Stock:{" "}
                  <strong>
                    {item.currentStock > 0 ? "Disponible" : "Sin stock"}
                  </strong>
                </p>

                <Button
                  className="w-full mt-2"
                  disabled={item.currentStock <= 0}
                  onClick={() => router.push(`/requests/new?itemId=${item.id}`)}
                >
                  <Icon name="plus" className="mr-2 h-4 w-4" />
                  Solicitar
                </Button>

                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() =>
                    router.push(`/inventory/${item.type}s/${item.id}`)
                  }
                >
                  Ver Ficha Técnica
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredItems.length === 0 && (
        <div className="text-center py-12">
          <Icon
            name="search"
            className="h-12 w-12 text-muted-foreground mx-auto mb-4"
          />
          <h3 className="text-lg font-medium">No se encontraron items</h3>
          <p className="text-muted-foreground">
            Intenta con otros términos de búsqueda
          </p>
        </div>
      )}
    </div>
  );
}
