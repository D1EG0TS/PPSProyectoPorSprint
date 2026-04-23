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
}

interface UserRef {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
}

interface Assignment {
  id: string;
  startDate: string;
  endDate?: string | null;
  notes?: string | null;
  vehicle: Vehicle;
  assignedTo: UserRef;
  assignedBy: UserRef;
}

export default function VehicleAssignmentsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, accessToken, isAuthenticated } = useAuthStore();

  const canRead = (user?.permissions || []).includes("fleet:read");
  const canCreate = (user?.permissions || []).includes("fleet:create");
  const canUpdate = (user?.permissions || []).includes("fleet:update");

  const [loading, setLoading] = useState(true);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);

  const [vehicleId, setVehicleId] = useState("");
  const [assignedToEmail, setAssignedToEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const getErrorMessage = (err: unknown) => {
    if (err instanceof Error) return err.message;
    if (typeof err === "string") return err;
    try {
      return JSON.stringify(err);
    } catch {
      return "Error desconocido";
    }
  };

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
      const [vehiclesRes, assignmentsRes] = (await Promise.all([
        fleetApi.listVehicles(undefined, accessToken),
        fleetApi.listAssignments({ active: "true" }, accessToken),
      ])) as [
        { success: boolean; data: { vehicles: Vehicle[] } },
        { success: boolean; data: { assignments: Assignment[] } },
      ];

      if (vehiclesRes.success) setVehicles(vehiclesRes.data.vehicles);
      if (assignmentsRes.success) setAssignments(assignmentsRes.data.assignments);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const availableVehicles = useMemo(() => {
    return vehicles.filter((v) => v.status !== "RETIRED");
  }, [vehicles]);

  const onAssign = async () => {
    if (!accessToken) return;
    if (!vehicleId || !assignedToEmail) return;
    setSaving(true);
    try {
      await fleetApi.assignVehicle(vehicleId, { assignedToEmail, notes: notes || undefined }, accessToken);
      setAssignedToEmail("");
      setNotes("");
      await loadData();
    } catch (e) {
      console.error(e);
      alert(`No se pudo asignar el vehículo: ${getErrorMessage(e)}`);
    } finally {
      setSaving(false);
    }
  };

  const onUnassign = async (vId: string) => {
    if (!accessToken) return;
    if (!confirm("¿Finalizar la asignación activa de este vehículo?")) return;
    try {
      await fleetApi.unassignVehicle(vId, accessToken);
      await loadData();
    } catch (e) {
      console.error(e);
      alert(`No se pudo finalizar la asignación: ${getErrorMessage(e)}`);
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
          <h1 className="text-2xl font-bold">Asignaciones</h1>
          <p className="text-muted-foreground">Asignar vehículos a usuarios por correo</p>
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

      {canCreate && (
        <Card>
          <CardHeader>
            <CardTitle>Nueva asignación</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Vehículo</Label>
                <select
                  value={vehicleId}
                  onChange={(e) => setVehicleId(e.target.value)}
                  className="h-11 w-full rounded-lg border border-border/70 bg-background/60 px-3 text-sm shadow-mac-inset backdrop-blur"
                >
                  <option value="">Selecciona...</option>
                  {availableVehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.plateNumber} - {v.brand} {v.model}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label>Correo del usuario</Label>
                <Input value={assignedToEmail} onChange={(e) => setAssignedToEmail(e.target.value)} placeholder="usuario@empresa.com" />
              </div>
              <div className="space-y-2">
                <Label>Notas (opcional)</Label>
                <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Motivo / referencia" />
              </div>
            </div>

            <div className="flex justify-end">
              <Button onClick={onAssign} disabled={saving || !vehicleId || !assignedToEmail}>
                {saving ? <Icon name="loader" className="mr-2 h-4 w-4 animate-spin" /> : <Icon name="user-plus" className="mr-2 h-4 w-4" />}
                Asignar
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Asignaciones activas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-3">Vehículo</th>
                  <th className="text-left p-3">Asignado a</th>
                  <th className="text-left p-3">Desde</th>
                  <th className="text-left p-3">Notas</th>
                  <th className="text-right p-3">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {assignments.map((a) => (
                  <tr key={a.id} className="border-b hover:bg-muted/30">
                    <td className="p-3">
                      <div className="font-medium">{a.vehicle.plateNumber}</div>
                      <div className="text-xs text-muted-foreground">
                        {a.vehicle.brand} {a.vehicle.model}
                      </div>
                    </td>
                    <td className="p-3 text-sm">
                      <div className="font-medium">
                        {a.assignedTo.firstName} {a.assignedTo.lastName}
                      </div>
                      <div className="text-xs text-muted-foreground">{a.assignedTo.email}</div>
                    </td>
                    <td className="p-3 text-sm">{new Date(a.startDate).toLocaleString("es-MX")}</td>
                    <td className="p-3 text-sm text-muted-foreground">{a.notes ?? "—"}</td>
                    <td className="p-3 text-right">
                      {canUpdate && (
                        <Button variant="outline" size="sm" onClick={() => onUnassign(a.vehicle.id)}>
                          <Icon name="user-x" className="mr-2 h-4 w-4" />
                          Finalizar
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
                {assignments.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-muted-foreground">
                      No hay asignaciones activas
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
