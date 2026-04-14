"use client";

import { useEffect, useState } from "react";
import { inventoryApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Icon } from "@/components/icons";

interface WarehouseLocation {
  id: string;
  name: string;
  code: string;
  aisles?: WarehouseAisle[];
}

interface WarehouseAisle {
  id: string;
  name: string;
  code: string;
  coordinateX: number;
  location?: WarehouseLocation;
  racks?: WarehouseRack[];
}

interface WarehouseRack {
  id: string;
  name: string;
  code: string;
  coordinateY: number;
  aisle?: WarehouseAisle;
  rows?: WarehouseRow[];
}

interface WarehouseRow {
  id: string;
  name: string;
  code: string;
  coordinateZ: number;
  rack?: WarehouseRack;
  containers?: WarehouseContainer[];
}

interface WarehouseContainer {
  id: string;
  name: string;
  code: string;
  barcode?: string;
  row?: WarehouseRow;
}

interface ItemLocation {
  id: string;
  isPrimary: boolean;
  quantity: number;
  containerId?: string;
  rowId?: string;
  rackId?: string;
  aisleId?: string;
  locationId?: string;
  container?: WarehouseContainer;
  row?: WarehouseRow;
  rack?: WarehouseRack;
  aisle?: WarehouseAisle;
  location?: WarehouseLocation;
}

interface LocationSelectorProps {
  itemId: string;
  token: string;
  onLocationsChange?: (locations: ItemLocation[]) => void;
}

