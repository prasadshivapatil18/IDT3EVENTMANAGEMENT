from fastapi import APIRouter, HTTPException, status, Depends
from typing import List, Optional
from datetime import datetime, timezone
from bson import ObjectId
from config.database import get_db
from schemas.budget_schema import (
    ExpenseCreate, ExpenseUpdate, ExpenseResponse,
    EventBudgetSummaryResponse, BudgetCategoryStat
)
from utils.auth_deps import require_coordinator_or_admin

router = APIRouter(prefix="/api/budget", tags=["Budget Management"])

def format_expense_response(exp: dict, db=None) -> ExpenseResponse:
    if db is None:
        db = get_db()
    ev = db.events.find_one({"_id": ObjectId(exp["event_id"])}) if exp.get("event_id") else None
    return ExpenseResponse(
        id=str(exp["_id"]),
        event_id=exp.get("event_id", ""),
        event_name=ev.get("name") if ev else None,
        title=exp.get("title", ""),
        category=exp.get("category", "Logistics"),
        description=exp.get("description"),
        amount=float(exp.get("amount", 0.0)),
        expense_date=exp.get("expense_date", ""),
        receipt_url=exp.get("receipt_url"),
        status=exp.get("status", "approved"),
        created_at=exp.get("created_at")
    )

@router.get("/event/{event_id}", response_model=EventBudgetSummaryResponse)
def get_event_budget_summary(event_id: str, current_user: dict = Depends(require_coordinator_or_admin)):
    db = get_db()
    try:
        ev = db.events.find_one({"_id": ObjectId(event_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid event ID")
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")

    expenses = list(db.expenses.find({"event_id": event_id}))
    total_spent = sum(float(e.get("amount", 0.0)) for e in expenses)
    est_budget = float(ev.get("estimated_budget", 0.0))
    remaining = max(0.0, est_budget - total_spent)
    utilization_pct = round((total_spent / est_budget * 100), 1) if est_budget > 0 else 0.0

    # Update event record with actual_expenses
    db.events.update_one({"_id": ObjectId(event_id)}, {"$set": {"actual_expenses": total_spent}})

    # Category breakdown
    category_totals = {}
    for e in expenses:
        cat = e.get("category", "Miscellaneous")
        category_totals[cat] = category_totals.get(cat, 0.0) + float(e.get("amount", 0.0))

    cat_breakdown = []
    for cat, spent in category_totals.items():
        cat_pct = round((spent / total_spent * 100), 1) if total_spent > 0 else 0.0
        cat_breakdown.append(BudgetCategoryStat(
            category=cat,
            allocated=round(spent * 1.2, 2), # estimated category buffer
            spent=spent,
            percentage=cat_pct
        ))

    return EventBudgetSummaryResponse(
        event_id=event_id,
        event_name=ev.get("name", "Event"),
        estimated_budget=est_budget,
        actual_expenses=total_spent,
        remaining_budget=remaining,
        utilization_percentage=utilization_pct,
        expenses=[format_expense_response(e, db) for e in expenses],
        category_breakdown=cat_breakdown
    )

@router.post("/expenses", response_model=ExpenseResponse, status_code=status.HTTP_201_CREATED)
def add_expense(data: ExpenseCreate, current_user: dict = Depends(require_coordinator_or_admin)):
    db = get_db()
    try:
        ev = db.events.find_one({"_id": ObjectId(data.event_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid event ID")
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")

    exp_doc = data.model_dump()
    exp_doc["created_by"] = current_user["id"]
    exp_doc["created_at"] = datetime.now(timezone.utc)

    result = db.expenses.insert_one(exp_doc)
    exp_doc["_id"] = result.inserted_id

    # Recalculate event actual expenses
    all_expenses = list(db.expenses.find({"event_id": data.event_id}))
    total_spent = sum(float(e.get("amount", 0.0)) for e in all_expenses)
    db.events.update_one({"_id": ObjectId(data.event_id)}, {"$set": {"actual_expenses": total_spent}})

    return format_expense_response(exp_doc, db)

@router.delete("/expenses/{expense_id}")
def delete_expense(expense_id: str, current_user: dict = Depends(require_coordinator_or_admin)):
    db = get_db()
    try:
        exp = db.expenses.find_one({"_id": ObjectId(expense_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid expense ID")
    if not exp:
        raise HTTPException(status_code=404, detail="Expense not found")

    event_id = exp.get("event_id")
    db.expenses.delete_one({"_id": ObjectId(expense_id)})

    # Recalculate event actual expenses
    if event_id:
        all_expenses = list(db.expenses.find({"event_id": event_id}))
        total_spent = sum(float(e.get("amount", 0.0)) for e in all_expenses)
        db.events.update_one({"_id": ObjectId(event_id)}, {"$set": {"actual_expenses": total_spent}})

    return {"message": "Expense record removed successfully."}

