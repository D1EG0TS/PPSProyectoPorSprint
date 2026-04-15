"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface CatalogItem {
  id: string;
  name: string;
  sku: string;
  description?: string;
  type: string;
  unit: string;
  currentStock: number;
  imageUrl?: string;
  category?: {
    name: string;
  };
}

export default function PublicCatalogPage() {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");

  useEffect(() => {
    loadItems();
  }, []);

  useEffect(() => {
    filterItems();
  }, [searchTerm, selectedType, items]);

  const loadItems = async () => {
    try {
      // Llamada a API pública (sin autenticación)
      const response = await fetch("/api/catalog/items");
      const data = await response.json();
      if (data.success) {
        setItems(data.data);
        setFilteredItems(data.data);
      }
    } catch (err) {
      console.error("Error loading items:", err);
      // Datos de ejemplo si la API no está disponible
      setItems([]);
      setFilteredItems([]);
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
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-primary text-primary-foreground py-6">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold">Catálogo ExProof</h1>
              <p className="text-primary-foreground/80 mt-2">
                Materiales eléctricos, herramientas y equipo de protección
                personal
              </p>
            </div>
            <div className="hidden md:flex gap-4">
              <Button
                variant="secondary"
                onClick={() => (window.location.href = "/login")}
              >
                Iniciar Sesión
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Search Section */}
      <section className="bg-muted py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto">
            <h2 className="text-xl font-semibold mb-4 text-center">
              Encuentra lo que necesitas
            </h2>
            <div className="flex gap-4">
              <Input
                placeholder="Buscar productos..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="flex-1 bg-background"
              />
              <select
                className="border rounded-md px-3 py-2 bg-background"
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
              >
                <option value="all">Todos</option>
                <option value="material">Materiales</option>
                <option value="tool">Herramientas</option>
                <option value="epp">EPP</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Products Grid */}
      <section className="py-12">
        <div className="container mx-auto px-4">
          {filteredItems.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredItems.map((item) => (
                <Card
                  key={item.id}
                  className="overflow-hidden hover:shadow-lg transition-shadow"
                >
                  <div className="relative h-48 bg-muted flex items-center justify-center">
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
                        En Stock
                      </div>
                    ) : (
                      <div className="absolute top-2 right-2 bg-gray-500 text-white text-xs px-2 py-1 rounded-full">
                        Agotado
                      </div>
                    )}
                  </div>
                  <CardContent className="p-4">
                    <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-1 rounded">
                      {getTypeLabel(item.type)}
                    </span>
                    <h3 className="font-semibold mt-2 line-clamp-2">
                      {item.name}
                    </h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      Unidad: {item.unit}
                    </p>
                    {item.description && (
                      <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                        {item.description}
                      </p>
                    )}
                    <div className="mt-4 pt-4 border-t">
                      <p className="text-sm text-center text-muted-foreground">
                        {item.currentStock > 0
                          ? "✓ Disponible para solicitud"
                          : "Agotado - Consultar disponibilidad"}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Icon
                name="package"
                className="h-16 w-16 text-muted-foreground mx-auto mb-4"
              />
              <h3 className="text-xl font-medium mb-2">
                Catálogo en mantenimiento
              </h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                Nuestro catálogo está siendo actualizado. Por favor, contacta
                directamente para consultar disponibilidad de productos.
              </p>
              <div className="mt-6">
                <Button
                  onClick={() =>
                    (window.location.href = "mailto:contacto@exprooftecmx.com")
                  }
                >
                  Contactar
                </Button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-muted py-8 mt-12">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h4 className="font-semibold mb-4">ExProof</h4>
              <p className="text-sm text-muted-foreground">
                Soluciones integrales en materiales eléctricos, herramientas y
                equipo de protección personal para la industria.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Contacto</h4>
              <p className="text-sm text-muted-foreground">
                Email: contacto@exprooftecmx.com
                <br />
                Tel: (55) 1234-5678
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Acceso</h4>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => (window.location.href = "/login")}
              >
                Iniciar Sesión
              </Button>
            </div>
          </div>
          <div className="border-t mt-8 pt-8 text-center text-sm text-muted-foreground">
            © 2026 ExProof. Todos los derechos reservados.
          </div>
        </div>
      </footer>
    </div>
  );
}
