export interface MenuItem {
  id: string;
  label: string;
  icon: string;
  route: string | null;
  requiredPermissions: string[];
  requiredLevel?: number;
  children?: MenuItem[];
}

export const menuConfig: MenuItem[] = [
  {
    id: "dashboard",
    label: "Inicio",
    icon: "home",
    route: "/dashboard",
    requiredPermissions: [],
  },
  {
    id: "inventory",
    label: "Inventario",
    icon: "package",
    route: "/inventory",
    requiredPermissions: ["inventory:read"],
    children: [
      {
        id: "inventory-products",
        label: "Productos",
        icon: "box",
        route: "/inventory/products",
        requiredPermissions: ["inventory:read"],
      },
      {
        id: "inventory-categories",
        label: "Categorías",
        icon: "folder",
        route: "/inventory/categories",
        requiredPermissions: ["inventory:read"],
      },
      {
        id: "inventory-movements",
        label: "Movimientos",
        icon: "arrows-left-right",
        route: "/inventory/movements",
        requiredPermissions: ["inventory:read", "inventory:create"],
      },
    ],
  },
  {
    id: "warehouse",
    label: "Almacén",
    icon: "warehouse",
    route: "/warehouse",
    requiredPermissions: ["warehouse:read"],
    children: [
      {
        id: "warehouse-locations",
        label: "Ubicaciones",
        icon: "map-pin",
        route: "/warehouse/locations",
        requiredPermissions: ["warehouse:read"],
      },
      {
        id: "warehouse-transfers",
        label: "Transferencias",
        icon: "truck",
        route: "/warehouse/transfers",
        requiredPermissions: ["warehouse:read", "warehouse:create"],
      },
    ],
  },
  {
    id: "assets",
    label: "Activos",
    icon: "cpu",
    route: "/assets",
    requiredPermissions: ["assets:read"],
    children: [
      {
        id: "assets-list",
        label: "Listado",
        icon: "list",
        route: "/assets/list",
        requiredPermissions: ["assets:read"],
      },
      {
        id: "assets-maintenance",
        label: "Mantenimiento",
        icon: "wrench",
        route: "/assets/maintenance",
        requiredPermissions: ["assets:read", "assets:update"],
      },
    ],
  },
  {
    id: "vehicles",
    label: "Flota Vehicular",
    icon: "car",
    route: "/vehicles",
    requiredPermissions: ["vehicles:read"],
    children: [
      {
        id: "vehicles-list",
        label: "Vehículos",
        icon: "truck",
        route: "/vehicles/list",
        requiredPermissions: ["vehicles:read"],
      },
      {
        id: "vehicles-assignments",
        label: "Asignaciones",
        icon: "users",
        route: "/vehicles/assignments",
        requiredPermissions: ["vehicles:read", "vehicles:create"],
      },
      {
        id: "vehicles-maintenance",
        label: "Mantenimiento",
        icon: "wrench",
        route: "/vehicles/maintenance",
        requiredPermissions: ["vehicles:read", "vehicles:update"],
      },
    ],
  },
  {
    id: "epp",
    label: "EPP",
    icon: "hard-hat",
    route: "/epp",
    requiredPermissions: ["epp:read"],
    children: [
      {
        id: "epp-inventory",
        label: "Inventario EPP",
        icon: "package",
        route: "/epp/inventory",
        requiredPermissions: ["epp:read"],
      },
      {
        id: "epp-requests",
        label: "Solicitudes",
        icon: "clipboard-list",
        route: "/epp/requests",
        requiredPermissions: ["epp:read", "epp:create"],
      },
      {
        id: "epp-distribution",
        label: "Distribución",
        icon: "distribution",
        route: "/epp/distribution",
        requiredPermissions: ["epp:read", "epp:create"],
      },
    ],
  },
  {
    id: "requests",
    label: "Solicitudes",
    icon: "file-text",
    route: "/requests",
    requiredPermissions: ["requests:read"],
    children: [
      {
        id: "requests-list",
        label: "Mis Solicitudes",
        icon: "list",
        route: "/requests/list",
        requiredPermissions: ["requests:read"],
      },
      {
        id: "requests-new",
        label: "Nueva Solicitud",
        icon: "plus-circle",
        route: "/requests/new",
        requiredPermissions: ["requests:read", "requests:create"],
      },
    ],
  },
  {
    id: "reports",
    label: "Reportes",
    icon: "bar-chart",
    route: "/reports",
    requiredPermissions: ["reports:read"],
  },
  {
    id: "catalog",
    label: "Catálogo",
    icon: "book-open",
    route: "/catalog",
    requiredPermissions: [],
  },
  {
    id: "users",
    label: "Usuarios",
    icon: "users",
    route: "/users",
    requiredPermissions: ["users:read"],
    requiredLevel: 2,
    children: [
      {
        id: "users-list",
        label: "Listado",
        icon: "list",
        route: "/users",
        requiredPermissions: ["users:read"],
      },
      {
        id: "users-roles",
        label: "Roles",
        icon: "shield",
        route: "/users/roles",
        requiredPermissions: ["users:read", "users:create"],
        requiredLevel: 1,
      },
    ],
  },
  {
    id: "settings",
    label: "Configuración",
    icon: "settings",
    route: "/settings",
    requiredPermissions: ["settings:read"],
    children: [
      {
        id: "settings-general",
        label: "General",
        icon: "sliders",
        route: "/settings/general",
        requiredPermissions: ["settings:read"],
      },
      {
        id: "settings-notifications",
        label: "Notificaciones",
        icon: "bell",
        route: "/settings/notifications",
        requiredPermissions: ["settings:read"],
      },
      {
        id: "settings-security",
        label: "Seguridad",
        icon: "lock",
        route: "/settings/security",
        requiredPermissions: ["settings:read"],
      },
    ],
  },
  {
    id: "audit",
    label: "Auditoría",
    icon: "activity",
    route: "/audit",
    requiredPermissions: ["audit:read"],
  },
];

export function filterMenuByPermissions(
  menu: MenuItem[],
  userPermissions: string[],
  userRoleLevel?: number,
): MenuItem[] {
  const userPermissionSet = new Set(userPermissions);

  function hasPermission(item: MenuItem): boolean {
    if (item.requiredPermissions.length === 0) return true;
    if (
      !userPermissionSet.has("users:read") &&
      item.requiredPermissions.includes("users:read")
    ) {
      return false;
    }
    return item.requiredPermissions.some((perm) => userPermissionSet.has(perm));
  }

  function hasLevelAccess(item: MenuItem): boolean {
    if (!item.requiredLevel) return true;
    if (!userRoleLevel) return false;
    return userRoleLevel <= item.requiredLevel;
  }

  function filterItems(items: MenuItem[]): MenuItem[] {
    return items
      .filter((item) => hasPermission(item) && hasLevelAccess(item))
      .map((item) => ({
        ...item,
        children: item.children ? filterItems(item.children) : undefined,
      }))
      .filter((item) => {
        if (item.route && item.children && item.children.length > 0) {
          return true;
        }
        if (item.children && item.children.length === 0) {
          return false;
        }
        return true;
      });
  }

  return filterItems(menu);
}
