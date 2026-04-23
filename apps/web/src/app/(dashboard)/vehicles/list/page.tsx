"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { fleetApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Icon } from "@/components/icons";

type VehicleStatus = "AVAILABLE" | "ASSIGNED" | "MAINTENANCE" | "RETIRED";

interface AssignedTo {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
}

interface Vehicle {
  id: string;
  plateNumber: string;
  vin?: string | null;
  brand: string;
  model: string;
  year?: number | null;
  type: string;
  status: VehicleStatus;
  currentMileage: number;
  isActive: boolean;
  assignments?: { assignedTo: AssignedTo }[];
}

export default function VehiclesListPage() {
  const router = useRouter();
  const { user, accessToken, isAuthenticated } = useAuthStore();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | VehicleStatus>("all");

  const canRead = (user?.permissions || []).includes("fleet:read");
  const canCreate = (user?.permissions || []).includes("fleet:create");
  const canUpdate = (user?.permissions || []).includes("fleet:update");
  const canDelete = (user?.permissions || []).includes("fleet:delete");
  const canMaintenance = (user?.permissions || []).includes("fleet:maintenance");

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    if (!canRead) {
      router.push("/dashboard");
      return;
    }
    loadVehicles();
  }, [isAuthenticated, canRead]);

  const loadVehicles = async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const res = (await fleetApi.listVehicles(
        status === "all" ? undefined : { status },
        accessToken,
      )) as { success: boolean; data: { vehicles: Vehicle[] } };
      if (res.success) setVehicles(res.data.vehicles);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const filteredVehicles = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return vehicles;
    return vehicles.filter((v) => {
      const haystack = `${v.plateNumber} ${v.brand} ${v.model} ${v.vin ?? ""}`.toLowerCase();
      return haystack.includes(term);
    });
  }, [vehicles, search]);

  const stats = useMemo(() => {
    const all = vehicles.filter((v) => v.isActive);
    const countBy = (s: VehicleStatus) => all.filter((v) => v.status === s).length;
    return {
      total: all.length,
      available: countBy("AVAILABLE"),
      assigned: countBy("ASSIGNED"),
      maintenance: countBy("MAINTENANCE"),
    };
  }, [vehicles]);

  const getStatusLabel = (s: VehicleStatus) => {
    if (s === "AVAILABLE") return "Disponible";
    if (s === "ASSIGNED") return "Asignado";
    if (s === "MAINTENANCE") return "Mantenimiento";
    return "Baja";
  };

  const getTypeLabel = (t: string) => {
    if (t === "vehicle") return "Auto";
    if (t === "pickup") return "Pickup";
    if (t === "truck") return "Camión";
    if (t === "van") return "Van";
    if (t === "motorcycle") return "Moto";
    return t;
  };

  const statusBadge = (s: VehicleStatus) => {
    if (s === "AVAILABLE") return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
    if (s === "ASSIGNED") return "bg-blue-500/15 text-blue-700 dark:text-blue-300";
    if (s === "MAINTENANCE") return "bg-amber-500/15 text-amber-700 dark:text-amber-300";
    return "bg-zinc-500/15 text-zinc-700 dark:text-zinc-300";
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
          <h1 className="text-2xl font-bold">Flota Vehicular</h1>
          <p className="text-muted-foreground">Vehículos, asignaciones y mantenimiento</p>
        </div>
        <div className="flex gap-2">
          {canMaintenance && (
            <Button variant="outline" onClick={() => router.push("/vehicles/maintenance")}>
              <Icon name="wrench" className="mr-2 h-4 w-4" />
              Mantenimiento
            </Button>
          )}
          {canCreate && (
            <Button variant="outline" onClick={() => router.push("/vehicles/assignments")}>
              <Icon name="users" className="mr-2 h-4 w-4" />
              Asignaciones
            </Button>
          )}
          {canRead && (
            <Button variant="outline" onClick={() => router.push("/vehicles/insurance")}>
              <Icon name="shield" className="mr-2 h-4 w-4" />
              Seguros
            </Button>
          )}
          {canCreate && (
            <Button onClick={() => router.push("/vehicles/new")}>
              <Icon name="plus" className="mr-2 h-4 w-4" />
              Nuevo Vehículo
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Disponibles</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">{stats.available}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Asignados</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.assigned}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">En Mantenimiento</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{stats.maintenance}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <Input
              placeholder="Buscar por placas, marca, modelo o VIN..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-xl"
            />
            <div className="flex items-center gap-2">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as typeof status)}
                className="h-11 rounded-lg border border-border/70 bg-background/60 px-3 text-sm shadow-mac-inset backdrop-blur"
              >
                <option value="all">Todos</option>
                <option value="AVAILABLE">Disponible</option>
                <option value="ASSIGNED">Asignado</option>
                <option value="MAINTENANCE">Mantenimiento</option>
                <option value="RETIRED">Baja</option>
              </select>
              <Button variant="outline" onClick={loadVehicles}>
                <Icon name="refresh-cw" className="mr-2 h-4 w-4" />
                Actualizar
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-3">Placas</th>
                  <th className="text-left p-3">Vehículo</th>
                  <th className="text-left p-3">Estado</th>
                  <th className="text-left p-3">Asignado a</th>
                  <th className="text-right p-3">Km</th>
                  <th className="text-right p-3">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredVehicles.map((v) => {
                  const assignedTo = v.assignments?.[0]?.assignedTo;
                  return (
                    <tr key={v.id} className="border-b hover:bg-muted/30">
                      <td className="p-3 font-mono text-sm">{v.plateNumber}</td>
                      <td className="p-3">
                        <div className="font-medium">
                          {v.brand} {v.model} {v.year ? `(${v.year})` : ""}
                        </div>
                        <div className="text-xs text-muted-foreground">{getTypeLabel(v.type)}</div>
                      </td>
                      <td className="p-3">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${statusBadge(v.status)}`}>
                          {getStatusLabel(v.status)}
                        </span>
                      </td>
                      <td className="p-3 text-sm">
                        {assignedTo
                          ? `${assignedTo.firstName} ${assignedTo.lastName}`
                          : "—"}
                      </td>
                      <td className="p-3 text-right font-mono text-sm">
                        {v.currentMileage.toLocaleString("es-MX")}
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex justify-end gap-2">
                          {(canCreate || canUpdate) && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => router.push(`/vehicles/assignments?vehicleId=${v.id}`)}
                            >
                              <Icon name="user-plus" className="mr-2 h-4 w-4" />
                              Asignar
                            </Button>
                          )}
                          {canMaintenance && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => router.push(`/vehicles/maintenance?vehicleId=${v.id}`)}
                            >
                              <Icon name="wrench" className="mr-2 h-4 w-4" />
                              Mantenimiento
                            </Button>
                          )}
                          {canRead && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => router.push(`/vehicles/insurance?vehicleId=${v.id}`)}
                            >
                              <Icon name="shield" className="mr-2 h-4 w-4" />
                              Seguros
                            </Button>
                          )}
                          {canDelete && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-destructive border-destructive/40 hover:bg-destructive/10"
                              onClick={async () => {
                                if (!accessToken) return;
                                if (!confirm(`Dar de baja el vehículo ${v.plateNumber}?`)) return;
                                await fleetApi.deleteVehicle(v.id, accessToken);
                                await loadVehicles();
                              }}
                            >
                              <Icon name="trash-2" className="mr-2 h-4 w-4" />
                              Baja
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredVehicles.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-muted-foreground">
                      No hay vehículos que mostrar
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
