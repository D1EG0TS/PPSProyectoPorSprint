import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const hashPassword = async (password: string) => bcrypt.hash(password, 12);

const prisma = new PrismaClient();

const permissions = [
  // Auth
  { module: "auth", action: "login", description: "Iniciar sesión" },
  { module: "auth", action: "logout", description: "Cerrar sesión" },
  { module: "auth", action: "refresh", description: "Refrescar token" },

  // Users
  { module: "users", action: "read", description: "Ver usuarios" },
  { module: "users", action: "create", description: "Crear usuarios" },
  { module: "users", action: "update", description: "Modificar usuarios" },
  { module: "users", action: "delete", description: "Eliminar usuarios" },

  // Employees
  { module: "employees", action: "read", description: "Ver empleados" },
  { module: "employees", action: "create", description: "Crear empleados" },
  { module: "employees", action: "update", description: "Modificar empleados" },
  { module: "employees", action: "delete", description: "Eliminar empleados" },
  { module: "employees", action: "export", description: "Exportar empleados" },

  // Inventory
  { module: "inventory", action: "read", description: "Ver inventario" },
  { module: "inventory", action: "create", description: "Crear productos" },
  { module: "inventory", action: "update", description: "Modificar productos" },
  { module: "inventory", action: "delete", description: "Eliminar productos" },
  { module: "inventory", action: "adjust", description: "Ajustar stock" },
  {
    module: "inventory",
    action: "movement",
    description: "Crear movimientos de inventario",
  },
  {
    module: "inventory",
    action: "report",
    description: "Ver reportes de inventario",
  },
  {
    module: "inventory",
    action: "public",
    description: "Ver catálogo público",
  },

  // Warehouse
  { module: "warehouse", action: "read", description: "Ver almacenes" },
  { module: "warehouse", action: "create", description: "Crear almacenes" },
  { module: "warehouse", action: "update", description: "Modificar almacenes" },
  { module: "warehouse", action: "delete", description: "Eliminar almacenes" },
  { module: "warehouse", action: "transfer", description: "Transferencias" },

  // Assets
  { module: "assets", action: "read", description: "Ver activos" },
  { module: "assets", action: "create", description: "Registrar activos" },
  { module: "assets", action: "update", description: "Modificar activos" },
  { module: "assets", action: "delete", description: "Eliminar activos" },
  {
    module: "assets",
    action: "maintenance",
    description: "Gestionar mantenimientos",
  },
  { module: "assets", action: "assign", description: "Asignar activos" },

  // Fleet
  { module: "fleet", action: "read", description: "Ver flota vehicular" },
  { module: "fleet", action: "create", description: "Registrar vehículos" },
  { module: "fleet", action: "update", description: "Modificar vehículos" },
  { module: "fleet", action: "delete", description: "Eliminar vehículos" },
  {
    module: "fleet",
    action: "maintenance",
    description: "Mantenimiento vehicular",
  },
  {
    module: "fleet",
    action: "insurance",
    description: "Gestionar seguros vehiculares",
  },

  // Requests
  { module: "requests", action: "create", description: "Crear solicitudes" },
  { module: "requests", action: "read", description: "Ver solicitudes" },
  { module: "requests", action: "approve", description: "Aprobar solicitudes" },
  { module: "requests", action: "reject", description: "Rechazar solicitudes" },

  // Reports
  { module: "reports", action: "view", description: "Ver reportes" },
  { module: "reports", action: "export", description: "Exportar reportes" },
  { module: "reports", action: "create", description: "Crear reportes" },

  // Settings
  { module: "settings", action: "read", description: "Ver configuración" },
  {
    module: "settings",
    action: "update",
    description: "Modificar configuración",
  },
  {
    module: "settings",
    action: "system",
    description: "Configuración del sistema",
  },

  // Audit
  { module: "audit", action: "read", description: "Ver logs de auditoría" },
];

// ============================================================================
// INVENTORY - Categories & Warehouses
// ============================================================================

