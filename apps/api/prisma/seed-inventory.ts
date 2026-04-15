/**
 * Seed de Datos de Prueba - Inventario
 * Materiales, Herramientas y EPP
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Datos de prueba - Materiales (15 items)
const testMaterials = [
  {
    name: "Cable THW 12 AWG Negro",
    sku: "MAT-CAB-THW12-N",
    barcode: "750123456001",
    description:
      "Cable de cobre THW calibre 12 AWG, color negro, 600V. Aislamiento termoplástico resistente al agua, alta temperatura y abrasión.",
    categorySlug: "cables-conductores",
    unit: "m",
    minStock: 100,
    maxStock: 1000,
    purchasePrice: 15.5,
    salePrice: 22.0,
    requiresTracking: false,
  },
  {
    name: "Cable THW 10 AWG Rojo",
    sku: "MAT-CAB-THW10-R",
    barcode: "750123456002",
    description:
      "Cable de cobre THW calibre 10 AWG, color rojo, 600V. Ideal para instalaciones eléctricas residenciales e industriales.",
    categorySlug: "cables-conductores",
    unit: "m",
    minStock: 80,
    maxStock: 800,
    purchasePrice: 22.3,
    salePrice: 32.0,
    requiresTracking: false,
  },
  {
    name: "Cable THW 8 AWG Verde",
    sku: "MAT-CAB-THW8-V",
    barcode: "750123456003",
    description:
      "Cable de cobre THW calibre 8 AWG, color verde (tierra), 600V. Uso para conexiones a tierra física.",
    categorySlug: "cables-conductores",
    unit: "m",
    minStock: 50,
    maxStock: 500,
    purchasePrice: 35.0,
    salePrice: 48.0,
    requiresTracking: false,
  },
  {
    name: 'Tubo Conduit PVC 1/2"',
    sku: "MAT-CON-PVC12",
    barcode: "750123456004",
    description:
      "Tubo conduit de PVC ligero, diámetro 1/2 pulgada, longitud 3 metros. Para protección de cableado eléctrico.",
    categorySlug: "canalizaciones",
    unit: "pza",
    minStock: 50,
    maxStock: 300,
    purchasePrice: 45.0,
    salePrice: 65.0,
    requiresTracking: false,
  },
  {
    name: 'Tubo Conduit PVC 3/4"',
    sku: "MAT-CON-PVC34",
    barcode: "750123456005",
    description:
      "Tubo conduit de PVC ligero, diámetro 3/4 pulgada, longitud 3 metros. Resistente a impactos y corrosión.",
    categorySlug: "canalizaciones",
    unit: "pza",
    minStock: 40,
    maxStock: 250,
    purchasePrice: 62.0,
    salePrice: 88.0,
    requiresTracking: false,
  },
  {
    name: 'Tubo Conduit Galvanizado 1/2"',
    sku: "MAT-CON-GAL12",
    barcode: "750123456006",
    description:
      "Tubo conduit metálico galvanizado, diámetro 1/2 pulgada, 3 metros. Para áreas con requerimientos de protección mecánica.",
    categorySlug: "canalizaciones",
    unit: "pza",
    minStock: 30,
    maxStock: 200,
    purchasePrice: 125.0,
    salePrice: 175.0,
    requiresTracking: false,
  },
  {
    name: "Interruptor Termomagnético 20A",
    sku: "MAT-PRO-INT20A",
    barcode: "750123456007",
    description:
      "Interruptor termomagnético bipolar 20 Amperios, 240V AC. Marca Square D o equivalente.",
    categorySlug: "protecciones-electricas",
    unit: "pza",
    minStock: 20,
    maxStock: 150,
    purchasePrice: 185.0,
    salePrice: 250.0,
    requiresTracking: true,
    trackingType: "BATCH",
    hasExpiration: false,
  },
  {
    name: "Interruptor Termomagnético 30A",
    sku: "MAT-PRO-INT30A",
    barcode: "750123456008",
    description:
      "Interruptor termomagnético bipolar 30 Amperios, 240V AC. Protección contra sobrecarga y cortocircuito.",
    categorySlug: "protecciones-electricas",
    unit: "pza",
    minStock: 15,
    maxStock: 100,
    purchasePrice: 210.0,
    salePrice: 285.0,
    requiresTracking: true,
    trackingType: "BATCH",
    hasExpiration: false,
  },
  {
    name: 'Electrodos de Soldadura 6013 3/32"',
    sku: "MAT-SOL-E6013",
    barcode: "750123456009",
    description:
      "Electrodos revestidos E6013, diámetro 3/32 pulgadas. Para soldadura por arco eléctrico en posiciones planas y verticales.",
    categorySlug: "soldadura",
    unit: "kg",
    minStock: 25,
    maxStock: 200,
    purchasePrice: 85.0,
    salePrice: 120.0,
    requiresTracking: true,
    trackingType: "BATCH",
    hasExpiration: true,
    defaultShelfLife: 365,
  },
  {
    name: 'Disco de Corte 4-1/2" x 1/16"',
    sku: "MAT-ABR-DISC45",
    barcode: "750123456010",
    description:
      "Disco de corte para metal, 4-1/2 pulgadas x 1/16 espesor, centro de 7/8 pulgada. Para esmeriladora angular.",
    categorySlug: "abrasivos",
    unit: "pza",
    minStock: 40,
    maxStock: 300,
    purchasePrice: 25.0,
    salePrice: 38.0,
    requiresTracking: false,
  },
  {
    name: "Resistencia 10K Ohm 1/4W",
    sku: "MAT-ELE-R10K",
    barcode: "750123456011",
    description:
      "Resistencia de carbón de película, 10,000 Ohms, 1/4 Watt, tolerancia 5%. Paquete con 100 piezas.",
    categorySlug: "componentes-electronicos",
    unit: "pza",
    minStock: 10,
    maxStock: 100,
    purchasePrice: 45.0,
    salePrice: 65.0,
    requiresTracking: true,
    trackingType: "BATCH",
    hasExpiration: false,
  },
  {
    name: "Capacitor Electrolítico 1000uF 25V",
    sku: "MAT-ELE-CAP1K",
    barcode: "750123456012",
    description:
      "Capacitor electrolítico de aluminio, 1000 microfaradios, 25 Volts. Para fuentes de poder y filtros.",
    categorySlug: "componentes-electronicos",
    unit: "pza",
    minStock: 15,
    maxStock: 120,
    purchasePrice: 18.5,
    salePrice: 28.0,
    requiresTracking: true,
    trackingType: "BATCH",
    hasExpiration: false,
  },
  {
    name: "Cinta Aislante 3M 19mm x 20m",
    sku: "MAT-CON-CIN3M",
    barcode: "750123456013",
    description:
      "Cinta aislante eléctrica Scotch 3M, 19mm de ancho x 20 metros. PVC resistente a UV y humedad.",
    categorySlug: "canalizaciones",
    unit: "pza",
    minStock: 60,
    maxStock: 400,
    purchasePrice: 35.0,
    salePrice: 50.0,
    requiresTracking: false,
  },
  {
    name: "Conector Eléctrico Split Bolt #2",
    sku: "MAT-CON-SPL2",
    barcode: "750123456014",
    description:
      "Conector mecánico tipo Split Bolt para cable #2 AWG. Bronce estañado para conexiones de alta conductividad.",
    categorySlug: "cables-conductores",
    unit: "pza",
    minStock: 30,
    maxStock: 250,
    purchasePrice: 28.0,
    salePrice: 42.0,
    requiresTracking: false,
  },
  {
    name: "Alambre Desnudo Cobre AWG 6",
    sku: "MAT-CAB-COB6",
    barcode: "750123456015",
    description:
      "Alambre de cobre desnudo suave, calibre 6 AWG. Para conexiones a tierra y puentes eléctricos.",
    categorySlug: "cables-conductores",
    unit: "m",
    minStock: 40,
    maxStock: 400,
    purchasePrice: 48.0,
    salePrice: 68.0,
    requiresTracking: false,
  },
];

// Datos de prueba - Herramientas (10 items)
const testTools = [
  {
    name: "Multímetro Digital Fluke 117",
    sku: "HER-MUL-FLUKE117",
    barcode: "750123456101",
    description:
      "Multímetro digital True RMS con detección de voltaje sin contacto. Mide AC/DC voltage, current, resistance, capacitance.",
    categorySlug: "herramientas-electricas",
    unit: "pza",
    minStock: 2,
    maxStock: 10,
    purchasePrice: 3500.0,
    salePrice: 4500.0,
    requiresTracking: true,
    trackingType: "SERIAL",
    serialPattern: "FLUKE-{YYYY}-{####}",
  },
  {
    name: "Pinza Amperimétrica Fluke 376",
    sku: "HER-PIN-FLUKE376",
    barcode: "750123456102",
    description:
      "Pinza amperimétrica True RMS con iFlex, mide hasta 2500A AC/DC. Conectividad inalámbrica Fluke Connect.",
    categorySlug: "herramientas-electricas",
    unit: "pza",
    minStock: 1,
    maxStock: 5,
    purchasePrice: 8200.0,
    salePrice: 10500.0,
    requiresTracking: true,
    trackingType: "SERIAL",
    serialPattern: "FLUKE-{YYYY}-{####}",
  },
  {
    name: 'Taladro Percutor Dewalt 1/2" 20V',
    sku: "HER-TAL-DEW20V",
    barcode: "750123456103",
    description:
      "Taladro percutor inalámbrico Dewalt 20V MAX, mandril 1/2 pulgada. 2 velocidades, motor brushless.",
    categorySlug: "herramientas-electricas",
    unit: "pza",
    minStock: 2,
    maxStock: 8,
    purchasePrice: 4200.0,
    salePrice: 5500.0,
    requiresTracking: true,
    trackingType: "SERIAL",
    serialPattern: "DEWALT-{YYYY}-{####}",
  },
  {
    name: 'Esmeriladora Angular Milwaukee 4-1/2"',
    sku: "HER-ESM-MIL45",
    barcode: "750123456104",
    description:
      "Esmeriladora angular Milwaukee M18 Fuel, 4-1/2 pulgadas. Motor sin escobillas, protección contra sobrecarga.",
    categorySlug: "herramientas-electricas",
    unit: "pza",
    minStock: 2,
    maxStock: 8,
    purchasePrice: 3800.0,
    salePrice: 4950.0,
    requiresTracking: true,
    trackingType: "SERIAL",
    serialPattern: "MILWAUKEE-{YYYY}-{####}",
  },
  {
    name: "Juego de Llaves Combinadas 25 piezas",
    sku: "HER-LLE-COM25",
    barcode: "750123456105",
    description:
      "Juego de llaves combinadas métricas y estándar, 25 piezas. Acero cromo vanadio, acabado cromado.",
    categorySlug: "herramientas-manuales",
    unit: "set",
    minStock: 3,
    maxStock: 15,
    purchasePrice: 1850.0,
    salePrice: 2450.0,
    requiresTracking: false,
  },
  {
    name: "Juego de Desarmadores 10 piezas",
    sku: "HER-DES-J10",
    barcode: "750123456106",
    description:
      "Juego de desarmadores con punta magnética, 10 piezas. Incluye planos, Phillips y de precisión.",
    categorySlug: "herramientas-manuales",
    unit: "set",
    minStock: 5,
    maxStock: 25,
    purchasePrice: 420.0,
    salePrice: 580.0,
    requiresTracking: false,
  },
  {
    name: "Alicate de Electricista Klein Tools",
    sku: "HER-ALI-KLEIN",
    barcode: "750123456107",
    description:
      "Alicate de electricista de 9 pulgadas, corte lateral, pelacables y crimpador. Acero forjado.",
    categorySlug: "herramientas-manuales",
    unit: "pza",
    minStock: 4,
    maxStock: 20,
    purchasePrice: 485.0,
    salePrice: 650.0,
    requiresTracking: false,
  },
  {
    name: 'Nivel de Burbuja Stanley 24"',
    sku: "HER-NIV-STAN24",
    barcode: "750123456108",
    description:
      "Nivel de aluminio Stanley Classic, 24 pulgadas. 3 burbujas, borde magnético, precisión 0.5mm/m.",
    categorySlug: "herramientas-manuales",
    unit: "pza",
    minStock: 3,
    maxStock: 15,
    purchasePrice: 385.0,
    salePrice: 520.0,
    requiresTracking: false,
  },
  {
    name: "Megohmetro Digital Megger MIT1025",
    sku: "HER-MEG-MIT1025",
    barcode: "750123456109",
    description:
      "Megohmetro digital 10kV, pantalla LCD, almacenamiento de resultados. Para pruebas de aislamiento.",
    categorySlug: "herramientas-especializadas",
    unit: "pza",
    minStock: 1,
    maxStock: 3,
    purchasePrice: 28500.0,
    salePrice: 35000.0,
    requiresTracking: true,
    trackingType: "SERIAL",
    serialPattern: "MEGGER-{YYYY}-{####}",
  },
  {
    name: 'Calibrador Digital Vernier 6"',
    sku: "HER-CAL-VER6",
    barcode: "750123456110",
    description:
      "Calibrador digital de acero inoxidable, 6 pulgadas / 150mm. Precisión 0.01mm, pantalla LCD.",
    categorySlug: "herramientas-especializadas",
    unit: "pza",
    minStock: 3,
    maxStock: 12,
    purchasePrice: 650.0,
    salePrice: 850.0,
    requiresTracking: false,
  },
];

// Datos de prueba - EPP (10 items)
const testEPP = [
  {
    name: "Casco de Seguridad Blanco con suspensión",
    sku: "EPP-CAS-BLANCO",
    barcode: "750123456201",
    description:
      "Casco de seguridad industrial clase E, con suspensión de matraca de 4 puntos. Resistente a impacto y penetración.",
    categorySlug: "proteccion-craneal",
    unit: "pza",
    minStock: 10,
    maxStock: 50,
    purchasePrice: 285.0,
    salePrice: 380.0,
    requiresTracking: true,
    trackingType: "BATCH",
    hasExpiration: true,
    defaultShelfLife: 1825, // 5 años
  },
  {
    name: "Casco de Seguridad Amarillo con visera",
    sku: "EPP-CAS-AMARILLO",
    barcode: "750123456202",
    description:
      "Casco de seguridad industrial color amarillo con visera frontal. Clase E, suspensión de matraca.",
    categorySlug: "proteccion-craneal",
    unit: "pza",
    minStock: 8,
    maxStock: 40,
    purchasePrice: 320.0,
    salePrice: 425.0,
    requiresTracking: true,
    trackingType: "BATCH",
    hasExpiration: true,
    defaultShelfLife: 1825,
  },
  {
    name: "Guantes de Cuero para Electricista",
    sku: "EPP-GUA-CUERO",
    barcode: "750123456203",
    description:
      "Guantes de cuero vaqueta para electricista, reforzados en palma. Talla única ajustable.",
    categorySlug: "proteccion-manual",
    unit: "par",
    minStock: 15,
    maxStock: 80,
    purchasePrice: 185.0,
    salePrice: 245.0,
    requiresTracking: true,
    trackingType: "BATCH",
    hasExpiration: false,
  },
  {
    name: "Guantes Dieléctricos Clase 00 500V",
    sku: "EPP-GUA-DIE00",
    barcode: "750123456204",
    description:
      "Guantes dieléctricos de caucho natural clase 00, protección hasta 500V. Incluye guantes de protección mecánica.",
    categorySlug: "proteccion-manual",
    unit: "par",
    minStock: 6,
    maxStock: 30,
    purchasePrice: 1250.0,
    salePrice: 1650.0,
    requiresTracking: true,
    trackingType: "BATCH",
    hasExpiration: true,
    defaultShelfLife: 2555, // 7 años
  },
  {
    name: "Lentes de Seguridad Claros Antirrayadura",
    sku: "EPP-LEN-CLAROS",
    barcode: "750123456205",
    description:
      "Lentes de seguridad con montura universal, lentes claros antirrayadura. Protección contra impacto.",
    categorySlug: "proteccion-visual",
    unit: "pza",
    minStock: 20,
    maxStock: 100,
    purchasePrice: 95.0,
    salePrice: 130.0,
    requiresTracking: true,
    trackingType: "BATCH",
    hasExpiration: false,
  },
  {
    name: "Lentes de Seguridad Oscuros UV",
    sku: "EPP-LEN-OSCUROS",
    barcode: "750123456206",
    description:
      "Lentes de seguridad con lentes oscuros, protección UV. Para trabajo en exteriores con soldadura.",
    categorySlug: "proteccion-visual",
    unit: "pza",
    minStock: 12,
    maxStock: 60,
    purchasePrice: 125.0,
    salePrice: 170.0,
    requiresTracking: true,
    trackingType: "BATCH",
    hasExpiration: false,
  },
  {
    name: "Careta para Soldar Autosensible",
    sku: "EPP-CAR-SOLDAR",
    barcode: "750123456207",
    description:
      "Careta para soldar con filtro autosensible LCD, oscurecimiento variable 9-13. Solar powered.",
    categorySlug: "proteccion-visual",
    unit: "pza",
    minStock: 5,
    maxStock: 25,
    purchasePrice: 1850.0,
    salePrice: 2450.0,
    requiresTracking: true,
    trackingType: "SERIAL",
    serialPattern: "SOLD-{YYYY}-{####}",
  },
  {
    name: "Arnés de Seguridad 5 puntos de anclaje",
    sku: "EPP-ARN-5PTOS",
    barcode: "750123456208",
    description:
      "Arnés de seguridad para trabajos en altura, 5 puntos de anclaje. Correas acolchadas, hebillas de conexión rápida.",
    categorySlug: "proteccion-corporal",
    unit: "pza",
    minStock: 4,
    maxStock: 20,
    purchasePrice: 1650.0,
    salePrice: 2200.0,
    requiresTracking: true,
    trackingType: "BATCH",
    hasExpiration: true,
    defaultShelfLife: 1095, // 3 años
  },
  {
    name: "Botas de Seguridad Dieléctricas Talla 27",
    sku: "EPP-BOT-DIE27",
    barcode: "750123456209",
    description:
      "Botas de seguridad con punta de acero y suela dieléctrica, talla 27. Cuero vacuno, suela PU.",
    categorySlug: "calzado-seguridad",
    unit: "par",
    minStock: 6,
    maxStock: 30,
    purchasePrice: 850.0,
    salePrice: 1150.0,
    requiresTracking: true,
    trackingType: "BATCH",
    hasExpiration: true,
    defaultShelfLife: 1460, // 4 años
  },
  {
    name: "Respirador Media Cara 3M 6200",
    sku: "EPP-RES-3M6200",
    barcode: "750123456210",
    description:
      "Respirador de media cara 3M serie 6200, tamaño mediano. Para cartuchos de filtros 6000 series.",
    categorySlug: "proteccion-respiratoria",
    unit: "pza",
    minStock: 8,
    maxStock: 40,
    purchasePrice: 485.0,
    salePrice: 650.0,
    requiresTracking: false,
  },
];

async function main() {
  console.log("🌱 Starting inventory seed...");

  // Obtener o crear ubicación de almacén por defecto
  let defaultWarehouse = await prisma.inventoryWarehouse.findFirst({
    where: { isDefault: true },
  });

  if (!defaultWarehouse) {
    defaultWarehouse = await prisma.inventoryWarehouse.create({
      data: {
        name: "Almacén Principal",
        code: "ALM-001",
        description: "Almacén central de la empresa",
        address: "Av. Principal 123",
        isDefault: true,
      },
    });
    console.log("✅ Created default warehouse");
  }

  // Crear materiales
  console.log("📦 Creating materials...");
  for (const material of testMaterials) {
    const category = await prisma.inventoryCategory.findFirst({
      where: { slug: material.categorySlug },
    });

    if (!category) {
      console.log(`⚠️ Category not found: ${material.categorySlug}`);
      continue;
    }

    const existingItem = await prisma.inventoryItem.findUnique({
      where: { sku: material.sku },
    });

    if (existingItem) {
      console.log(`⏭️ Material already exists: ${material.sku}`);
      continue;
    }

    await prisma.inventoryItem.create({
      data: {
        name: material.name,
        sku: material.sku,
        barcode: material.barcode,
        description: material.description,
        categoryId: category.id,
        type: "material",
        unit: material.unit,
        minStock: material.minStock,
        maxStock: material.maxStock,
        purchasePrice: material.purchasePrice,
        salePrice: material.salePrice,
        requiresTracking: material.requiresTracking,
        trackingType: material.trackingType,
        hasExpiration: material.hasExpiration,
        defaultShelfLife: material.defaultShelfLife,
        serialPattern: material.serialPattern,
        currentStock:
          Math.floor(Math.random() * material.maxStock * 0.6) +
          material.minStock,
        isActive: true,
      },
    });
    console.log(`✅ Created material: ${material.name}`);
  }

  // Crear herramientas
  console.log("🔧 Creating tools...");
  for (const tool of testTools) {
    const category = await prisma.inventoryCategory.findFirst({
      where: { slug: tool.categorySlug },
    });

    if (!category) {
      console.log(`⚠️ Category not found: ${tool.categorySlug}`);
      continue;
    }

    const existingItem = await prisma.inventoryItem.findUnique({
      where: { sku: tool.sku },
    });

    if (existingItem) {
      console.log(`⏭️ Tool already exists: ${tool.sku}`);
      continue;
    }

    await prisma.inventoryItem.create({
      data: {
        name: tool.name,
        sku: tool.sku,
        barcode: tool.barcode,
        description: tool.description,
        categoryId: category.id,
        type: "tool",
        unit: tool.unit,
        minStock: tool.minStock,
        maxStock: tool.maxStock,
        purchasePrice: tool.purchasePrice,
        salePrice: tool.salePrice,
        requiresTracking: tool.requiresTracking,
        trackingType: tool.trackingType,
        hasExpiration: tool.hasExpiration,
        defaultShelfLife: tool.defaultShelfLife,
        serialPattern: tool.serialPattern,
        currentStock:
          Math.floor(Math.random() * (tool.maxStock - tool.minStock)) +
          tool.minStock,
        isActive: true,
      },
    });
    console.log(`✅ Created tool: ${tool.name}`);
  }

  // Crear EPP
  console.log("⛑️ Creating EPP...");
  for (const epp of testEPP) {
    const category = await prisma.inventoryCategory.findFirst({
      where: { slug: epp.categorySlug },
    });

    if (!category) {
      console.log(`⚠️ Category not found: ${epp.categorySlug}`);
      continue;
    }

    const existingItem = await prisma.inventoryItem.findUnique({
      where: { sku: epp.sku },
    });

    if (existingItem) {
      console.log(`⏭️ EPP already exists: ${epp.sku}`);
      continue;
    }

    await prisma.inventoryItem.create({
      data: {
        name: epp.name,
        sku: epp.sku,
        barcode: epp.barcode,
        description: epp.description,
        categoryId: category.id,
        type: "epp",
        unit: epp.unit,
        minStock: epp.minStock,
        maxStock: epp.maxStock,
        purchasePrice: epp.purchasePrice,
        salePrice: epp.salePrice,
        requiresTracking: epp.requiresTracking,
        trackingType: epp.trackingType,
        hasExpiration: epp.hasExpiration,
        defaultShelfLife: epp.defaultShelfLife,
        serialPattern: epp.serialPattern,
        currentStock:
          Math.floor(Math.random() * (epp.maxStock - epp.minStock)) +
          epp.minStock,
        isActive: true,
      },
    });
    console.log(`✅ Created EPP: ${epp.name}`);
  }

  console.log("✅ Inventory seed completed!");
  console.log("\n📊 Summary:");
  console.log(`- Materials: ${testMaterials.length}`);
  console.log(`- Tools: ${testTools.length}`);
  console.log(`- EPP: ${testEPP.length}`);
  console.log(
    `- Total: ${testMaterials.length + testTools.length + testEPP.length}`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
