from fastapi import APIRouter, HTTPException, status, Depends, Query
from typing import List, Optional
from datetime import datetime, timezone
from bson import ObjectId
from config.database import get_db
from schemas.event_schema import (
    EventCreate, EventUpdate, EventResponse, EventStatusUpdate, EventStatus, EventCategory
)
from utils.auth_deps import get_current_user, require_coordinator_or_admin, require_super_admin
from services.scheduling_service import check_venue_conflicts
from services.notification_service import create_notification, broadcast_role_notification

router = APIRouter(prefix="/api/events", tags=["Events"])

def format_event_response(ev: dict, db=None) -> EventResponse:
    ev_id = str(ev["_id"])
    if db is None:
        db = get_db()
    
    # Calculate counts
    reg_count = db.registrations.count_documents({"event_id": ev_id, "status": "confirmed"})
    staff_count = db.staff_allocations.count_documents({"event_id": ev_id})
    max_cap = ev.get("max_capacity", 100)
    avail_seats = max(0, max_cap - reg_count)
    
    # Coordinator name lookup
    coord_name = "Not Assigned"
    if ev.get("coordinator_id"):
        try:
            coord = db.users.find_one({"_id": ObjectId(ev["coordinator_id"])})
            if coord:
                coord_name = coord.get("name", "Coordinator")
        except Exception:
            pass

    return EventResponse(
        id=ev_id,
        name=ev.get("name", ""),
        description=ev.get("description", ""),
        category=ev.get("category", EventCategory.TECHNICAL),
        banner_url=ev.get("banner_url") or "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80",
        start_date=ev.get("start_date", ""),
        end_date=ev.get("end_date", ""),
        start_time=ev.get("start_time", ""),
        end_time=ev.get("end_time", ""),
        venue=ev.get("venue", ""),
        organizer=ev.get("organizer", "University Campus"),
        coordinator_id=ev.get("coordinator_id"),
        coordinator_name=coord_name,
        registration_deadline=ev.get("registration_deadline"),
        max_capacity=max_cap,
        registered_count=reg_count,
        available_seats=avail_seats,
        estimated_budget=float(ev.get("estimated_budget", 0.0)),
        actual_expenses=float(ev.get("actual_expenses", 0.0)),
        requirements=ev.get("requirements", []),
        tags=ev.get("tags", []),
        attachments=ev.get("attachments", []),
        status=ev.get("status", EventStatus.DRAFT),
        assigned_staff_count=staff_count,
        created_at=ev.get("created_at"),
        updated_at=ev.get("updated_at")
    )

@router.get("", response_model=List[EventResponse])
def list_events(
    category: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    from_date: Optional[str] = None,
    to_date: Optional[str] = None,
    coordinator_id: Optional[str] = None,
    sort_by: Optional[str] = "start_date",
    order: Optional[int] = 1,
    limit: int = Query(default=100, le=200),
    skip: int = 0
):
    db = get_db()
    query = {}

    if category and category != "all":
        query["category"] = category
    if status and status != "all":
        query["status"] = status
    if coordinator_id:
        query["coordinator_id"] = coordinator_id
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"venue": {"$regex": search, "$options": "i"}},
            {"organizer": {"$regex": search, "$options": "i"}},
            {"tags": {"$in": [search]}}
        ]
    if from_date:
        query["start_date"] = {"$gte": from_date}
    if to_date:
        query.setdefault("start_date", {})["$lte"] = to_date

    events_cursor = db.events.find(query).sort(sort_by, order).skip(skip).limit(limit)
    return [format_event_response(ev, db) for ev in events_cursor]

@router.get("/published", response_model=List[EventResponse])
def list_public_events(
    category: Optional[str] = None,
    search: Optional[str] = None,
    limit: int = 50
):
    """Public endpoint for landing page & students: only shows published / ongoing events."""
    db = get_db()
    query = {"status": {"$in": ["published", "ongoing"]}}
    if category and category != "all":
        query["category"] = category
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"venue": {"$regex": search, "$options": "i"}},
            {"tags": {"$in": [search]}}
        ]
    events_cursor = db.events.find(query).sort("start_date", 1).limit(limit)
    return [format_event_response(ev, db) for ev in events_cursor]