export function LocationSelector({
  itemId,
  token,
  onLocationsChange,
}: LocationSelectorProps) {
  const [locations, setLocations] = useState<WarehouseLocation[]>([]);
  const [itemLocations, setItemLocations] = useState<ItemLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<{
    type: "location" | "aisle" | "rack" | "row" | "container";
    id: string;
    name: string;
  } | null>(null);
  const [setAsPrimary, setSetAsPrimary] = useState(false);

  useEffect(() => {
    loadData();
  }, [itemId]);

  const loadData = async () => {
    try {
      const [allLocations, itemLocs] = await Promise.all([
        inventoryApi.getAllLocations(token) as Promise<{
          success: boolean;
          data: WarehouseLocation[];
        }>,
        inventoryApi.getItemLocations(itemId, token) as Promise<{
          success: boolean;
          data: ItemLocation[];
        }>,
      ]);

      if (allLocations.success) setLocations(allLocations.data);
      if (itemLocs.success) {
        setItemLocations(itemLocs.data);
        onLocationsChange?.(itemLocs.data);
      }
    } catch (err) {
      console.error("Error loading locations:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddLocation = async () => {
    if (!selectedLocation) return;

    try {
      const data: Record<string, unknown> = {
        isPrimary: setAsPrimary,
      };

      if (selectedLocation.type === "container")
        data.containerId = selectedLocation.id;
      else if (selectedLocation.type === "row")
        data.rowId = selectedLocation.id;
      else if (selectedLocation.type === "rack")
        data.rackId = selectedLocation.id;
      else if (selectedLocation.type === "aisle")
        data.aisleId = selectedLocation.id;
      else if (selectedLocation.type === "location")
        data.locationId = selectedLocation.id;

      await inventoryApi.assignItemLocation(itemId, data, token);
      setShowModal(false);
      setSelectedLocation(null);
      setSetAsPrimary(false);
      loadData();
    } catch (err) {
      console.error("Error adding location:", err);
      alert("Error al agregar ubicación");
    }
  };

  const handleRemoveLocation = async (stockId: string) => {
    if (!confirm("¿Eliminar esta ubicación?")) return;

    try {
      await inventoryApi.removeItemLocation(itemId, stockId, token);
      loadData();
    } catch (err) {
      console.error("Error removing location:", err);
    }
  };

  const handleSetPrimary = async (stockId: string) => {
    try {
      await inventoryApi.updateItemLocation(
        itemId,
        stockId,
        { isPrimary: true },
        token,
      );
      loadData();
    } catch (err) {
      console.error("Error setting primary:", err);
    }
  };

  const getLocationPath = (loc: ItemLocation): string => {
    if (loc.container?.row) {
      return `${loc.container.row.rack?.aisle?.location?.name || ""} > ${loc.container.row.rack?.aisle?.name || ""} > ${loc.container.row.rack?.name || ""} > ${loc.container.row.name || ""} > ${loc.container.name}`;
    }
    if (loc.row?.rack) {
      return `${loc.row.rack.aisle?.location?.name || ""} > ${loc.row.rack.aisle?.name || ""} > ${loc.row.rack.name || ""} > ${loc.row.name}`;
    }
    if (loc.rack?.aisle) {
      return `${loc.rack.aisle.location?.name || ""} > ${loc.rack.aisle.name || ""} > ${loc.rack.name}`;
    }
    if (loc.aisle?.location) {
      return `${loc.aisle.location.name || ""} > ${loc.aisle.name}`;
    }
    if (loc.location) {
      return loc.location.name;
    }
    return "Ubicación unknown";
  };

  const renderLocationOptions = () => {
    const options: {
      type: "location" | "aisle" | "rack" | "row" | "container";
      id: string;
      name: string;
      path: string;
    }[] = [];

    locations.forEach((loc) => {
      options.push({
        type: "location",
        id: loc.id,
        name: loc.name,
        path: loc.name,
      });

      loc.aisles?.forEach((aisle) => {
        options.push({
          type: "aisle",
          id: aisle.id,
          name: `${loc.name} > ${aisle.name}`,
          path: `${loc.name} > ${aisle.name}`,
        });

        aisle.racks?.forEach((rack) => {
          options.push({
            type: "rack",
            id: rack.id,
            name: `${loc.name} > ${aisle.name} > ${rack.name}`,
            path: `${loc.name} > ${aisle.name} > ${rack.name}`,
          });

          rack.rows?.forEach((row) => {
            options.push({
              type: "row",
              id: row.id,
              name: `${loc.name} > ${aisle.name} > ${rack.name} > ${row.name}`,
              path: `${loc.name} > ${aisle.name} > ${rack.name} > ${row.name}`,
            });

            row.containers?.forEach((container) => {
              options.push({
                type: "container",
                id: container.id,
                name: `${loc.name} > ${aisle.name} > ${rack.name} > ${row.name} > ${container.name}`,
                path: `${loc.name} > ${aisle.name} > ${rack.name} > ${row.name} > ${container.name}`,
              });
            });
          });
        });
      });
    });

    return options;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-4">
        <Icon name="loader" className="animate-spin h-5 w-5" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-medium">Ubicaciones del Item</h3>
        <Button variant="outline" size="sm" onClick={() => setShowModal(true)}>
          <Icon name="plus" className="mr-1 h-4 w-4" />
          Agregar Ubicación
        </Button>
      </div>

      {itemLocations.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4 text-center">
          No hay ubicaciones asignadas
        </p>
      ) : (
        <div className="space-y-2">
          {itemLocations.map((loc) => (
            <div
              key={loc.id}
              className={`flex items-center justify-between p-3 border rounded-md ${loc.isPrimary ? "bg-primary/5 border-primary" : "bg-muted/30"}`}
            >
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{getLocationPath(loc)}</span>
                  {loc.isPrimary && (
                    <span className="text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded">
                      Principal
                    </span>
                  )}
                </div>
              </div>
              <div className="flex gap-1">
                {!loc.isPrimary && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSetPrimary(loc.id)}
                    title="Marcar como principal"
                  >
                    <Icon name="star" className="h-4 w-4" />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRemoveLocation(loc.id)}
                  title="Eliminar"
                >
                  <Icon name="trash-2" className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-background p-6 rounded-lg w-full max-w-lg max-h-[80vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4">Agregar Ubicación</h2>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Seleccionar Ubicación</Label>
                <div className="space-y-1 max-h-64 overflow-y-auto border rounded-md p-2">
                  {renderLocationOptions().map((opt) => (
                    <div
                      key={`${opt.type}-${opt.id}`}
                      className={`p-2 cursor-pointer rounded hover:bg-muted ${selectedLocation?.id === opt.id && selectedLocation?.type === opt.type ? "bg-primary/10" : ""}`}
                      onClick={() =>
                        setSelectedLocation({
                          type: opt.type,
                          id: opt.id,
                          name: opt.name,
                        })
                      }
                    >
                      <div className="text-sm">{opt.name}</div>
                      <div className="text-xs text-muted-foreground capitalize">
                        {opt.type}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="setPrimary"
                  checked={setAsPrimary}
                  onChange={(e) => setSetAsPrimary(e.target.checked)}
                  className="rounded"
                />
                <Label htmlFor="setPrimary" className="font-normal">
                  Establecer como ubicación principal
                </Label>
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <Button
                variant="outline"
                onClick={() => {
                  setShowModal(false);
                  setSelectedLocation(null);
                  setSetAsPrimary(false);
                }}
              >
                Cancelar
              </Button>
              <Button onClick={handleAddLocation} disabled={!selectedLocation}>
                <Icon name="plus" className="mr-1 h-4 w-4" />
                Agregar
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
