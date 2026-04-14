"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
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
import { Icon } from "@/components/icons";
import { LocationSelector } from "@/components/ui/location-selector";

interface EPPItem {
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
  location?: string;
  requiresTracking: boolean;
  category: { name: string };
  warehouse?: { name: string };
  movements?: Array<{
    id: string;
    type: string;
    quantity: number;
    createdAt: string;
    notes?: string;
  }>;
}

export default function EPPDetailPage() {
  const router = useRouter();
  const params = useParams();
  const itemId = params.id as string;

  const { user, accessToken, isAuthenticated } = useAuthStore();
  const [item, setItem] = useState<EPPItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [qrCodeData, setQrCodeData] = useState<{
    qrCode: string;
    info: {
      sku: string;
      name: string;
      category: string;
      warehouse: string;
      location: string;
      stock: number;
      unit: string;
      barcode?: string;
    };
  } | null>(null);
  const [loadingQR, setLoadingQR] = useState(false);

  const userRoleLevel = user?.role?.level ?? 999;
  const canCreateMovement = (user?.permissions || []).includes(
    "inventory:create",
  );

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    loadData();
  }, [isAuthenticated, itemId]);

  const loadData = async () => {
    if (!accessToken || !itemId) return;

    try {
      const res = (await inventoryApi.get(itemId, accessToken)) as {
        success: boolean;
        data: EPPItem;
      };
      if (res.success) setItem(res.data);
    } catch (err) {
      console.error("Error loading item:", err);
    } finally {
      setLoading(false);
    }
  };

  const loadQRCode = async () => {
    if (!accessToken || !itemId) return;
    setLoadingQR(true);
    try {
      const res = (await inventoryApi.getQRCode(itemId, accessToken)) as {
        success: boolean;
        data: {
          qrCode: string;
          info: {
            sku: string;
            name: string;
            category: string;
            warehouse: string;
            location: string;
            stock: number;
            unit: string;
            barcode?: string;
          };
        };
      };
      if (res.success) setQrCodeData(res.data);
    } catch (err) {
      console.error("Error loading QR:", err);
    } finally {
      setLoadingQR(false);
    }
  };

  const printQR = () => {
    if (!qrCodeData) return;
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head><title>QR - ${qrCodeData.info.name}</title>
        <style>body{font-family:Arial;text-align:center;padding:20px}.qr-container{border:2px solid #000;padding:20px;display:inline-block}img{max-width:200px}.info{margin-top:10px;font-size:12px}.name{font-weight:bold;font-size:14px}</style>
        </head>
        <body>
          <div class="qr-container">
            <img src="${qrCodeData.qrCode}" alt="QR" />
            <div class="info"><div class="name">${qrCodeData.info.name}</div><div>SKU: ${qrCodeData.info.sku}</div><div>Stock: ${qrCodeData.info.stock} ${qrCodeData.info.unit}</div><div>Ubicación: ${qrCodeData.info.location}</div></div>
          </div>
          <script>window.print();</script>
        </body>
        </html>`);
      printWindow.document.close();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Icon name="loader" className="animate-spin h-8 w-8 text-primary" />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">EPP no encontrado</p>
        <Button variant="link" onClick={() => router.push("/inventory/epp")}>
          Volver a EPP
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div className="mb-6">
        <Button variant="ghost" onClick={() => router.push("/inventory/epp")}>
          <Icon name="chevron-right" className="mr-2 h-4 w-4 rotate-180" />
          Volver a EPP
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Stock Actual</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {item.currentStock} {item.unit}
            </div>
            <p className="text-xs text-muted-foreground">
              Mín: {item.minStock}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">SKU</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-mono">{item.sku}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Categoría</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">{item.category?.name}</div>
          </CardContent>
        </Card>
      </div>

      {accessToken && (
        <Card>
          <CardHeader>
            <CardTitle>Ubicación en Almacén</CardTitle>
            <CardDescription>
              Gestiona las ubicaciones donde se almacena este EPP
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LocationSelector itemId={itemId} token={accessToken} />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>QR y Código de Barras</CardTitle>
            <CardDescription>
              Código QR para identificación del item
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={loadQRCode}
            disabled={loadingQR}
          >
            <Icon name="qr-code" className="mr-2 h-4 w-4" />
            {loadingQR ? "Cargando..." : "Generar QR"}
          </Button>
        </CardHeader>
        {qrCodeData && (
          <CardContent>
            <div className="flex flex-col md:flex-row gap-6 items-center">
              <div className="border p-4 rounded-lg bg-white">
                <img
                  src={qrCodeData.qrCode}
                  alt="QR Code"
                  className="w-40 h-40"
                />
              </div>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="font-medium">Nombre:</span>{" "}
                  {qrCodeData.info.name}
                </div>
                <div>
                  <span className="font-medium">SKU:</span>{" "}
                  {qrCodeData.info.sku}
                </div>
                <div>
                  <span className="font-medium">Categoría:</span>{" "}
                  {qrCodeData.info.category}
                </div>
                <div>
                  <span className="font-medium">Almacén:</span>{" "}
                  {qrCodeData.info.warehouse}
                </div>
                <div>
                  <span className="font-medium">Ubicación:</span>{" "}
                  {qrCodeData.info.location}
                </div>
                <div>
                  <span className="font-medium">Stock:</span>{" "}
                  {qrCodeData.info.stock} {qrCodeData.info.unit}
                </div>
              </div>
              <Button onClick={printQR} className="ml-auto">
                <Icon name="printer" className="mr-2 h-4 w-4" />
                Imprimir
              </Button>
            </div>
          </CardContent>
        )}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{item.name}</CardTitle>
          <CardDescription>{item.category?.name}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Código de barras:</span>{" "}
              {item.barcode || "No definido"}
            </div>
            <div>
              <span className="text-muted-foreground">Almacén:</span>{" "}
              {item.warehouse?.name || "No asignado"}
            </div>
            <div>
              <span className="text-muted-foreground">Precio:</span>{" "}
              {item.purchasePrice ? `$${item.purchasePrice}` : "No definido"}
            </div>
            <div>
              <span className="text-muted-foreground">Ubicación:</span>{" "}
              {item.location || "No definida"}
            </div>
            {item.description && (
              <div className="col-span-2">
                <span className="text-muted-foreground">Descripción:</span>{" "}
                {item.description}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Historial de Entregas</CardTitle>
        </CardHeader>
        <CardContent>
          {item.movements && item.movements.length > 0 ? (
            <div className="space-y-2">
              {item.movements.slice(0, 10).map((m) => (
                <div
                  key={m.id}
                  className="flex justify-between text-sm border-b pb-2"
                >
                  <span className="text-red-600">Entrega</span>
                  <span>
                    {m.quantity} {item.unit}
                  </span>
                  <span className="text-muted-foreground">
                    {m.notes || "Sin notas"}
                  </span>
                  <span className="text-muted-foreground">
                    {new Date(m.createdAt).toLocaleDateString("es-MX")}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-center py-4">
              No hay entregas registradas
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
