"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { fleetApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Icon } from "@/components/icons";

interface Vehicle {
  id: string;
  plateNumber: string;
  brand: string;
  model: string;
  status: string;
  currentMileage: number;
}

interface Maintenance {
  id: string;
  type: string;
  description: string;
  performedAt: string;
  mileageAtService?: number | null;
  cost?: number | null;
  nextDueDate?: string | null;
  notes?: string | null;
  vehicle: Vehicle;
  performedBy?: { firstName: string; lastName: string; email: string } | null;
}

export default function VehicleMaintenancePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, accessToken, isAuthenticated } = useAuthStore();

  const canRead = (user?.permissions || []).includes("fleet:read");
  const canCreateMaintenance = (user?.permissions || []).includes("fleet:maintenance");

  const [loading, setLoading] = useState(true);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [maintenances, setMaintenances] = useState<Maintenance[]>([]);

  const [vehicleId, setVehicleId] = useState("");
  const [type, setType] = useState<"preventive" | "corrective">("preventive");
  const [description, setDescription] = useState("");
  const [mileageAtService, setMileageAtService] = useState("");
  const [cost, setCost] = useState("");
  const [nextDueDate, setNextDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [statusAfter, setStatusAfter] = useState<"" | "AVAILABLE" | "MAINTENANCE">("MAINTENANCE");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    if (!canRead) {
      router.push("/dashboard");
      return;
    }
    loadData();
  }, [isAuthenticated, canRead]);

  useEffect(() => {
    const vehicleIdFromUrl = searchParams.get("vehicleId");
    if (vehicleIdFromUrl) setVehicleId(vehicleIdFromUrl);
  }, [searchParams]);

  const loadData = async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const [vehiclesRes, maintRes] = (await Promise.all([
        fleetApi.listVehicles(undefined, accessToken),
        fleetApi.listMaintenances({ limit: "200" }, accessToken),
      ])) as [
        { success: boolean; data: { vehicles: Vehicle[] } },
        { success: boolean; data: { maintenances: Maintenance[] } },
      ];

      if (vehiclesRes.success) setVehicles(vehiclesRes.data.vehicles);
      if (maintRes.success) setMaintenances(maintRes.data.maintenances);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const vehicleOptions = useMemo(() => {
    return vehicles.filter((v) => v.status !== "RETIRED");
  }, [vehicles]);

  const getMaintenanceTypeLabel = (t: string) => {
    if (t === "preventive") return "Preventivo";
    if (t === "corrective") return "Correctivo";
    return t;
  };

  const onCreate = async () => {
    if (!accessToken) return;
    if (!vehicleId || !description.trim()) return;
    setSaving(true);
    try {
      await fleetApi.addMaintenance(
        vehicleId,
        {
          type,
          description,
          mileageAtService: mileageAtService ? Number(mileageAtService) : undefined,
          cost: cost ? Number(cost) : undefined,
          nextDueDate: nextDueDate ? new Date(nextDueDate).toISOString() : undefined,
          notes: notes || undefined,
          statusAfter: statusAfter || undefined,
        },
        accessToken,
      );
      setDescription("");
      setMileageAtService("");
      setCost("");
      setNextDueDate("");
      setNotes("");
      await loadData();
    } catch (e) {
      console.error(e);
      alert("No se pudo registrar el mantenimiento");
    } finally {
      setSaving(false);
    }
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
          <h1 className="text-2xl font-bold">Mantenimiento Vehicular</h1>
          <p className="text-muted-foreground">Historial y registro de servicios</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => router.push("/vehicles/list")}>
            <Icon name="arrow-left" className="mr-2 h-4 w-4" />
            Vehículos
          </Button>
          <Button variant="outline" onClick={loadData}>
            <Icon name="refresh-cw" className="mr-2 h-4 w-4" />
            Actualizar
          </Button>
        </div>
      </div>

      {canCreateMaintenance && (
        <Card>
          <CardHeader>
            <CardTitle>Registrar mantenimiento</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Vehículo</Label>
                <select
                  value={vehicleId}
                  onChange={(e) => setVehicleId(e.target.value)}
                  className="h-11 w-full rounded-lg border border-border/70 bg-background/60 px-3 text-sm shadow-mac-inset backdrop-blur"
                >
                  <option value="">Selecciona...</option>
                  {vehicleOptions.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.plateNumber} - {v.brand} {v.model}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label>Tipo</Label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as typeof type)}
                  className="h-11 w-full rounded-lg border border-border/70 bg-background/60 px-3 text-sm shadow-mac-inset backdrop-blur"
                >
                  <option value="preventive">Preventivo</option>
                  <option value="corrective">Correctivo</option>
                </select>
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label>Descripción</Label>
                <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Detalle del servicio" />
              </div>
              <div className="space-y-2">
                <Label>Kilometraje (opcional)</Label>
                <Input value={mileageAtService} onChange={(e) => setMileageAtService(e.target.value)} placeholder="56000" />
              </div>
              <div className="space-y-2">
                <Label>Costo (opcional)</Label>
                <Input value={cost} onChange={(e) => setCost(e.target.value)} placeholder="0.00" />
              </div>
              <div className="space-y-2">
                <Label>Próximo servicio (opcional)</Label>
                <input
                  type="datetime-local"
                  value={nextDueDate}
                  onChange={(e) => setNextDueDate(e.target.value)}
                  className="h-11 w-full rounded-lg border border-border/70 bg-background/60 px-3 text-sm shadow-mac-inset backdrop-blur"
                />
              </div>
              <div className="space-y-2">
                <Label>Estado después</Label>
                <select
                  value={statusAfter}
                  onChange={(e) => setStatusAfter(e.target.value as typeof statusAfter)}
                  className="h-11 w-full rounded-lg border border-border/70 bg-background/60 px-3 text-sm shadow-mac-inset backdrop-blur"
                >
                  <option value="MAINTENANCE">Mantenimiento</option>
                  <option value="AVAILABLE">Disponible</option>
                  <option value="">No cambiar</option>
                </select>
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label>Notas (opcional)</Label>
                <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Observaciones" />
              </div>
            </div>
            <div className="flex justify-end">
              <Button onClick={onCreate} disabled={saving || !vehicleId || !description.trim()}>
                {saving ? <Icon name="loader" className="mr-2 h-4 w-4 animate-spin" /> : <Icon name="plus" className="mr-2 h-4 w-4" />}
                Registrar
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Historial</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-3">Vehículo</th>
                  <th className="text-left p-3">Fecha</th>
                  <th className="text-left p-3">Tipo</th>
                  <th className="text-left p-3">Descripción</th>
                  <th className="text-right p-3">Km</th>
                  <th className="text-right p-3">Costo</th>
                </tr>
              </thead>
              <tbody>
                {maintenances.map((m) => (
                  <tr key={m.id} className="border-b hover:bg-muted/30">
                    <td className="p-3">
                      <div className="font-medium">{m.vehicle.plateNumber}</div>
                      <div className="text-xs text-muted-foreground">
                        {m.vehicle.brand} {m.vehicle.model}
                      </div>
                    </td>
                    <td className="p-3 text-sm">{new Date(m.performedAt).toLocaleString("es-MX")}</td>
                    <td className="p-3 text-sm">{getMaintenanceTypeLabel(m.type)}</td>
                    <td className="p-3 text-sm">
                      <div className="font-medium">{m.description}</div>
                      {m.notes && <div className="text-xs text-muted-foreground">{m.notes}</div>}
                      {m.performedBy && (
                        <div className="text-xs text-muted-foreground">
                          {m.performedBy.firstName} {m.performedBy.lastName}
                        </div>
                      )}
                    </td>
                    <td className="p-3 text-right font-mono text-sm">
                      {m.mileageAtService != null ? m.mileageAtService.toLocaleString("es-MX") : "—"}
                    </td>
                    <td className="p-3 text-right font-mono text-sm">
                      {m.cost != null ? Number(m.cost).toLocaleString("es-MX", { style: "currency", currency: "MXN" }) : "—"}
                    </td>
                  </tr>
                ))}
                {maintenances.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-muted-foreground">
                      No hay mantenimientos registrados
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
