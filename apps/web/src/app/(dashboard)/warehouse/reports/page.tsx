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

interface LocationStock {
  locationCode: string;
  locationName: string;
  totalItems: number;
  totalQuantity: number;
  items: Array<{
    itemId: string;
    itemName: string;
    itemSku: string;
    itemUnit: string;
    quantity: number;
    isPrimary: boolean;
  }>;
}

interface WarehouseStats {
  locationCode: string;
  locationName: string;
  totalItems: number;
  totalQuantity: number;
  items: Array<{
    itemId: string;
    itemName: string;
    itemSku: string;
    itemUnit: string;
    quantity: number;
    isPrimary: boolean;
  }>;
}

export default function WarehouseReportsPage() {
  const router = useRouter();
  const { user, accessToken, isAuthenticated } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [locationReports, setLocationReports] = useState<LocationStock[]>([]);
  const [expandedLocations, setExpandedLocations] = useState<Set<string>>(
    new Set(),
  );
  const [search, setSearch] = useState("");
  const [totalSummary, setTotalSummary] = useState({
    totalLocations: 0,
    totalItems: 0,
    totalQuantity: 0,
  });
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
      const res = (await inventoryApi.getWarehouseStats(accessToken)) as {
        success: boolean;
        data: {
          locationStockMap: Record<string, number>;
          locationsStats: { totalLocations: number };
        };
      };

      const stocksRes = (await inventoryApi.getItemsWithLocation(
        accessToken,
      )) as {
        success: boolean;
        data: Array<{
          id: string;
          quantity: number;
          isPrimary: boolean;
          item: { id: string; name: string; sku: string; unit: string };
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
        }>;
      };

      if (res.success && stocksRes.success) {
        const stocks = stocksRes.data;

        const locationMap: Record<string, LocationStock> = {};

        stocks.forEach((stock) => {
          if (stock.container) {
            const locCode = stock.container.row.rack.aisle.location.code;
            const locName = stock.container.row.rack.aisle.location.name;

            if (!locationMap[locCode]) {
              locationMap[locCode] = {
                locationCode: locCode,
                locationName: locName,
                totalItems: 0,
                totalQuantity: 0,
                items: [],
              };
            }

            locationMap[locCode].totalItems++;
            locationMap[locCode].totalQuantity += stock.quantity;
            locationMap[locCode].items.push({
              itemId: stock.item.id,
              itemName: stock.item.name,
              itemSku: stock.item.sku,
              itemUnit: stock.item.unit,
              quantity: stock.quantity,
              isPrimary: stock.isPrimary,
            });
          }
        });

        const reports = Object.values(locationMap).sort((a, b) =>
          a.locationCode.localeCompare(b.locationCode),
        );

        setLocationReports(reports);

        const totalLoc = reports.length;
        const totalIt = reports.reduce((acc, r) => acc + r.totalItems, 0);
        const totalQty = reports.reduce((acc, r) => acc + r.totalQuantity, 0);

        setTotalSummary({
          totalLocations: totalLoc,
          totalItems: totalIt,
          totalQuantity: totalQty,
        });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const toggleLocation = (code: string) => {
    const n = new Set(expandedLocations);
    n.has(code) ? n.delete(code) : n.add(code);
    setExpandedLocations(n);
  };

  const filteredReports = locationReports.filter(
    (loc) =>
      !search ||
      loc.locationCode.toLowerCase().includes(search.toLowerCase()) ||
      loc.locationName.toLowerCase().includes(search.toLowerCase()) ||
      loc.items.some(
        (i) =>
          i.itemName.toLowerCase().includes(search.toLowerCase()) ||
          i.itemSku.toLowerCase().includes(search.toLowerCase()),
      ),
  );

  const exportCSV = () => {
    const headers = [
      "Código Ubicación",
      "Nombre Ubicación",
      "SKU Item",
      "Nombre Item",
      "Cantidad",
      "Unidad",
      "Principal",
    ];
    const rows = locationReports.flatMap((loc) =>
      loc.items.map((item) => [
        loc.locationCode,
        loc.locationName,
        item.itemSku,
        item.itemName,
        item.quantity,
        item.itemUnit,
        item.isPrimary ? "Sí" : "No",
      ]),
    );

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `reporte-ubicaciones-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    showToast("success", "Reporte exportado correctamente");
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
          <h1 className="text-2xl font-bold">Reportes de Inventario</h1>
          <p className="text-muted-foreground">Inventario por ubicación</p>
        </div>
        <Button variant="outline" onClick={exportCSV}>
          <Icon name="save" className="mr-2 h-4 w-4" />
          Exportar CSV
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-sm text-muted-foreground">
              Total Ubicaciones
            </div>
            <div className="text-2xl font-bold">
              {totalSummary.totalLocations}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-sm text-muted-foreground">Total Items</div>
            <div className="text-2xl font-bold">{totalSummary.totalItems}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-sm text-muted-foreground">Total Unidades</div>
            <div className="text-2xl font-bold">
              {totalSummary.totalQuantity}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Detalle por Ubicación</CardTitle>
            <Input
              placeholder="Buscar..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-xs"
            />
          </div>
        </CardHeader>
        <CardContent>
          {filteredReports.length === 0 ? (
            <div className="text-center py-8 text-muted">
              <Icon
                name="package"
                className="h-12 w-12 mx-auto mb-4 opacity-50"
              />
              <p>No hay datos</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredReports.map((loc) => (
                <div key={loc.locationCode} className="border rounded">
                  <div
                    className="p-3 bg-muted/50 flex items-center justify-between cursor-pointer"
                    onClick={() => toggleLocation(loc.locationCode)}
                  >
                    <div className="flex items-center gap-2">
                      <Icon
                        name={
                          expandedLocations.has(loc.locationCode)
                            ? "chevron-down"
                            : "chevron-right"
                        }
                        className="h-4 w-4"
                      />
                      <Icon name="warehouse" className="h-4 w-4" />
                      <span className="font-medium">{loc.locationCode}</span>
                      <span className="text-muted-foreground">
                        - {loc.locationName}
                      </span>
                    </div>
                    <div className="flex gap-4 text-sm">
                      <span>{loc.totalItems} items</span>
                      <span className="font-medium">
                        {loc.totalQuantity} unidades
                      </span>
                    </div>
                  </div>
                  {expandedLocations.has(loc.locationCode) && (
                    <div className="border-t">
                      <table className="w-full">
                        <thead className="bg-muted/30">
                          <tr>
                            <th className="text-left p-2 text-xs">SKU</th>
                            <th className="text-left p-2 text-xs">Nombre</th>
                            <th className="text-right p-2 text-xs">Cantidad</th>
                            <th className="text-center p-2 text-xs">
                              Principal
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {loc.items.map((item, idx) => (
                            <tr key={idx} className="border-t">
                              <td className="p-2 font-mono text-xs">
                                {item.itemSku}
                              </td>
                              <td className="p-2 text-sm">{item.itemName}</td>
                              <td className="p-2 text-right font-medium">
                                {item.quantity} {item.itemUnit}
                              </td>
                              <td className="p-2 text-center">
                                {item.isPrimary && (
                                  <span className="px-1 py-0.5 bg-primary/10 text-primary text-xs rounded">
                                    Principal
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex gap-4">
        <Button variant="outline" onClick={() => router.push("/warehouse")}>
          <Icon name="warehouse" className="mr-2 h-4 w-4" />
          Volver al Dashboard
        </Button>
        <Button
          variant="outline"
          onClick={() => router.push("/warehouse/assign")}
        >
          <Icon name="map-pin" className="mr-2 h-4 w-4" />
          Asignar Ubicaciones
        </Button>
      </div>

      <ToastCmp />
    </div>
  );
}
