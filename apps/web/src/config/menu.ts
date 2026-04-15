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
    route: "/inventory/materials",
    requiredPermissions: ["inventory:read"],
    children: [
      {
        id: "inventory-materials",
        label: "Materiales",
        icon: "box",
        route: "/inventory/materials",
        requiredPermissions: ["inventory:read"],
      },
      {
        id: "inventory-config",
        label: "Configuración",
        icon: "settings",
        route: "/inventory/materiales/configuracion",
        requiredPermissions: ["inventory:create"],
        requiredLevel: 2,
      },
      {
        id: "inventory-movements",
        label: "Movimientos",
        icon: "arrows-left-right",
        route: "/inventory/movements",
        requiredPermissions: [
          "inventory:movement",
          "inventory:adjust",
          "inventory:read",
        ],
      },
      {
        id: "inventory-tools",
        label: "Herramientas",
        icon: "wrench",
        route: "/inventory/tools",
        requiredPermissions: ["inventory:read"],
      },
      {
        id: "inventory-measurement",
        label: "Equipo de Medición",
        icon: "activity",
        route: "/inventory/measurement",
        requiredPermissions: ["inventory:read"],
      },
      {
        id: "inventory-epp",
        label: "EPP",
        icon: "hard-hat",
        route: "/inventory/epp",
        requiredPermissions: ["inventory:read"],
      },
      {
        id: "inventory-it",
        label: "Activos IT",
        icon: "cpu",
        route: "/inventory/it",
        requiredPermissions: ["inventory:read"],
      },
      {
        id: "inventory-movements",
        label: "Movimientos",
        icon: "arrows-left-right",
        route: "/inventory/movements",
        requiredPermissions: [
          "inventory:movement",
          "inventory:adjust",
          "inventory:read",
        ],
      },
      {
        id: "inventory-deleted",
        label: "Eliminados",
        icon: "trash-2",
        route: "/inventory/deleted",
        requiredPermissions: ["inventory:read"],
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
        id: "warehouse-assign",
        label: "Asignar Ubicaciones",
        icon: "package",
        route: "/warehouse/assign",
        requiredPermissions: ["warehouse:assign"],
      },
      {
        id: "warehouse-transfers",
        label: "Transferencias",
        icon: "truck",
        route: "/warehouse/transfers",
        requiredPermissions: ["warehouse:read", "warehouse:create"],
      },
      {
        id: "warehouse-reports",
        label: "Reportes",
        icon: "bar-chart",
        route: "/warehouse/reports",
        requiredPermissions: ["warehouse:read"],
      },
      {
        id: "warehouse-labels",
        label: "Etiquetas",
        icon: "printer",
        route: "/warehouse/labels",
        requiredPermissions: ["warehouse:read"],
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
    requiredPermissions: ["fleet:read"],
    children: [
      {
        id: "vehicles-list",
        label: "Vehículos",
        icon: "truck",
        route: "/vehicles/list",
        requiredPermissions: ["fleet:read"],
      },
      {
        id: "vehicles-assignments",
        label: "Asignaciones",
        icon: "users",
        route: "/vehicles/assignments",
        requiredPermissions: ["fleet:read", "fleet:create"],
      },
      {
        id: "vehicles-maintenance",
        label: "Mantenimiento",
        icon: "wrench",
        route: "/vehicles/maintenance",
        requiredPermissions: ["fleet:read", "fleet:update"],
      },
    ],
  },
  // EPP - temporalmente deshabilitado (módulo no existe en seed)
  // {
  //   id: "epp",
  //   label: "EPP",
  //   icon: "hard-hat",
  //   route: "/epp",
  //   requiredPermissions: ["epp:read"],
  //   children: [
  //     {
  //       id: "epp-inventory",
  //       label: "Inventario EPP",
  //       icon: "package",
  //       route: "/epp/inventory",
  //       requiredPermissions: ["epp:read"],
  //     },
  //     {
  //       id: "epp-requests",
  //       label: "Solicitudes",
  //       icon: "clipboard-list",
  //       route: "/epp/requests",
  //       requiredPermissions: ["epp:read", "epp:create"],
  //     },
  //     {
  //       id: "epp-distribution",
  //       label: "Distribución",
  //       icon: "distribution",
  //       route: "/epp/distribution",
  //       requiredPermissions: ["epp:read", "epp:create"],
  //     },
  //   ],
  // },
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
    children: [
      {
        id: "catalog-internal",
        label: "Catálogo Interno",
        icon: "package",
        route: "/catalog",
        requiredPermissions: ["inventory:read"],
      },
      {
        id: "catalog-operational",
        label: "Catálogo Operativo",
        icon: "users",
        route: "/catalog/operational",
        requiredPermissions: ["inventory:public"],
      },
      {
        id: "catalog-public",
        label: "Catálogo Público",
        icon: "globe",
        route: "/public-catalog",
        requiredPermissions: [],
      },
    ],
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
  const permittedSet = new Set(userPermissions);
  const effectiveRoleLevel = userRoleLevel ?? 999;

  function canAccess(item: MenuItem): boolean {
    // Sin permisos requeridos y sin nivel = accesible para todos
    if (item.requiredPermissions.length === 0 && !item.requiredLevel) {
      return true;
    }

    // Verificar nivel de rol (nivel menor = más privilegio)
    if (item.requiredLevel && effectiveRoleLevel) {
      if (effectiveRoleLevel > item.requiredLevel) {
        return false;
      }
    }

    // Verificar permisos - debe tener AL MENOS uno de los requeridos
    if (item.requiredPermissions.length > 0) {
      const hasAccess = item.requiredPermissions.some((p) =>
        permittedSet.has(p),
      );
      if (!hasAccess) {
        return false;
      }
    }

    return true;
  }

  function filterRecursive(items: MenuItem[]): MenuItem[] {
    return items
      .filter(canAccess)
      .map((item) => ({
        ...item,
        children: item.children ? filterRecursive(item.children) : undefined,
      }))
      .filter((item) => {
        // Mostrar si tiene route pero sin children
        if (item.route && (!item.children || item.children.length === 0))
          return true;
        // Mostrar si tiene children visibles
        if (item.children && item.children.length > 0) return true;
        // Ocultar items sin contenido
        return false;
      });
  }

  return filterRecursive(menu);
}
