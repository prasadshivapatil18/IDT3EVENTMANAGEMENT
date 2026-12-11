from fastapi import APIRouter, HTTPException, status, Depends
from typing import List, Optional
from pydantic import BaseModel
from bson import ObjectId
from config.database import get_db
from utils.auth_deps import get_current_user
from services.scheduling_service import check_venue_conflicts, check_staff_conflicts

router = APIRouter(prefix="/api/scheduling", tags=["Scheduling & Calendar"])

class ConflictCheckRequest(BaseModel):
    venue: Optional[str] = None
    staff_id: Optional[str] = None
    start_date: str # YYYY-MM-DD
    end_date: str # YYYY-MM-DD
    start_time: str # HH:MM
    end_time: str # HH:MM
    exclude_event_id: Optional[str] = None

@router.get("/calendar-events")
def get_calendar_events(
    venue: Optional[str] = None,
    category: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """
    Returns events formatted specifically for FullCalendar integration.
    """
    db = get_db()
    query = {"status": {"$ne": "cancelled"}}
    if venue and venue != "all":
        query["venue"] = venue
    if category and category != "all":
        query["category"] = category

    events = list(db.events.find(query))
    calendar_items = []

    # Color mapping for event categories
    category_colors = {
        "technical": {"bg": "#4f46e5", "border": "#4338ca"},
        "hackathon": {"bg": "#7c3aed", "border": "#6d28d9"},
        "workshop": {"bg": "#0284c7", "border": "#0369a1"},
        "cultural": {"bg": "#ec4899", "border": "#db2777"},
        "sports": {"bg": "#10b981", "border": "#059669"},
        "academic": {"bg": "#f59e0b", "border": "#d97706"},
        "conference": {"bg": "#6366f1", "border": "#4f46e5"},
        "seminar": {"bg": "#06b6d4", "border": "#0891b2"},
        "other": {"bg": "#64748b", "border": "#475569"}
    }

    for ev in events:
        cat = ev.get("category", "other").lower()
        colors = category_colors.get(cat, category_colors["other"])
        
        start_time = ev.get("start_time", "09:00")
        end_time = ev.get("end_time", "17:00")
        start_iso = f"{ev.get('start_date')}T{start_time}"
        end_iso = f"{ev.get('end_date')}T{end_time}"

        calendar_items.append({
            "id": str(ev["_id"]),
            "title": ev.get("name"),
            "start": start_iso,
            "end": end_iso,
            "backgroundColor": colors["bg"],
            "borderColor": colors["border"],
            "textColor": "#ffffff",
            "extendedProps": {
                "venue": ev.get("venue"),
                "category": ev.get("category"),
                "status": ev.get("status"),
                "max_capacity": ev.get("max_capacity"),
                "organizer": ev.get("organizer"),
                "description": ev.get("description", "")[:120]
            }
        })

    return calendar_items

@router.post("/check-conflict")
def check_conflict(data: ConflictCheckRequest, current_user: dict = Depends(get_current_user)):
    """
    Validates proposed schedule times for venue or staff conflicts.
    """
    venue_conflicts = []
    staff_conflicts = []

    if data.venue:
        venue_conflicts = check_venue_conflicts(
            venue=data.venue,
            start_date=data.start_date,
            end_date=data.end_date,
            start_time=data.start_time,
            end_time=data.end_time,
            exclude_event_id=data.exclude_event_id
        )

    if data.staff_id:
        staff_conflicts = check_staff_conflicts(
            staff_user_id=data.staff_id,
            start_date=data.start_date,
            end_date=data.end_date,
            start_time=data.start_time,
            end_time=data.end_time,
            exclude_event_id=data.exclude_event_id
        )

    has_conflict = len(venue_conflicts) > 0 or len(staff_conflicts) > 0
    return {
        "has_conflict": has_conflict,
        "venue_conflicts": venue_conflicts,
        "staff_conflicts": staff_conflicts,
        "message": "Scheduling conflicts found!" if has_conflict else "No conflicts detected. Timing and venue are available."
    }

