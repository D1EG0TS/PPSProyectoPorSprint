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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Icon } from "@/components/icons";
import { LocationSelector } from "@/components/ui/location-selector";

interface Tool {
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
  }>;
}

export default function ToolDetailPage() {
  const router = useRouter();
  const params = useParams();
  const toolId = params.id as string;

  const { user, accessToken, isAuthenticated } = useAuthStore();
  const [tool, setTool] = useState<Tool | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAssignForm, setShowAssignForm] = useState(false);
  const [assignData, setAssignData] = useState({ quantity: 1, notes: "" });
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
  }, [isAuthenticated, toolId]);

  const loadData = async () => {
    if (!accessToken || !toolId) return;

    try {
      const res = (await inventoryApi.get(toolId, accessToken)) as {
        success: boolean;
        data: Tool;
      };
      if (res.success) setTool(res.data);
    } catch (err) {
      console.error("Error loading tool:", err);
    } finally {
      setLoading(false);
    }
  };

  const loadQRCode = async () => {
    if (!accessToken || !toolId) return;
    setLoadingQR(true);
    try {
      const res = (await inventoryApi.getQRCode(toolId, accessToken)) as {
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

  const handleAssign = async (type: "OUT" | "IN") => {
    if (!accessToken || !tool) return;

    try {
      const response = (await inventoryApi.createMovement(
        {
          type,
          itemId: tool.id,
          quantity: parseInt(assignData.quantity.toString()),
          notes: assignData.notes || undefined,
        },
        accessToken,
      )) as { success: boolean; error?: { message: string } };

      if (response.success) {
        setShowAssignForm(false);
        setAssignData({ quantity: 1, notes: "" });
        loadData();
      } else {
        alert(response.error?.message || "Error al registrar movimiento");
      }
    } catch (err) {
      console.error("Error:", err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Icon name="loader" className="animate-spin h-8 w-8 text-primary" />
      </div>
    );
  }

  if (!tool) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">Herramienta no encontrada</p>
        <Button variant="link" onClick={() => router.push("/inventory/tools")}>
          Volver a herramientas
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div className="mb-6">
        <Button variant="ghost" onClick={() => router.push("/inventory/tools")}>
          <Icon name="chevron-right" className="mr-2 h-4 w-4 rotate-180" />
          Volver a herramientas
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Stock Actual</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {tool.currentStock} {tool.unit}
            </div>
            <p className="text-xs text-muted-foreground">
              Mín: {tool.minStock}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">SKU</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-mono">{tool.sku}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Ubicación</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">
              {tool.location || "Sin asignar"}
            </div>
          </CardContent>
        </Card>
      </div>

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
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{tool.name}</CardTitle>
              <CardDescription>{tool.category?.name}</CardDescription>
            </div>
            {canCreateMovement && userRoleLevel <= 2 && (
              <div className="flex gap-2">
                <Button onClick={() => setShowAssignForm(true)}>
                  <Icon name="plus" className="mr-2 h-4 w-4" />
                  Préstamo/Devolución
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Código de barras:</span>{" "}
              {tool.barcode || "No definido"}
            </div>
            <div>
              <span className="text-muted-foreground">Precio compra:</span>{" "}
              {tool.purchasePrice ? `$${tool.purchasePrice}` : "No definido"}
            </div>
            <div>
              <span className="text-muted-foreground">Seguimiento:</span>{" "}
              {tool.requiresTracking ? "Sí" : "No"}
            </div>
            {tool.description && (
              <div className="col-span-2">
                <span className="text-muted-foreground">Descripción:</span>{" "}
                {tool.description}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {accessToken && (
        <Card>
          <CardHeader>
            <CardTitle>Ubicación en Almacén</CardTitle>
            <CardDescription>
              Gestiona las ubicaciones donde se almacena este item
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LocationSelector itemId={toolId} token={accessToken} />
          </CardContent>
        </Card>
      )}

      {showAssignForm && (
        <Card>
          <CardHeader>
            <CardTitle>Registrar Préstamo / Devolución</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Cantidad</Label>
                <Input
                  type="number"
                  min="1"
                  max={tool.currentStock + 1}
                  value={assignData.quantity}
                  onChange={(e) =>
                    setAssignData({
                      ...assignData,
                      quantity: parseInt(e.target.value) || 1,
                    })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Notas</Label>
                <Input
                  value={assignData.notes}
                  onChange={(e) =>
                    setAssignData({ ...assignData, notes: e.target.value })
                  }
                  placeholder="Nombre del trabajador, motivo, etc."
                />
              </div>
              <div className="flex gap-2">
                <Button onClick={() => handleAssign("OUT")}>
                  <Icon name="plus" className="mr-2 h-4 w-4" />
                  Préstamo (Salida)
                </Button>
                <Button variant="outline" onClick={() => handleAssign("IN")}>
                  <Icon name="x" className="mr-2 h-4 w-4" />
                  Devolución (Entrada)
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setShowAssignForm(false)}
                >
                  Cancelar
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {tool.movements && tool.movements.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Últimos Movimientos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {tool.movements.slice(0, 10).map((m) => (
                <div
                  key={m.id}
                  className="flex justify-between text-sm border-b pb-2"
                >
                  <span
                    className={
                      m.type === "IN" ? "text-green-600" : "text-red-600"
                    }
                  >
                    {m.type === "IN" ? "Devolución" : "Préstamo"}
                  </span>
                  <span>
                    {m.quantity} {tool.unit}
                  </span>
                  <span className="text-muted-foreground">
                    {new Date(m.createdAt).toLocaleDateString("es-MX")}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
