"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { inventoryApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Icon } from "@/components/icons";
import { useToast } from "@/components/ui/toast";

interface Container {
  id: string;
  name: string;
  code: string;
  barcode?: string;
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
}

export default function ContainerLabelsPage() {
  const router = useRouter();
  const { user, accessToken, isAuthenticated } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [containers, setContainers] = useState<Container[]>([]);
  const [selectedContainers, setSelectedContainers] = useState<Set<string>>(
    new Set(),
  );
  const [search, setSearch] = useState("");
  const [printMode, setPrintMode] = useState(false);
  const { toast, showToast, Toast: ToastCmp } = useToast();

  const userLevel = user?.role?.level ?? 999;
  const canView = user?.permissions?.some((p) => p.startsWith("warehouse:"));

  useEffect(() => {
    if (!isAuthenticated) router.push("/login");
    else if (!canView && userLevel > 2) router.push("/dashboard");
  }, [isAuthenticated, canView, userLevel]);

  useEffect(() => {
    if (accessToken && canView && userLevel <= 2) {
      loadData();
    }
  }, [accessToken, canView, userLevel]);

  const loadData = async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const res = (await inventoryApi.getContainers({}, accessToken)) as {
        success: boolean;
        data: Container[];
      };
      if (res.success) {
        setContainers(res.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const toggleContainer = (id: string) => {
    const n = new Set(selectedContainers);
    n.has(id) ? n.delete(id) : n.add(id);
    setSelectedContainers(n);
  };

  const selectAll = () => {
    const all = new Set(containers.map((c) => c.id));
    setSelectedContainers(all);
  };

  const selectNone = () => {
    setSelectedContainers(new Set());
  };

  const filteredContainers = containers.filter(
    (c) =>
      !search ||
      c.code.toLowerCase().includes(search.toLowerCase()) ||
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.barcode?.toLowerCase().includes(search.toLowerCase()),
  );

  const generateLabel = (container: Container) => {
    const locPath = `${container.row.rack.aisle.location.code} > ${container.row.rack.aisle.code} > ${container.row.rack.code} > ${container.row.name} > ${container.name}`;
    return {
      code: container.code,
      name: container.name,
      location: locPath,
      barcode: container.barcode || container.code,
    };
  };

  const handlePrint = () => {
    setPrintMode(true);
    setTimeout(() => {
      window.print();
      setPrintMode(false);
    }, 100);
  };

  const printLabels = () => {
    const selected = containers.filter((c) => selectedContainers.has(c.id));
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const labelsHtml = selected
      .map((c) => {
        const label = generateLabel(c);
        return `
          <div style="width: 200px; height: 120px; border: 1px solid #ccc; margin: 5px; padding: 10px; font-family: Arial; page-break-inside: avoid; display: inline-block;">
            <div style="font-size: 14px; font-weight: bold;">${label.code}</div>
            <div style="font-size: 12px;">${label.name}</div>
            <div style="font-size: 10px; color: #666;">${label.location}</div>
            <div style="margin-top: 10px; font-size: 16px; font-family: monospace;">${label.barcode}</div>
          </div>
        `;
      })
      .join("");

    printWindow.document.write(`
      <html>
        <head>
          <title>Etiquetas de Contenedores</title>
          <style>
            body { margin: 0; padding: 10px; }
            @media print { .label { page-break-inside: avoid; } }
          </style>
        </head>
        <body>${labelsHtml}</body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();

    showToast("success", "Etiquetas generadas");
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Icon name="loader" className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Etiquetas de Contenedores</h1>
          <p className="text-muted-foreground">
            Generar e imprimir etiquetas QR
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => router.push("/warehouse/locations")}
          >
            <Icon name="menu" className="mr-2 h-4 w-4" />
            Volver
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Seleccionar Contenedores</CardTitle>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={selectAll}>
                Todos
              </Button>
              <Button variant="outline" size="sm" onClick={selectNone}>
                Ninguno
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Input
            placeholder="Buscar contenedor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-sm mb-4"
          />

          {filteredContainers.length === 0 ? (
            <div className="text-center py-8 text-muted">
              <Icon
                name="package"
                className="h-12 w-12 mx-auto mb-4 opacity-50"
              />
              <p>No hay contenedores</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-96 overflow-y-auto">
              {filteredContainers.map((container) => {
                const label = generateLabel(container);
                const isSelected = selectedContainers.has(container.id);
                return (
                  <div
                    key={container.id}
                    className={`p-3 border rounded cursor-pointer ${
                      isSelected
                        ? "border-primary bg-primary/5"
                        : "hover:border-primary/50"
                    }`}
                    onClick={() => toggleContainer(container.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleContainer(container.id)}
                        />
                        <div>
                          <div className="font-medium">{label.code}</div>
                          <div className="text-sm text-muted-foreground">
                            {label.name}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {label.location}
                          </div>
                        </div>
                      </div>
                      <div className="font-mono text-xs">{label.barcode}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {selectedContainers.size > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>
              {selectedContainers.size} contenedor(es) seleccionado(s)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Button onClick={printLabels}>
              <Icon name="printer" className="mr-2 h-4 w-4" />
              Imprimir Etiquetas
            </Button>
          </CardContent>
        </Card>
      )}

      <ToastCmp />
    </div>
  );
}
