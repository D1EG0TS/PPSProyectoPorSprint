"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { fleetApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Icon } from "@/components/icons";

export default function NewVehiclePage() {
  const router = useRouter();
  const { user, accessToken, isAuthenticated } = useAuthStore();

  const canCreate = (user?.permissions || []).includes("fleet:create");

  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    plateNumber: "",
    vin: "",
    brand: "",
    model: "",
    year: "",
    type: "vehicle",
    currentMileage: "",
    notes: "",
  });

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    if (!canCreate) {
      router.push("/vehicles/list");
      return;
    }
  }, [isAuthenticated, canCreate]);

  const onSubmit = async () => {
    if (!accessToken) return;
    setSaving(true);
    try {
      const payload = {
        plateNumber: form.plateNumber,
        vin: form.vin || undefined,
        brand: form.brand,
        model: form.model,
        year: form.year ? Number(form.year) : undefined,
        type: form.type,
        currentMileage: form.currentMileage ? Number(form.currentMileage) : undefined,
        notes: form.notes || undefined,
      };

      await fleetApi.createVehicle(payload, accessToken);
      router.push("/vehicles/list");
    } catch (e) {
      console.error(e);
      alert("No se pudo crear el vehículo");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Nuevo Vehículo</h1>
          <p className="text-muted-foreground">Registrar un vehículo en la flota</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => router.push("/vehicles/list")}>
            <Icon name="arrow-left" className="mr-2 h-4 w-4" />
            Volver
          </Button>
          <Button onClick={onSubmit} disabled={saving}>
            {saving ? (
              <Icon name="loader" className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Icon name="save" className="mr-2 h-4 w-4" />
            )}
            Guardar
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Datos del vehículo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Placas</Label>
              <Input
                value={form.plateNumber}
                onChange={(e) => setForm((s) => ({ ...s, plateNumber: e.target.value }))}
                placeholder="EXP-1234"
              />
            </div>
            <div className="space-y-2">
              <Label>VIN (opcional)</Label>
              <Input
                value={form.vin}
                onChange={(e) => setForm((s) => ({ ...s, vin: e.target.value }))}
                placeholder="Número de serie / VIN"
              />
            </div>
            <div className="space-y-2">
              <Label>Marca</Label>
              <Input
                value={form.brand}
                onChange={(e) => setForm((s) => ({ ...s, brand: e.target.value }))}
                placeholder="Toyota"
              />
            </div>
            <div className="space-y-2">
              <Label>Modelo</Label>
              <Input
                value={form.model}
                onChange={(e) => setForm((s) => ({ ...s, model: e.target.value }))}
                placeholder="Hilux"
              />
            </div>
            <div className="space-y-2">
              <Label>Año</Label>
              <Input
                value={form.year}
                onChange={(e) => setForm((s) => ({ ...s, year: e.target.value }))}
                placeholder="2023"
              />
            </div>
            <div className="space-y-2">
              <Label>Tipo</Label>
              <select
                value={form.type}
                onChange={(e) => setForm((s) => ({ ...s, type: e.target.value }))}
                className="h-11 w-full rounded-lg border border-border/70 bg-background/60 px-3 text-sm shadow-mac-inset backdrop-blur"
              >
                <option value="vehicle">Auto</option>
                <option value="pickup">Pickup</option>
                <option value="truck">Camión</option>
                <option value="van">Van</option>
                <option value="motorcycle">Moto</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label>Kilometraje actual</Label>
              <Input
                value={form.currentMileage}
                onChange={(e) => setForm((s) => ({ ...s, currentMileage: e.target.value }))}
                placeholder="0"
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>Notas (opcional)</Label>
              <Input
                value={form.notes}
                onChange={(e) => setForm((s) => ({ ...s, notes: e.target.value }))}
                placeholder="Observaciones"
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