const inventoryCategories = [
  // Materiales Eléctricos
  {
    name: "Materiales Eléctricos",
    slug: "materiales-electricos",
    type: "material",
    description: "Cables, conductores y materiales eléctricos",
  },
  {
    name: "Cables y Conductores",
    slug: "cables-conductores",
    type: "material",
    parentSlug: "materiales-electricos",
  },
  {
    name: "Protecciones Eléctricas",
    slug: "protecciones-electricas",
    type: "material",
    parentSlug: "materiales-electricos",
  },
  {
    name: "Canalizaciones",
    slug: "canalizaciones",
    type: "material",
    parentSlug: "materiales-electricos",
  },
  {
    name: "Sistemas de Control",
    slug: "sistemas-control",
    type: "material",
    parentSlug: "materiales-electricos",
  },

  // Materiales Mecánicos
  {
    name: "Materiales Mecánicos",
    slug: "materiales-mecanicos",
    type: "material",
    description: "Tornillos, tuercas, rodamientos",
  },
  {
    name: "Elementos de Fijación",
    slug: "elementos-fijacion",
    type: "material",
    parentSlug: "materiales-mecanicos",
  },
  {
    name: "Rodamientos y Baleros",
    slug: "rodamientos",
    type: "material",
    parentSlug: "materiales-mecanicos",
  },
  {
    name: "Lubricantes y Grasas",
    slug: "lubricantes",
    type: "material",
    parentSlug: "materiales-mecanicos",
  },
  {
    name: "Sellos y Juntas",
    slug: "sellos-juntas",
    type: "material",
    parentSlug: "materiales-mecanicos",
  },

  // Consumibles
  {
    name: "Consumibles",
    slug: "consumibles",
    type: "material",
    description: "Soldadura, abrasivos, elementos de limpieza",
  },
  {
    name: "Soldadura",
    slug: "soldadura",
    type: "material",
    parentSlug: "consumibles",
  },
  {
    name: "Abrasivos",
    slug: "abrasivos",
    type: "material",
    parentSlug: "consumibles",
  },
  {
    name: "Limpieza Industrial",
    slug: "limpieza-industrial",
    type: "material",
    parentSlug: "consumibles",
  },

  // Componentes Electrónicos
  {
    name: "Componentes Electrónicos",
    slug: "componentes-electronicos",
    type: "material",
    description: "Semiconductores, resistencias, capacitores",
  },

  // EPP
  {
    name: "Equipo de Protección Personal",
    slug: "epp",
    type: "epp",
    description: "Cascos, guantes, máscaras, etc.",
  },
  {
    name: "Protección Craneal",
    slug: "protegccion-craneal",
    type: "epp",
    parentSlug: "epp",
  },
  {
    name: "Protección Visual",
    slug: "proteccion-visual",
    type: "epp",
    parentSlug: "epp",
  },
  {
    name: "Protección Respiratoria",
    slug: "proteccion-respiratoria",
    type: "epp",
    parentSlug: "epp",
  },
  {
    name: "Protección Manual",
    slug: "proteccion-manual",
    type: "epp",
    parentSlug: "epp",
  },
  {
    name: "Calzado de Seguridad",
    slug: "calzado-seguridad",
    type: "epp",
    parentSlug: "epp",
  },

  // Herramientas
  {
    name: "Herramientas",
    slug: "herramientas",
    type: "tool",
    description: "Herramientas manuales y eléctricas",
  },
  {
    name: "Herramientas Manuales",
    slug: "herramientas-manuales",
    type: "tool",
    parentSlug: "herramientas",
  },
  {
    name: "Herramientas Eléctricas",
    slug: "herramientas-electricas",
    type: "tool",
    parentSlug: "herramientas",
  },
  {
    name: "Herramientas Especializadas",
    slug: "herramientas-especializadas",
    type: "tool",
    parentSlug: "herramientas",
  },

  // Equipo de Medición
  {
    name: "Equipo de Medición",
    slug: "equipo-medicion",
    type: "measurement",
    description: "Multímetros, calibradores, instrumentos",
  },
  {
    name: "Instrumentos Eléctricos",
    slug: "instrumentos-electricos",
    type: "measurement",
    parentSlug: "equipo-medicion",
  },
  {
    name: "Instrumentos Mecánicos",
    slug: "instrumentos-mecanicos",
    type: "measurement",
    parentSlug: "equipo-medicion",
  },
  {
    name: "Equipos de Seguridad",
    slug: "equipos-seguridad-medicion",
    type: "measurement",
    parentSlug: "equipo-medicion",
  },

  // Activos Informáticos
  {
    name: "Activos Informáticos",
    slug: "activos-informaticos",
    type: "it",
    description: "Computadoras, periféricos, redes",
  },
  {
    name: "Computadoras",
    slug: "computadoras",
    type: "it",
    parentSlug: "activos-informaticos",
  },
  {
    name: "Periféricos",
    slug: "perifericos",
    type: "it",
    parentSlug: "activos-informaticos",
  },
  {
    name: "Equipos de Red",
    slug: "equipos-red",
    type: "it",
    parentSlug: "activos-informaticos",
  },
];

