from typing import List, Optional
from pydantic import BaseModel, ConfigDict

class ConditionBase(BaseModel):
    name: str
    description: Optional[str] = None

class ConditionCreate(ConditionBase):
    pass

class ConditionUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None

class Condition(ConditionBase):
    id: int
    is_active: bool = True
    model_config = ConfigDict(from_attributes=True)


class CategoryBase(BaseModel):
    name: str
    description: Optional[str] = None
    parent_id: Optional[int] = None
    icon: Optional[str] = None
    color: Optional[str] = None
    is_active: bool = True
    sort_order: int = 0

class CategoryCreate(CategoryBase):
    pass

class CategoryUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    parent_id: Optional[int] = None
    icon: Optional[str] = None
    color: Optional[str] = None
    is_active: Optional[bool] = None
    sort_order: Optional[int] = None

class Category(CategoryBase):
    id: int
    subcategories: List['Category'] = []
    model_config = ConfigDict(from_attributes=True)

class UnitBase(BaseModel):
    name: str
    abbreviation: str
    type: str = "count"
    is_active: bool = True

class UnitCreate(UnitBase):
    pass

class UnitUpdate(BaseModel):
    name: Optional[str] = None
    abbreviation: Optional[str] = None
    type: Optional[str] = None
    is_active: Optional[bool] = None

class Unit(UnitBase):
    id: int
    model_config = ConfigDict(from_attributes=True)
