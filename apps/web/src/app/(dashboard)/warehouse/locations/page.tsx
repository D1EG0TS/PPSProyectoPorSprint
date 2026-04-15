"use client";

import { ReactNode, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { inventoryApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Icon } from "@/components/icons";
import { useToast } from "@/components/ui/toast";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";

interface Base {
  id: string;
  name: string;
  code: string;
  isActive: boolean;
}
interface WHLocation extends Base {
  description?: string;
  aisles?: WHAisle[];
}
interface WHAisle extends Base {
  racks?: WHRack[];
}
interface WHRack extends Base {
  rows?: WHRow[];
}
interface WHRow extends Base {
  containers?: WHContainer[];
}
interface WHContainer extends Base {
  barcode?: string;
  description?: string;
}
type TreeItem = WHLocation | WHAisle | WHRack | WHRow | WHContainer;
type ItemType = "location" | "aisle" | "rack" | "row" | "container";

export default function WarehouseLocationsPage() {
  const router = useRouter();
  const { user, accessToken, isAuthenticated } = useAuthStore();
  const [locations, setLocations] = useState<WHLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [selType, setSelType] = useState<ItemType>("location");
  const [selParent, setSelParent] = useState<{
    type: ItemType;
    id: string;
  } | null>(null);
  const [editItem, setEditItem] = useState<TreeItem | null>(null);
  const [form, setForm] = useState({
    name: "",
    code: "",
    description: "",
    barcode: "",
  });
  const { toast, showToast, hideToast, Toast: ToastCmp } = useToast();
  const [delDlg, setDelDlg] = useState({
    open: false,
    item: null as TreeItem | null,
    msg: "",
    kids: [] as { id: string; name: string; code: string }[],
  });
  const [confirmDlg, setConfirmDlg] = useState<{
    open: boolean;
    item: TreeItem | null;
    typeName: string;
  }>({ open: false, item: null, typeName: "" });

  const userLevel = user?.role?.level ?? 999;
  const canViewWarehouse = user?.permissions?.some((p) =>
    p.startsWith("warehouse:"),
  );
  const canCreateWarehouse = user?.permissions?.includes("warehouse:create");

  useEffect(() => {
    if (!isAuthenticated) router.push("/login");
    else if (!canViewWarehouse && userLevel > 2) router.push("/dashboard");
    else loadData();
  }, [isAuthenticated, canViewWarehouse, userLevel]);

  const loadData = async () => {
    if (!accessToken) return;
    try {
      const res = (await inventoryApi.getLocations(accessToken)) as {
        success: boolean;
        data: WHLocation[];
      };
      if (res.success) setLocations(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const getType = (i: TreeItem): ItemType => {
    if ("aisles" in i) return "location";
    if ("racks" in i) return "aisle";
    if ("rows" in i) return "rack";
    if ("containers" in i) return "row";
    return "container";
  };

  const getLabel = (t: ItemType): string =>
    ({
      location: "Almacén",
      aisle: "Pasillo",
      rack: "Rack",
      row: "Fila",
      container: "Contenedor",
    })[t];

  const openModal = (t: ItemType, parent?: { type: ItemType; id: string }) => {
    setSelType(t);
    setModalMode("edit");
    setEditItem(null);
    setForm({ name: "", code: "", description: "", barcode: "" });
    if (parent) setSelParent(parent);
    setShowModal(true);
  };

  const openEdit = (i: TreeItem) => {
    setSelType(getType(i));
    setModalMode("edit");
    setEditItem(i);
    setForm({
      name: i.name,
      code: i.code,
      description: (i as WHLocation | WHContainer).description || "",
      barcode: "barcode" in i ? (i as WHContainer).barcode || "" : "",
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!accessToken || !form.name || !form.code) {
      showToast("error", "El nombre y código son requeridos");
      return;
    }

    const data = {
      name: form.name,
      code: form.code,
      description: form.description,
    };

    try {
      if (modalMode === "create") {
        if (selType === "location")
          await inventoryApi.createLocation(data, accessToken);
        else if (selType === "aisle" && selParent)
          await inventoryApi.createAisle(
            { ...data, locationId: selParent.id },
            accessToken,
          );
        else if (selType === "rack" && selParent)
          await inventoryApi.createRack(
            { ...data, aisleId: selParent.id },
            accessToken,
          );
        else if (selType === "row" && selParent)
          await inventoryApi.createRow(
            { ...data, rackId: selParent.id },
            accessToken,
          );
        else if (selType === "container" && selParent)
          await inventoryApi.createContainer(
            { ...data, rowId: selParent.id },
            accessToken,
          );
      } else if (editItem) {
        if (selType === "location")
          await inventoryApi.updateLocation(editItem.id, data, accessToken);
        else if (selType === "aisle")
          await inventoryApi.updateAisle(editItem.id, data, accessToken);
        else if (selType === "rack")
          await inventoryApi.updateRack(editItem.id, data, accessToken);
        else if (selType === "row")
          await inventoryApi.updateRow(editItem.id, data, accessToken);
        else if (selType === "container")
          await inventoryApi.updateContainer(
            editItem.id,
            { ...data, barcode: form.barcode },
            accessToken,
          );
      }
      setShowModal(false);
      showToast(
        "success",
        modalMode === "create"
          ? "Creado correctamente"
          : "Actualizado correctamente",
      );
      loadData();
    } catch (e: any) {
      const err = e?.response?.data?.error;
      const status = e?.response?.status;

      if (err?.code === "DUPLICATE" || status === 409) {
        showToast(
          "error",
          `Ya existe un registro con el código "${form.code}"`,
        );
      } else if (err?.code === "DUPLICATE_NAME") {
        showToast(
          "error",
          `Ya existe un registro con el nombre "${form.name}"`,
        );
      } else if (status === 401) {
        showToast("error", "Su sesión expiró");
      } else if (status === 403) {
        showToast("error", "No tiene permiso para realizar esta acción");
      } else if (err?.message) {
        showToast("error", err.message);
      } else {
        showToast("error", "Error al guardar");
      }
    }
  };

  const handleDelete = async (item: TreeItem) => {
    if (!accessToken) return;
    const t = getType(item);

    const typeName =
      t === "location"
        ? "almacén"
        : t === "aisle"
          ? "pasillo"
          : t === "rack"
            ? "rack"
            : t === "row"
              ? "fila"
              : "contenedor";

    setConfirmDlg({ open: true, item, typeName });
  };

  const handleConfirmDelete = async () => {
    if (!confirmDlg.item || !accessToken) return;
    const item = confirmDlg.item;
    const t = getType(item);
    setConfirmDlg({ open: false, item: null, typeName: "" });

    try {
      if (t === "location")
        await inventoryApi.deleteLocation(item.id, accessToken);
      else if (t === "aisle")
        await inventoryApi.deleteAisle(item.id, accessToken);
      else if (t === "rack")
        await inventoryApi.deleteRack(item.id, accessToken);
      else if (t === "row") await inventoryApi.deleteRow(item.id, accessToken);
      else if (t === "container")
        await inventoryApi.deleteContainer(item.id, accessToken);
      showToast("success", "Eliminado correctamente");
      loadData();
    } catch (e: any) {
      const err = e?.response?.data?.error;
      if (err?.code === "HAS_CHILDREN") {
        setDelDlg({
          open: true,
          item,
          msg: "No se puede eliminar: contiene sub ubicaciones",
          kids: err.details as any,
        });
      } else if (err?.code === "HAS_STOCK") {
        showToast("error", "No se puede eliminar: tiene stock asociado");
      } else if (err?.code === "NOT_FOUND") {
        showToast("error", "La ubicación no existe o ya fue eliminada");
        loadData();
      } else {
        showToast("error", err?.message || "Error al eliminar");
      }
    }
  };

  const confirmDel = async () => {
    if (!accessToken || !delDlg.item) return;
    const t = getType(delDlg.item);
    setDelDlg({ open: false, item: null, msg: "", kids: [] });
    try {
      if (t === "location")
        await inventoryApi.deleteLocation(delDlg.item.id, accessToken, {
          cascade: true,
          confirm: true,
        });
      else if (t === "aisle")
        await inventoryApi.deleteAisle(delDlg.item.id, accessToken, {
          cascade: true,
          confirm: true,
        });
      else if (t === "rack")
        await inventoryApi.deleteRack(delDlg.item.id, accessToken, {
          cascade: true,
          confirm: true,
        });
      else if (t === "row")
        await inventoryApi.deleteRow(delDlg.item.id, accessToken, {
          cascade: true,
          confirm: true,
        });
      showToast("success", "Eliminado en cascada");
      loadData();
    } catch {
      showToast("error", "Error");
    }
  };

  const toggle = (id: string) => {
    const n = new Set(expanded);
    n.has(id) ? n.delete(id) : n.add(id);
    setExpanded(n);
  };

  const render = (i: TreeItem, lvl: number = 0): React.ReactElement => {
    const t = getType(i);
    const has =
      ("aisles" in i && (i as WHLocation).aisles?.length) ||
      ("racks" in i && (i as WHAisle).racks?.length) ||
      ("rows" in i && (i as WHRack).rows?.length) ||
      ("containers" in i && (i as WHRow).containers?.length);
    const isExp = expanded.has(i.id);
    const icon = {
      location: "warehouse",
      aisle: "folder",
      rack: "package",
      row: "box",
      container: "box",
    }[t];
    return (
      <div key={i.id}>
        <div
          className="flex items-center gap-2 p-2 hover:bg-muted/50 rounded"
          style={{ paddingLeft: `${lvl * 20 + 8}px` }}
          onClick={() => toggle(i.id)}
        >
          {has && (
            <Icon
              name={isExp ? "chevron-down" : "chevron-right"}
              className="h-4 w-4"
            />
          )}
          {!has && <span className="w-4" />}
          <Icon name={icon as any} className="h-4 w-4 text-muted-foreground" />
          <span className="flex-1 font-medium">{i.name}</span>
          <span className="text-xs text-muted-foreground font-mono">
            {i.code}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              openEdit(i);
            }}
          >
            <Icon name="pencil" className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-red-500"
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(i);
            }}
          >
            <Icon name="trash-2" className="h-4 w-4" />
          </Button>
        </div>
        {isExp && has && (
          <div>
            {"aisles" in i &&
              (i as WHLocation).aisles?.map((a: WHAisle) => render(a, lvl + 1))}
            {"racks" in i &&
              (i as WHAisle).racks?.map((r: WHRack) => render(r, lvl + 1))}
            {"rows" in i &&
              (i as WHRack).rows?.map((r: WHRow) => render(r, lvl + 1))}
            {"containers" in i &&
              (i as WHRow).containers?.map((c: WHContainer) =>
                render(c, lvl + 1),
              )}
          </div>
        )}
      </div>
    );
  };

  if (loading)
    return (
      <div className="flex h-64 items-center justify-center">
        <Icon name="loader" className="h-8 w-8 animate-spin" />
      </div>
    );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Ubicaciones</h1>
          <p className="text-muted-foreground">
            Almacén → Pasillo → Rack → Fila → Contenedor
          </p>
        </div>
        {canCreateWarehouse && (
          <Button onClick={() => openModal("location")}>
            <Icon name="plus" className="mr-2 h-4 w-4" />
            Nuevo
          </Button>
        )}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Estructura</CardTitle>
        </CardHeader>
        <CardContent>
          {locations.length === 0 ? (
            <div className="text-center py-8 text-muted">
              <Icon
                name="warehouse"
                className="h-12 w-12 mx-auto mb-4 opacity-50"
              />
              <p>Sin ubicaciones</p>
            </div>
          ) : (
            <div className="border rounded">
              {locations.map((l) => render(l))}
            </div>
          )}
        </CardContent>
      </Card>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-background p-6 rounded-lg w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">
              {modalMode === "create"
                ? `Nuevo ${getLabel(selType)}`
                : `Editar ${getLabel(selType)}`}
            </h2>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Nombre</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder={getLabel(selType)}
                />
              </div>
              <div className="space-y-2">
                <Label>Código</Label>
                <Input
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  placeholder="Código"
                />
              </div>
              <div className="space-y-2">
                <Label>Descripción</Label>
                <Input
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Opcional"
                />
              </div>
              {selType === "container" && (
                <div className="space-y-2">
                  <Label>Barras</Label>
                  <Input
                    value={form.barcode}
                    onChange={(e) =>
                      setForm({ ...form, barcode: e.target.value })
                    }
                    placeholder="Código barras"
                  />
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <Button variant="outline" onClick={() => setShowModal(false)}>
                Cancelar
              </Button>
              <Button onClick={handleSave} disabled={!form.name || !form.code}>
                <Icon name="save" className="mr-2 h-4 w-4" />
                Guardar
              </Button>
            </div>
          </div>
        </div>
      )}

      <ToastCmp />

      {delDlg.open && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-amber-50 border border-amber-200 p-6 rounded-lg w-full max-w-md">
            <div className="flex items-center gap-2 mb-2">
              <Icon name="alert-triangle" className="h-5 w-5 text-amber-600" />
              <h2 className="text-lg font-bold text-amber-800">
                No se puede eliminar
              </h2>
            </div>
            <p className="text-amber-700 mb-4">{delDlg.msg}</p>
            {delDlg.kids.length > 0 && (
              <div className="mb-4 max-h-40 overflow-y-auto border border-amber-200 rounded bg-white">
                <ul className="py-2 px-3">
                  {delDlg.kids.map((c) => (
                    <li key={c.id} className="text-sm py-1">
                      {c.name} ({c.code})
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="text-amber-700 mb-4">¿Eliminar en cascada?</p>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() =>
                  setDelDlg({ open: false, item: null, msg: "", kids: [] })
                }
              >
                Cancelar
              </Button>
              <Button className="bg-amber-600 text-white" onClick={confirmDel}>
                Eliminar todo
              </Button>
            </div>
          </div>
        </div>
      )}

      {confirmDlg.open && (
        <ConfirmationDialog
          open={confirmDlg.open}
          title="Confirmar eliminación"
          message={`Estás seguro que deseas eliminar "${confirmDlg.item?.name}"?`}
          variant="danger"
          confirmText="Eliminar"
          cancelText="Cancelar"
          onConfirm={handleConfirmDelete}
          onCancel={() =>
            setConfirmDlg({ open: false, item: null, typeName: "" })
          }
        />
      )}
    </div>
  );
}