const warehouses = [
  {
    name: "Almacén Principal",
    code: "ALM-001",
    description: "Almacén central de la empresa",
    address: "Av. Principal 123",
    isDefault: true,
  },
  {
    name: "Almacén de Herramientas",
    code: "ALM-002",
    description: "Depósito de herramientas",
    address: "Edificio de Taller",
    isDefault: false,
  },
  {
    name: "Almacén de EPP",
    code: "ALM-003",
    description: "Depósito de equipo de protección",
    address: "Área de Seguridad",
    isDefault: false,
  },
];

const roles = [
  {
    slug: "super_admin",
    name: "Super Administrador",
    level: 1,
    description: "Acceso total al sistema, configuración de infraestructura",
    hasAccount: true,
    permissions: permissions.map((p) => `${p.module}:${p.action}`),
  },
  {
    slug: "admin",
    name: "Administrador (Dueños)",
    level: 2,
    description: "Gestión integral del negocio",
    hasAccount: true,
    permissions: permissions
      .filter(
        (p) =>
          !["users:delete", "settings:system", "audit:read"].includes(
            `${p.module}:${p.action}`,
          ),
      )
      .map((p) => `${p.module}:${p.action}`),
  },
  {
    slug: "moderator",
    name: "Moderador (Encargados)",
    level: 3,
    description: "Gestión de módulos específicos",
    hasAccount: true,
    permissions: [
      "auth:login",
      "auth:logout",
      "auth:refresh",
      "employees:read",
      "employees:create",
      "employees:update",
      // Inventory: Solo lectura + operaciones (NO crear/editar/eliminar productos)
      "inventory:read",
      "inventory:movement",
      "inventory:adjust",
      "inventory:delete",
      "inventory:report",
      "inventory:public",
      // Warehouse: Completo (CRUD + transferencias + asignaciones)
      "warehouse:read",
      "warehouse:create",
      "warehouse:update",
      "warehouse:delete",
      "warehouse:transfer",
      "warehouse:assign",
      // Assets: Solo lectura + asignación (NO crear/editar/eliminar)
      "assets:read",
      "assets:assign",
      // Fleet: Completo (CRUD + mantenimiento)
      "fleet:read",
      "fleet:create",
      "fleet:update",
      "fleet:delete",
      "fleet:maintenance",
      "fleet:insurance",
      // Requests: Completo
      "requests:create",
      "requests:read",
      "requests:approve",
      "requests:reject",
      // Reports: Ver y exportar
      "reports:view",
      "reports:export",
      "reports:create",
      // Settings: Solo lectura
      "settings:read",
    ],
  },
  {
    slug: "operative",
    name: "Personal Operativo",
    level: 4,
    description: "Consulta y genera solicitudes",
    hasAccount: true,
    permissions: [
      "auth:login",
      "auth:logout",
      "auth:refresh",
      "employees:read",
      "inventory:read",
      "inventory:public",
      "warehouse:read",
      "assets:read",
      "fleet:read",
      "requests:create",
      "requests:read",
      "reports:view",
    ],
  },
  {
    slug: "visitor",
    name: "Visitante",
    level: 5,
    description: "Acceso público al catálogo (sin cuenta)",
    hasAccount: false,
    permissions: ["inventory:public"],
  },
  {
    slug: "auditor",
    name: "Auditor",
    level: 6,
    description: "Solo lectura para auditorías",
    hasAccount: true,
    permissions: [
      "auth:login",
      "auth:logout",
      "auth:refresh",
      "employees:read",
      "employees:export",
      "inventory:read",
      "inventory:public",
      "warehouse:read",
      "assets:read",
      "fleet:read",
      "requests:read",
      "reports:view",
      "reports:export",
      "audit:read",
    ],
  },
];

