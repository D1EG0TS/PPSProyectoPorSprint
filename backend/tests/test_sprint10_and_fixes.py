import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from app.database import Base
from app.models.inventory_refs import Category, Unit
from app.models.product import Product, ProductBatch
from app.models.movement import Movement, MovementType
from app.services.report_service import ReportService

# Setup in-memory DB for testing
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, 
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@pytest.fixture
def db():
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    yield session
    session.close()
    Base.metadata.drop_all(bind=engine)

def test_category_model_sprint10_fields(db):
    """Test Category model with Sprint 10 enhancements (icon, color, sort_order)."""
    cat = Category(
        name="Test Category",
        description="Test Desc",
        icon="folder",
        color="#FF0000",
        sort_order=5,
        is_active=True
    )
    db.add(cat)
    db.commit()
    db.refresh(cat)
    
    assert cat.icon == "folder"
    assert cat.color == "#FF0000"
    assert cat.sort_order == 5
    assert cat.is_active is True

def test_unit_model_sprint10_fields(db):
    """Test Unit model with Sprint 10 enhancements (type, is_active)."""
    unit = Unit(
        name="Kilogram",
        abbreviation="kg",
        type="weight",
        is_active=True
    )
    db.add(unit)
    db.commit()
    db.refresh(unit)
    
    assert unit.type == "weight"
    assert unit.is_active is True

def test_inventory_summary_optimized(db):
    """Test the optimized get_inventory_summary method."""
    # Setup data
    cat = Category(name="Electronics")
    unit = Unit(name="Piece", abbreviation="pc")
    db.add_all([cat, unit])
    db.commit()
    
    p1 = Product(
        sku="P1", name="Product 1", category_id=cat.id, unit_id=unit.id,
        cost=Decimal("10.00"), is_active=True
    )
    p2 = Product(
        sku="P2", name="Product 2", category_id=cat.id, unit_id=unit.id,
        cost=Decimal("20.00"), is_active=True
    )
    db.add_all([p1, p2])
    db.commit()
    
    # Add batches (Total items = 15, Total value = 10*5 + 20*10 = 250)
    b1 = ProductBatch(product_id=p1.id, batch_number="B1", quantity=5)
    b2 = ProductBatch(product_id=p2.id, batch_number="B2", quantity=10)
    db.add_all([b1, b2])
    db.commit()
    
    summary = ReportService.get_inventory_summary(db)
    
    assert summary["total_items"] == 15
    assert summary["total_value"] == 250.0
    assert summary["total_products"] == 2

from app.models.warehouse import Warehouse
from app.models.user import User, Role

def test_inventory_turnover_with_movement_count(db):
    """Test get_inventory_turnover includes movement_count and correct sorting."""
    # Setup data
    role = Role(name="admin", description="Admin", level=1)
    db.add(role)
    db.commit()
    
    user = User(email="test@test.com", password_hash="hash", full_name="Tester", role_id=role.id)
    db.add(user)
    db.commit()
    
    wh = Warehouse(code="WH1", name="Warehouse 1", created_by=user.id)
    cat1 = Category(name="Cat 1")
    cat2 = Category(name="Cat 2")
    unit = Unit(name="Unit", abbreviation="u")
    db.add_all([wh, cat1, cat2, unit])
    db.commit()
    
    p1 = Product(sku="P1", name="P1", category_id=cat1.id, unit_id=unit.id) 
    p2 = Product(sku="P2", name="P2", category_id=cat2.id, unit_id=unit.id) 
    db.add_all([p1, p2])
    db.commit()
    
    # Create OUT movements
    m1 = Movement(product_id=p1.id, warehouse_id=wh.id, quantity=-10, type=MovementType.OUT, created_at=datetime.now(timezone.utc))
    m2 = Movement(product_id=p1.id, warehouse_id=wh.id, quantity=-5, type=MovementType.OUT, created_at=datetime.now(timezone.utc))
    m3 = Movement(product_id=p2.id, warehouse_id=wh.id, quantity=-20, type=MovementType.OUT, created_at=datetime.now(timezone.utc))
    db.add_all([m1, m2, m3])
    db.commit()
    
    turnover = ReportService.get_inventory_turnover(db, period_days=7)
    
    # Should be sorted by total_out desc (Cat 2: 20, Cat 1: 15)
    assert len(turnover) == 2
    assert turnover[0]["category"] == "Cat 2"
    assert turnover[0]["total_out"] == 20
    assert turnover[0]["movement_count"] == 1
    
    assert turnover[1]["category"] == "Cat 1"
    assert turnover[1]["total_out"] == 15
    assert turnover[1]["movement_count"] == 2
