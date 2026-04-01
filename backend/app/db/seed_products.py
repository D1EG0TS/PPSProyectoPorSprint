from sqlalchemy.orm import Session
from app.models import Product, Category, Unit
from app.db.connection import SessionLocal
from decimal import Decimal

def seed_products(db: Session):
    # Get categories and units
    categories = {c.name: c.id for c in db.query(Category).all()}
    units = {u.name: u.id for u in db.query(Unit).all()}

    if not categories or not units:
        print("❌ Error: Categorías o Unidades no encontradas. Ejecuta seed_database.py primero.")
        return

    products = [
        {
            "sku": "ELEC-001",
            "barcode": "7501234567890",
            "name": "Laptop Pro 15",
            "description": "Computadora portátil de alto rendimiento para desarrollo.",
            "brand": "TechBrand",
            "model": "TP15-2024",
            "category_id": categories.get("Electrónica"),
            "unit_id": units.get("Unidad"),
            "cost": Decimal("15000.00"),
            "price": Decimal("22000.00"),
            "min_stock": 5,
            "target_stock": 15,
            "has_batch": False,
            "is_active": True
        },
        {
            "sku": "ELEC-002",
            "barcode": "7501234567891",
            "name": "Monitor 27-inch 4K",
            "description": "Monitor ultra-wide con resolución 4K y colores precisos.",
            "brand": "VisionX",
            "model": "VX27-4K",
            "category_id": categories.get("Electrónica"),
            "unit_id": units.get("Unidad"),
            "cost": Decimal("4500.00"),
            "price": Decimal("6800.00"),
            "min_stock": 10,
            "target_stock": 30,
            "has_batch": False,
            "is_active": True
        },
        {
            "sku": "MOB-001",
            "barcode": "7501234567892",
            "name": "Silla Ergonómica",
            "description": "Silla de oficina con soporte lumbar ajustable.",
            "brand": "ComfortSeat",
            "model": "CS-ERG-01",
            "category_id": categories.get("Mobiliario"),
            "unit_id": units.get("Unidad"),
            "cost": Decimal("2500.00"),
            "price": Decimal("3900.00"),
            "min_stock": 20,
            "target_stock": 50,
            "has_batch": False,
            "is_active": True
        },
        {
            "sku": "HERR-001",
            "barcode": "7501234567893",
            "name": "Taladro Inalámbrico 20V",
            "description": "Taladro percutor de alta potencia con dos baterías incluidas.",
            "brand": "PowerTool",
            "model": "PT-DR-20V",
            "category_id": categories.get("Herramientas"),
            "unit_id": units.get("Unidad"),
            "cost": Decimal("1800.00"),
            "price": Decimal("2600.00"),
            "min_stock": 8,
            "target_stock": 20,
            "has_batch": True,
            "is_active": True
        },
        {
            "sku": "PAP-001",
            "barcode": "7501234567894",
            "name": "Resma de Papel Bond A4",
            "description": "Paquete de 500 hojas de papel bond de 80g.",
            "brand": "OfficeSupply",
            "model": "P-A4-500",
            "category_id": categories.get("Papelería"),
            "unit_id": units.get("Caja"),
            "cost": Decimal("85.00"),
            "price": Decimal("120.00"),
            "min_stock": 50,
            "target_stock": 200,
            "has_batch": False,
            "is_active": True
        }
    ]

    for prod_data in products:
        existing = db.query(Product).filter(Product.sku == prod_data["sku"]).first()
        if not existing:
            product = Product(**prod_data)
            db.add(product)
            print(f"✅ Producto creado: {prod_data['name']} ({prod_data['sku']})")
        else:
            print(f"ℹ️ Producto ya existe: {prod_data['name']} ({prod_data['sku']})")
    
    db.commit()

def main():
    print("🌱 Iniciando seed de productos...")
    db = SessionLocal()
    try:
        seed_products(db)
        print("✨ Seed de productos completado exitosamente.")
    except Exception as e:
        print(f"❌ Error durante el seed de productos: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    main()