async function main() {
  console.log("🌱 Starting seed...");

  // Create permissions
  console.log("Creating permissions...");
  for (const perm of permissions) {
    await prisma.permission.upsert({
      where: { module_action: { module: perm.module, action: perm.action } },
      update: {},
      create: perm,
    });
  }

  // Create roles
  console.log("Creating roles...");
  for (const role of roles) {
    const { permissions: permNames, ...roleData } = role;

    const permissionRecords = await prisma.permission.findMany({
      where: {
        OR: permNames.map((p) => {
          const [module, action] = p.split(":");
          return { module, action };
        }),
      },
    });

    await prisma.role.upsert({
      where: { slug: role.slug },
      update: {
        name: roleData.name,
        level: roleData.level,
        description: roleData.description,
        hasAccount: roleData.hasAccount,
        isActive: true,
        permissions: {
          deleteMany: {},
          create: permissionRecords.map((p) => ({ permissionId: p.id })),
        },
      },
      create: {
        ...roleData,
        permissions: {
          create: permissionRecords.map((p) => ({
            permissionId: p.id,
          })),
        },
      },
    });
  }

  // Create default users
  console.log("Creating default users...");

  const superAdminRole = await prisma.role.findUnique({
    where: { slug: "super_admin" },
  });
  const adminRole = await prisma.role.findUnique({ where: { slug: "admin" } });

  if (superAdminRole) {
    const existingSuperAdmin = await prisma.user.findUnique({
      where: { email: "superadmin@exprooftecmx.tech" },
    });

    if (!existingSuperAdmin) {
      await prisma.user.create({
        data: {
          email: "superadmin@exprooftecmx.tech",
          password: await hashPassword("SuperAdmin123!"),
          firstName: "Super",
          lastName: "Admin",
          roleId: superAdminRole.id,
        },
      });
      console.log(
        "✅ Created superadmin@exprooftecmx.tech (password: SuperAdmin123!)",
      );
    }
  }

  if (adminRole) {
    const existingAdmin = await prisma.user.findUnique({
      where: { email: "admin@exprooftecmx.tech" },
    });

    if (!existingAdmin) {
      await prisma.user.create({
        data: {
          email: "admin@exprooftecmx.tech",
          password: await hashPassword("Admin123!"),
          firstName: "Admin",
          lastName: "Dueño",
          roleId: adminRole.id,
        },
      });
      console.log("✅ Created admin@exprooftecmx.tech (password: Admin123!)");
    }
  }

  // Create warehouses
  console.log("Creating warehouses...");
  for (const wh of warehouses) {
    await prisma.inventoryWarehouse.upsert({
      where: { code: wh.code },
      update: {},
      create: wh,
    });
  }

  // Create inventory categories
  console.log("Creating inventory categories...");
  const categoryMap = new Map<string, string>();

  for (const cat of inventoryCategories) {
    const { parentSlug, ...catData } = cat as {
      name: string;
      slug: string;
      type: string;
      description?: string;
      parentSlug?: string;
    };

    const category = await prisma.inventoryCategory.upsert({
      where: { slug: catData.slug },
      update: {},
      create: catData,
    });

    categoryMap.set(catData.slug, category.id);
  }

  // Set parent relationships
  console.log("Setting category relationships...");
  for (const cat of inventoryCategories) {
    if (cat.parentSlug) {
      const parentId = categoryMap.get(cat.parentSlug);
      const childId = categoryMap.get(cat.slug);

      if (parentId && childId && parentId !== childId) {
        await prisma.inventoryCategory.update({
          where: { id: childId },
          data: { parentId },
        });
      }
    }
  }

  console.log("Creating sample inventory items...");
  const materialCategories = await prisma.inventoryCategory.findMany({
    where: { type: "material", isActive: true },
    select: { id: true },
  });

  if (materialCategories.length === 0) {
    console.log("⚠️ No material categories found; skipping sample items");
  } else {
    const existingMaterialItems = await prisma.inventoryItem.count({
      where: { isActive: true, type: "material" },
    });

    const toCreate = Math.max(0, 20 - existingMaterialItems);

    const sampleItems = [
      { name: "Cable THHN 12 AWG (100m)", unit: "m", minStock: 20, price: "18.50" },
      { name: "Cable THHN 10 AWG (100m)", unit: "m", minStock: 15, price: "27.90" },
      { name: "Tubo Conduit EMT 1/2\"", unit: "pza", minStock: 30, price: "39.00" },
      { name: "Tubo Conduit EMT 3/4\"", unit: "pza", minStock: 20, price: "52.00" },
      { name: "Interruptor Termomagnético 1P 20A", unit: "pza", minStock: 10, price: "145.00" },
      { name: "Interruptor Termomagnético 2P 30A", unit: "pza", minStock: 8, price: "285.00" },
      { name: "Contactores 3P 25A", unit: "pza", minStock: 5, price: "690.00" },
      { name: "Relevador de Control 24VDC", unit: "pza", minStock: 10, price: "95.00" },
      { name: "Canaleta PVC 40x60 (2m)", unit: "pza", minStock: 15, price: "78.00" },
      { name: "Cincho Nylon 200mm (Bolsa 100)", unit: "pza", minStock: 25, price: "2.20" },
      { name: "Cinta Aislante 19mm", unit: "pza", minStock: 20, price: "24.00" },
      { name: "Terminal Ojo 6mm", unit: "pza", minStock: 100, price: "1.80" },
      { name: "Terminal Pala 6.3mm", unit: "pza", minStock: 100, price: "1.20" },
      { name: "Tornillo Hexagonal 1/4\" x 1\"", unit: "pza", minStock: 200, price: "0.90" },
      { name: "Tuerca 1/4\"", unit: "pza", minStock: 200, price: "0.35" },
      { name: "Arandela Plana 1/4\"", unit: "pza", minStock: 300, price: "0.15" },
      { name: "Soldadura Estaño 60/40 (200g)", unit: "pza", minStock: 8, price: "195.00" },
      { name: "Disco de Corte 4 1/2\"", unit: "pza", minStock: 25, price: "22.50" },
      { name: "Lubricante Multiusos (400ml)", unit: "pza", minStock: 12, price: "89.00" },
      { name: "Limpiador de Contactos (300ml)", unit: "pza", minStock: 10, price: "110.00" },
    ];

    for (let i = 0; i < toCreate; i++) {
      const template = sampleItems[i % sampleItems.length];
      const sku = `MAT-${String(existingMaterialItems + i + 1).padStart(4, "0")}`;
      const categoryId = materialCategories[i % materialCategories.length]!.id;
      const purchasePrice = template.price;
      const salePrice = (Number(template.price) * 1.25).toFixed(2);

      await prisma.inventoryItem.upsert({
        where: { sku },
        update: {},
        create: {
          name: template.name,
          sku,
          categoryId,
          type: "material",
          unit: template.unit,
          currentStock: Math.floor(Math.random() * 80),
          minStock: template.minStock,
          maxStock: template.minStock * 5,
          purchasePrice,
          salePrice,
        },
      });
    }

    console.log(`✅ Sample items ensured: +${toCreate} (material)`);
  }

  console.log("Creating sample vehicles...");
  const sampleVehicles = [
    { plateNumber: "EXP-1023", vin: "3N1AB7AP7KY250101", brand: "Nissan", model: "NP300", year: 2020, type: "pickup", status: "AVAILABLE", currentMileage: 84520 },
    { plateNumber: "EXP-1147", vin: "1FTFW1E50JFC12002", brand: "Ford", model: "F-150", year: 2019, type: "pickup", status: "ASSIGNED", currentMileage: 102310 },
    { plateNumber: "EXP-2091", vin: "2HGFC2F69KH120003", brand: "Honda", model: "Civic", year: 2018, type: "vehicle", status: "AVAILABLE", currentMileage: 119500 },
    { plateNumber: "EXP-3305", vin: "JH4KA9650MC120004", brand: "Toyota", model: "Hiace", year: 2021, type: "van", status: "MAINTENANCE", currentMileage: 56300 },
    { plateNumber: "EXP-4412", vin: "3VW2K7AJ5FM120005", brand: "Volkswagen", model: "Jetta", year: 2017, type: "vehicle", status: "AVAILABLE", currentMileage: 140220 },
    { plateNumber: "EXP-5520", vin: "5TFDW5F12GX120006", brand: "Toyota", model: "Hilux", year: 2022, type: "pickup", status: "AVAILABLE", currentMileage: 38420 },
    { plateNumber: "EXP-6633", vin: "1GCGTBEN7M1200007", brand: "Chevrolet", model: "Colorado", year: 2020, type: "pickup", status: "AVAILABLE", currentMileage: 77700 },
    { plateNumber: "EXP-7701", vin: "9BWDE61JX24000008", brand: "Volkswagen", model: "Saveiro", year: 2023, type: "pickup", status: "AVAILABLE", currentMileage: 12500 },
  ];

  for (const v of sampleVehicles) {
    await prisma.vehicle.upsert({
      where: { plateNumber: v.plateNumber },
      update: {},
      create: {
        plateNumber: v.plateNumber,
        vin: v.vin,
        brand: v.brand,
        model: v.model,
        year: v.year,
        type: v.type,
        status: v.status,
        currentMileage: v.currentMileage,
      },
    });
  }

  const superAdmin = await prisma.user.findUnique({
    where: { email: "superadmin@exprooftecmx.tech" },
    select: { id: true },
  });
  const adminUser = await prisma.user.findUnique({
    where: { email: "admin@exprooftecmx.tech" },
    select: { id: true },
  });

  if (superAdmin && adminUser) {
    const vehicleForAssignment = await prisma.vehicle.findUnique({
      where: { plateNumber: "EXP-1147" },
      select: { id: true },
    });

    if (vehicleForAssignment) {
      const existingActive = await prisma.vehicleAssignment.findFirst({
        where: { vehicleId: vehicleForAssignment.id, endDate: null },
        select: { id: true },
      });

      if (!existingActive) {
        await prisma.vehicleAssignment.create({
          data: {
            vehicleId: vehicleForAssignment.id,
            assignedToId: adminUser.id,
            assignedById: superAdmin.id,
            notes: "Asignación inicial de demo",
          },
        });
      }
    }
  }

  const vehicleForMaintenance = await prisma.vehicle.findUnique({
    where: { plateNumber: "EXP-3305" },
    select: { id: true },
  });
  if (vehicleForMaintenance) {
    const existingMaintenance = await prisma.vehicleMaintenance.findFirst({
      where: { vehicleId: vehicleForMaintenance.id },
      select: { id: true },
    });
    if (!existingMaintenance) {
      await prisma.vehicleMaintenance.create({
        data: {
          vehicleId: vehicleForMaintenance.id,
          type: "preventive",
          description: "Servicio preventivo: cambio de aceite y revisión general",
          performedById: superAdmin?.id,
          mileageAtService: 56000,
          cost: 1850,
          nextDueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 90),
          notes: "Vehículo listo para operación",
        },
      });
    }
  }

  console.log("Creating sample vehicle insurance policies...");
  const insuranceVehicles = await prisma.vehicle.findMany({
    where: { plateNumber: { in: ["EXP-1023", "EXP-1147", "EXP-3305"] } },
    select: { id: true, plateNumber: true },
  });

  const now = new Date();
  const daysFromNow = (days: number) => new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

  const insuranceTemplates = [
    {
      insurer: "GNP Seguros",
      policyNumber: "GNP-EXP-2026-001",
      insuranceType: "Cobertura amplia",
      startDate: daysFromNow(-30),
      endDate: daysFromNow(335),
      cost: 12500,
      notes: "Póliza anual - demo",
    },
    {
      insurer: "AXA",
      policyNumber: "AXA-EXP-2025-014",
      insuranceType: "Limitada",
      startDate: daysFromNow(-420),
      endDate: daysFromNow(-55),
      cost: 9800,
      notes: "Póliza vencida - demo",
    },
    {
      insurer: "Qualitas",
      policyNumber: "Q-EXP-2026-030",
      insuranceType: "Cobertura amplia",
      startDate: daysFromNow(-300),
      endDate: daysFromNow(25),
      cost: 13950,
      notes: "Próxima a vencer - demo",
    },
  ];

  for (let i = 0; i < insuranceVehicles.length; i++) {
    const v = insuranceVehicles[i]!;
    const tpl = insuranceTemplates[i % insuranceTemplates.length]!;

    const existing = await prisma.vehicleInsurancePolicy.findFirst({
      where: { vehicleId: v.id, policyNumber: tpl.policyNumber },
      select: { id: true },
    });

    if (!existing) {
      await prisma.vehicleInsurancePolicy.create({
        data: {
          vehicleId: v.id,
          insurer: tpl.insurer,
          policyNumber: tpl.policyNumber,
          insuranceType: tpl.insuranceType,
          startDate: tpl.startDate,
          endDate: tpl.endDate,
          cost: tpl.cost,
          notes: tpl.notes,
        },
      });
    }
  }

  console.log("✅ Seed completed!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