@router.get("/{event_id}", response_model=EventResponse)
def get_event(event_id: str):
    db = get_db()
    try:
        ev = db.events.find_one({"_id": ObjectId(event_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid event ID")
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")
    return format_event_response(ev, db)

@router.post("", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
def create_event(data: EventCreate, current_user: dict = Depends(require_coordinator_or_admin)):
    db = get_db()

    # Check venue scheduling conflicts
    conflicts = check_venue_conflicts(
        venue=data.venue,
        start_date=data.start_date,
        end_date=data.end_date,
        start_time=data.start_time,
        end_time=data.end_time
    )
    if conflicts:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "message": "Scheduling conflict detected for the selected venue and time.",
                "conflicts": conflicts
            }
        )

    # Super Admin auto-approves or can publish; coordinators default to draft or pending approval
    initial_status = data.status.value
    if current_user["role"] == "coordinator" and initial_status in ["approved", "published"]:
        initial_status = "pending_approval"

    coordinator_id = data.coordinator_id or current_user["id"]

    ev_doc = data.model_dump()
    ev_doc["status"] = initial_status
    ev_doc["coordinator_id"] = coordinator_id
    ev_doc["actual_expenses"] = 0.0
    ev_doc["created_by"] = current_user["id"]
    ev_doc["created_at"] = datetime.now(timezone.utc)
    ev_doc["updated_at"] = datetime.now(timezone.utc)

    result = db.events.insert_one(ev_doc)
    ev_doc["_id"] = result.inserted_id

    # If pending approval, notify admins
    if initial_status == "pending_approval":
        broadcast_role_notification(
            role="super_admin",
            title="New Event Awaiting Approval",
            message=f"Event '{data.name}' submitted by {current_user['name']} needs your approval.",
            type="warning",
            link=f"/admin/events/{str(result.inserted_id)}"
        )

    return format_event_response(ev_doc, db)

@router.put("/{event_id}", response_model=EventResponse)
def update_event(event_id: str, data: EventUpdate, current_user: dict = Depends(require_coordinator_or_admin)):
    db = get_db()
    try:
        ev = db.events.find_one({"_id": ObjectId(event_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid event ID")
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")

    # If timing or venue updated, re-validate venue conflict
    new_venue = data.venue or ev["venue"]
    new_start_date = data.start_date or ev["start_date"]
    new_end_date = data.end_date or ev["end_date"]
    new_start_time = data.start_time or ev["start_time"]
    new_end_time = data.end_time or ev["end_time"]

    if (data.venue or data.start_date or data.end_date or data.start_time or data.end_time):
        conflicts = check_venue_conflicts(
            venue=new_venue,
            start_date=new_start_date,
            end_date=new_end_date,
            start_time=new_start_time,
            end_time=new_end_time,
            exclude_event_id=event_id
        )
        if conflicts:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "message": "Scheduling conflict detected for the selected venue and time.",
                    "conflicts": conflicts
                }
            )

    update_dict = {k: v for k, v in data.model_dump().items() if v is not None}
    update_dict["updated_at"] = datetime.now(timezone.utc)

    db.events.update_one({"_id": ObjectId(event_id)}, {"$set": update_dict})
    updated_ev = db.events.find_one({"_id": ObjectId(event_id)})
    return format_event_response(updated_ev, db)

@router.patch("/{event_id}/status", response_model=EventResponse)
def update_event_status(
    event_id: str,
    status_data: EventStatusUpdate,
    current_user: dict = Depends(require_coordinator_or_admin)
):
    db = get_db()
    try:
        ev = db.events.find_one({"_id": ObjectId(event_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid event ID")
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")

    # Only Super Admin can approve or reject
    if status_data.status in [EventStatus.APPROVED, EventStatus.CANCELLED] and current_user["role"] == "coordinator":
        if status_data.status == EventStatus.APPROVED:
            raise HTTPException(status_code=403, detail="Only Super Admins can officially approve events.")

    db.events.update_one(
        {"_id": ObjectId(event_id)},
        {"$set": {
            "status": status_data.status.value,
            "rejection_reason": status_data.rejection_reason,
            "updated_at": datetime.now(timezone.utc)
        }}
    )

    # Notify coordinator
    if ev.get("coordinator_id"):
        create_notification(
            user_id=ev["coordinator_id"],
            title=f"Event Status Update: {ev['name']}",
            message=f"Event status was changed to '{status_data.status.value.replace('_', ' ').title()}'.",
            type="info",
            link=f"/coordinator/events"
        )

    updated_ev = db.events.find_one({"_id": ObjectId(event_id)})
    return format_event_response(updated_ev, db)

@router.post("/{event_id}/duplicate", response_model=EventResponse)
def duplicate_event(event_id: str, current_user: dict = Depends(require_coordinator_or_admin)):
    db = get_db()
    try:
        ev = db.events.find_one({"_id": ObjectId(event_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid event ID")
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")

    new_ev = ev.copy()
    del new_ev["_id"]
    new_ev["name"] = f"Copy of {ev['name']}"
    new_ev["status"] = "draft"
    new_ev["created_by"] = current_user["id"]
    new_ev["created_at"] = datetime.now(timezone.utc)
    new_ev["updated_at"] = datetime.now(timezone.utc)

    result = db.events.insert_one(new_ev)
    new_ev["_id"] = result.inserted_id
    return format_event_response(new_ev, db)

@router.delete("/{event_id}")
def delete_event(event_id: str, current_user: dict = Depends(require_coordinator_or_admin)):
    db = get_db()
    try:
        ev = db.events.find_one({"_id": ObjectId(event_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid event ID")
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")

    # Cascade delete related records
    db.events.delete_one({"_id": ObjectId(event_id)})
    db.registrations.delete_many({"event_id": event_id})
    db.staff_allocations.delete_many({"event_id": event_id})
    db.tasks.delete_many({"event_id": event_id})
    db.expenses.delete_many({"event_id": event_id})
    db.attendance.delete_many({"event_id": event_id})
    db.feedback.delete_many({"event_id": event_id})
    db.announcements.delete_many({"event_id": event_id})

    return {"message": "Event and associated records deleted successfully."}

