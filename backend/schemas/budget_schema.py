from pydantic import BaseModel, Field
from typing import Optional, List, Dict
from datetime import datetime, date

class ExpenseCreate(BaseModel):
    event_id: str
    title: str = Field(..., min_length=2, max_length=150)
    category: str = "Logistics" # Logistics, Marketing, Catering, Equipment, Prizes, Honorarium, Miscellaneous
    description: Optional[str] = ""
    amount: float = Field(..., gt=0)
    expense_date: str # YYYY-MM-DD
    receipt_url: Optional[str] = None
    status: str = "approved"

class ExpenseUpdate(BaseModel):
    title: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    amount: Optional[float] = None
    expense_date: Optional[str] = None
    status: Optional[str] = None

class ExpenseResponse(BaseModel):
    id: str
    event_id: str
    event_name: Optional[str] = None
    title: str
    category: str
    description: Optional[str] = None
    amount: float
    expense_date: str
    receipt_url: Optional[str] = None
    status: str
    created_at: Optional[datetime] = None

class BudgetCategoryStat(BaseModel):
    category: str
    allocated: float
    spent: float
    percentage: float

class EventBudgetSummaryResponse(BaseModel):
    event_id: str
    event_name: str
    estimated_budget: float
    actual_expenses: float
    remaining_budget: float
    utilization_percentage: float
    expenses: List[ExpenseResponse] = []
    category_breakdown: List[BudgetCategoryStat] = []

