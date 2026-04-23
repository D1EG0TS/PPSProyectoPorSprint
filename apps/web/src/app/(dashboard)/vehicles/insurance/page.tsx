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

type InsuranceComputedStatus = "Vigente" | "Próximo a vencer" | "Vencido";

interface Vehicle {
  id: string;
  plateNumber: string;
  brand: string;
  model: string;
  status: string;
}

interface VehicleInsurancePolicy {
  id: string;
  vehicleId: string;
  insurer: string;
  policyNumber: string;
  insuranceType: string;
  startDate: string;
  endDate: string;
  cost: string | number;
  notes?: string | null;
  fileUrl?: string | null;
  fileName?: string | null;
  fileMimeType?: string | null;
  fileSize?: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  durationDays?: number;
  computedStatus?: InsuranceComputedStatus;
  daysToExpire?: number;
}

export default function VehicleInsurancePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, accessToken, isAuthenticated } = useAuthStore();

  const canRead = (user?.permissions || []).includes("fleet:read");
  const canManage = (user?.permissions || []).includes("fleet:insurance");

  const [loading, setLoading] = useState(true);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vehicleId, setVehicleId] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | InsuranceComputedStatus>("all");
  const [policies, setPolicies] = useState<VehicleInsurancePolicy[]>([]);

  const [editingPolicyId, setEditingPolicyId] = useState<string | null>(null);
  const [form, setForm] = useState({
    insurer: "",
    policyNumber: "",
    insuranceType: "",
    startDate: "",
    endDate: "",
    cost: "",
    notes: "",
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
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
    loadVehicles();
  }, [isAuthenticated, canRead]);

  useEffect(() => {
    const vehicleIdFromUrl = searchParams.get("vehicleId");
    if (vehicleIdFromUrl) setVehicleId(vehicleIdFromUrl);
  }, [searchParams]);

  useEffect(() => {
    if (!vehicleId) return;
    loadPolicies(vehicleId);
  }, [vehicleId, statusFilter]);

  const loadVehicles = async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const res = (await fleetApi.listVehicles(undefined, accessToken)) as {
        success: boolean;
        data: { vehicles: Vehicle[] };
      };
      if (res.success) {
        setVehicles(res.data.vehicles);
        const fromUrl = searchParams.get("vehicleId");
        setVehicleId(fromUrl || res.data.vehicles[0]?.id || "");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadPolicies = async (vId: string) => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const params =
        statusFilter === "all" ? undefined : { status: statusFilter };
      const res = (await fleetApi.listInsurances(vId, params, accessToken)) as {
        success: boolean;
        data: { policies: VehicleInsurancePolicy[] };
      };
      if (res.success) setPolicies(res.data.policies);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const currentVehicle = useMemo(() => {
    return vehicles.find((v) => v.id === vehicleId);
  }, [vehicles, vehicleId]);

  const statusBadge = (s?: InsuranceComputedStatus) => {
    if (s === "Vigente") return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
    if (s === "Próximo a vencer") return "bg-amber-500/15 text-amber-700 dark:text-amber-300";
    if (s === "Vencido") return "bg-red-500/15 text-red-700 dark:text-red-300";
    return "bg-zinc-500/15 text-zinc-700 dark:text-zinc-300";
  };

  const resetForm = () => {
    setEditingPolicyId(null);
    setForm({
      insurer: "",
      policyNumber: "",
      insuranceType: "",
      startDate: "",
      endDate: "",
      cost: "",
      notes: "",
    });
    setSelectedFile(null);
  };

  const onEdit = (p: VehicleInsurancePolicy) => {
    const formEl = document.getElementById("insurance-form");
    formEl?.scrollIntoView({ behavior: "smooth", block: "start" });
    setEditingPolicyId(p.id);
    setForm({
      insurer: p.insurer,
      policyNumber: p.policyNumber,
      insuranceType: p.insuranceType,
      startDate: p.startDate.slice(0, 10),
      endDate: p.endDate.slice(0, 10),
      cost: String(p.cost ?? ""),
      notes: p.notes ?? "",
    });
    setSelectedFile(null);
  };

  const onSave = async () => {
    if (!accessToken) return;
    if (!vehicleId) return;

    setSaving(true);
    try {
      const payload = {
        insurer: form.insurer,
        policyNumber: form.policyNumber,
        insuranceType: form.insuranceType,
        startDate: form.startDate,
        endDate: form.endDate,
        cost: Number(form.cost),
        notes: form.notes || undefined,
      };

      let policyId = editingPolicyId;

      if (editingPolicyId) {
        const res = (await fleetApi.updateInsurance(vehicleId, editingPolicyId, payload, accessToken)) as {
          success: boolean;
          data: { policy: VehicleInsurancePolicy };
        };
        if (res.success) policyId = res.data.policy.id;
      } else {
        const res = (await fleetApi.createInsurance(vehicleId, payload, accessToken)) as {
          success: boolean;
          data: { policy: VehicleInsurancePolicy };
        };
        if (res.success) policyId = res.data.policy.id;
      }

      if (selectedFile && policyId) {
        await fleetApi.uploadInsuranceFile(vehicleId, policyId, selectedFile, accessToken);
      }

      resetForm();
      await loadPolicies(vehicleId);
    } catch (e) {
      console.error(e);
      alert(`No se pudo guardar la póliza: ${getErrorMessage(e)}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading && vehicles.length === 0) {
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
          <h1 className="text-2xl font-bold">Seguros</h1>
          <p className="text-muted-foreground">
            Gestión de pólizas por vehículo {currentVehicle ? `(${currentVehicle.plateNumber})` : ""}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => router.push("/vehicles/list")}>
            <Icon name="arrow-left" className="mr-2 h-4 w-4" />
            Vehículos
          </Button>
          <Button variant="outline" onClick={() => vehicleId && loadPolicies(vehicleId)}>
            <Icon name="refresh-cw" className="mr-2 h-4 w-4" />
            Actualizar
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filtro</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Vehículo</Label>
            <select
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              className="h-11 w-full rounded-lg border border-border/70 bg-background/60 px-3 text-sm shadow-mac-inset backdrop-blur"
            >
              <option value="">Selecciona...</option>
              {vehicles
                .filter((v) => v.status !== "RETIRED")
                .map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.plateNumber} - {v.brand} {v.model}
                  </option>
                ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label>Estado</Label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className="h-11 w-full rounded-lg border border-border/70 bg-background/60 px-3 text-sm shadow-mac-inset backdrop-blur"
            >
              <option value="all">Todos</option>
              <option value="Vigente">Vigente</option>
              <option value="Próximo a vencer">Próximo a vencer</option>
              <option value="Vencido">Vencido</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {canManage && (
        <Card id="insurance-form">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>{editingPolicyId ? "Editar póliza" : "Nueva póliza"}</CardTitle>
              {editingPolicyId && (
                <Button variant="outline" onClick={resetForm}>
                  Cancelar
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Aseguradora</Label>
                <Input value={form.insurer} onChange={(e) => setForm((s) => ({ ...s, insurer: e.target.value }))} placeholder="Nombre de la compañía" />
              </div>
              <div className="space-y-2">
                <Label>Número de póliza</Label>
                <Input value={form.policyNumber} onChange={(e) => setForm((s) => ({ ...s, policyNumber: e.target.value }))} placeholder="POL-123" />
              </div>
              <div className="space-y-2">
                <Label>Tipo de seguro</Label>
                <Input value={form.insuranceType} onChange={(e) => setForm((s) => ({ ...s, insuranceType: e.target.value }))} placeholder="Cobertura amplia" />
              </div>
              <div className="space-y-2">
                <Label>Fecha de inicio</Label>
                <input
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm((s) => ({ ...s, startDate: e.target.value }))}
                  className="h-11 w-full rounded-lg border border-border/70 bg-background/60 px-3 text-sm shadow-mac-inset backdrop-blur"
                />
              </div>
              <div className="space-y-2">
                <Label>Fecha de vencimiento</Label>
                <input
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm((s) => ({ ...s, endDate: e.target.value }))}
                  className="h-11 w-full rounded-lg border border-border/70 bg-background/60 px-3 text-sm shadow-mac-inset backdrop-blur"
                />
              </div>
              <div className="space-y-2">
                <Label>Costo</Label>
                <Input value={form.cost} onChange={(e) => setForm((s) => ({ ...s, cost: e.target.value }))} placeholder="0.00" />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label>Notas adicionales (opcional)</Label>
                <Input value={form.notes} onChange={(e) => setForm((s) => ({ ...s, notes: e.target.value }))} placeholder="Observaciones" />
              </div>
              <div className="space-y-2">
                <Label>Archivo adjunto (PDF o imagen)</Label>
                <input
                  type="file"
                  accept="application/pdf,image/png,image/jpeg,image/webp"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="h-11 w-full rounded-lg border border-border/70 bg-background/60 px-3 text-sm shadow-mac-inset backdrop-blur"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                onClick={onSave}
                disabled={
                  saving ||
                  !vehicleId ||
                  !form.insurer.trim() ||
                  !form.policyNumber.trim() ||
                  !form.insuranceType.trim() ||
                  !form.startDate ||
                  !form.endDate ||
                  !form.cost
                }
              >
                {saving ? (
                  <Icon name="loader" className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Icon name="save" className="mr-2 h-4 w-4" />
                )}
                Guardar
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Historial de pólizas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-3">Aseguradora</th>
                  <th className="text-left p-3">Póliza</th>
                  <th className="text-left p-3">Tipo</th>
                  <th className="text-left p-3">Vigencia</th>
                  <th className="text-left p-3">Estado</th>
                  <th className="text-right p-3">Costo</th>
                  <th className="text-right p-3">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {policies.map((p) => (
                  <tr key={p.id} className="border-b hover:bg-muted/30">
                    <td className="p-3">
                      <div className="font-medium">{p.insurer}</div>
                      <div className="text-xs text-muted-foreground">
                        {p.fileName ? p.fileName : "Sin archivo"}
                      </div>
                    </td>
                    <td className="p-3 font-mono text-sm">{p.policyNumber}</td>
                    <td className="p-3 text-sm">{p.insuranceType}</td>
                    <td className="p-3 text-sm">
                      <div>
                        {new Date(p.startDate).toLocaleDateString("es-MX")} -{" "}
                        {new Date(p.endDate).toLocaleDateString("es-MX")}
                      </div>
                      {typeof p.durationDays === "number" && (
                        <div className="text-xs text-muted-foreground">
                          Duración: {p.durationDays} días
                        </div>
                      )}
                    </td>
                    <td className="p-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${statusBadge(p.computedStatus)}`}
                        title={
                          typeof p.daysToExpire === "number"
                            ? `Días para vencer: ${p.daysToExpire}`
                            : undefined
                        }
                      >
                        {p.computedStatus ?? "—"}
                      </span>
                    </td>
                    <td className="p-3 text-right font-mono text-sm">
                      {Number(p.cost).toLocaleString("es-MX", {
                        style: "currency",
                        currency: "MXN",
                      })}
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex justify-end gap-2">
                        {p.fileUrl && (
                          <Button variant="outline" size="sm" asChild>
                            <a href={p.fileUrl} target="_blank" rel="noreferrer">
                              <Icon name="file-text" className="mr-2 h-4 w-4" />
                              Ver
                            </a>
                          </Button>
                        )}
                        {canManage && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              onEdit(p);
                            }}
                          >
                            <Icon name="pencil" className="mr-2 h-4 w-4" />
                            Editar
                          </Button>
                        )}
                        {canManage && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-destructive border-destructive/40 hover:bg-destructive/10"
                            onClick={async () => {
                              if (!accessToken) return;
                              if (!confirm("¿Eliminar esta póliza?")) return;
                              try {
                                await fleetApi.deleteInsurance(vehicleId, p.id, accessToken);
                                await loadPolicies(vehicleId);
                              } catch (e) {
                                console.error(e);
                                alert(`No se pudo eliminar la póliza: ${getErrorMessage(e)}`);
                              }
                            }}
                          >
                            <Icon name="trash-2" className="mr-2 h-4 w-4" />
                            Eliminar
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {policies.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-muted-foreground">
                      No hay pólizas registradas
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
