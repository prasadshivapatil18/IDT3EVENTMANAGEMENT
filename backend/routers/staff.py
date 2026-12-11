from fastapi import APIRouter, HTTPException, status, Depends, Query
from typing import List, Optional
from datetime import datetime, timezone
from bson import ObjectId
from config.database import get_db
from schemas.staff_schema import (
    StaffProfileCreate, StaffProfileUpdate, StaffProfileResponse,
    StaffAllocationRequest, StaffAllocationItem,
    StaffRecommendationRequest, StaffRecommendationResult
)
from utils.auth_deps import get_current_user, require_coordinator_or_admin, require_staff_or_above
from services.allocation_service import recommend_staff_for_event, calculate_workload_metrics
from services.scheduling_service import check_staff_conflicts
from services.notification_service import create_notification

router = APIRouter(prefix="/api/staff", tags=["Staff Management"])

def format_staff_response(user: dict, db=None) -> StaffProfileResponse:
    if db is None:
        db = get_db()
    user_id_str = str(user["_id"])
    profile = db.staff_profiles.find_one({"user_id": user_id_str}) or {}

    # Get allocations
    allocations = list(db.staff_allocations.find({"staff_id": user_id_str}))
    assigned_event_items = []
    for alloc in allocations:
        ev = db.events.find_one({"_id": ObjectId(alloc["event_id"])})
        ev_name = ev.get("name", "Event") if ev else "Event"
        assigned_event_items.append(StaffAllocationItem(
            id=str(alloc["_id"]),
            event_id=alloc["event_id"],
            event_name=ev_name,
            role_in_event=alloc.get("role_in_event", "Staff"),
            assigned_at=alloc.get("assigned_at", datetime.now(timezone.utc)),
            notes=alloc.get("notes")
        ))

    metrics = calculate_workload_metrics(user_id_str)

    return StaffProfileResponse(
        id=str(profile.get("_id", user["_id"])),
        user_id=user_id_str,
        name=user.get("name", ""),
        email=user.get("email", ""),
        phone=user.get("phone"),
        staff_id_number=user.get("student_or_staff_id"),
        department=user.get("department") or profile.get("department", "Operations"),
        designation=profile.get("designation", "Staff Member"),
        skills=profile.get("skills", ["Event Operations"]),
        areas_of_expertise=profile.get("areas_of_expertise", []),
        availability_status=profile.get("availability_status", "available"),
        avatar=user.get("avatar") or f"https://api.dicebear.com/7.x/avataaars/svg?seed={user.get('name')}",
        assigned_events=assigned_event_items,
        assigned_events_count=len(assigned_event_items),
        assigned_tasks_count=metrics["total_tasks"],
        completed_tasks_count=metrics["completed_tasks"],
        pending_tasks_count=metrics["pending_tasks"],
        workload_score=metrics["workload_score"],
        workload_status=metrics["workload_status"]
    )

@router.get("", response_model=List[StaffProfileResponse])
def list_staff(
    department: Optional[str] = None,
    skill: Optional[str] = None,
    search: Optional[str] = None,
    availability: Optional[str] = None
):
    db = get_db()
    query = {"role": "staff", "is_active": True}

    if department and department != "all":
        query["department"] = {"$regex": department, "$options": "i"}
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"email": {"$regex": search, "$options": "i"}},
            {"student_or_staff_id": {"$regex": search, "$options": "i"}}
        ]

    users = list(db.users.find(query))
    result = []
    for u in users:
        formatted = format_staff_response(u, db)
        if skill and skill.lower() not in [s.lower() for s in formatted.skills]:
            continue
        if availability and availability != "all" and formatted.availability_status != availability:
            continue
        result.append(formatted)
    return result

@router.get("/{user_id}", response_model=StaffProfileResponse)
def get_staff_detail(user_id: str):
    db = get_db()
    try:
        user = db.users.find_one({"_id": ObjectId(user_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid staff ID")
    if not user:
        raise HTTPException(status_code=404, detail="Staff member not found")
    return format_staff_response(user, db)

@router.post("/recommend", response_model=List[StaffRecommendationResult])
def recommend_staff(
    req: StaffRecommendationRequest,
    current_user: dict = Depends(require_coordinator_or_admin)
):
    """
    Intelligent recommendation endpoint that runs the Python scoring algorithm
    matching staff skills, department, workload, and schedule clashing.
    """
    results = recommend_staff_for_event(
        event_id=req.event_id,
        required_skills=req.required_skills,
        preferred_department=req.preferred_department,
        limit=req.number_needed
    )
    return results

@router.post("/allocate")
def allocate_staff(
    data: StaffAllocationRequest,
    current_user: dict = Depends(require_coordinator_or_admin)
):
    db = get_db()
    # Check event
    try:
        ev = db.events.find_one({"_id": ObjectId(data.event_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid event ID")
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")

    # Check staff
    try:
        staff_user = db.users.find_one({"_id": ObjectId(data.staff_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid staff ID")
    if not staff_user:
        raise HTTPException(status_code=404, detail="Staff user not found")

    # Check if already allocated
    existing = db.staff_allocations.find_one({"event_id": data.event_id, "staff_id": data.staff_id})
    if existing:
        raise HTTPException(status_code=400, detail="Staff member is already allocated to this event.")

    # Check timing conflict
    conflicts = check_staff_conflicts(
        staff_user_id=data.staff_id,
        start_date=ev["start_date"],
        end_date=ev["end_date"],
        start_time=ev["start_time"],
        end_time=ev["end_time"],
        exclude_event_id=data.event_id
    )
    if conflicts:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "message": "Staff schedule conflict detected.",
                "conflicts": conflicts
            }
        )

    alloc_doc = {
        "event_id": data.event_id,
        "staff_id": data.staff_id,
        "role_in_event": data.role_in_event,
        "notes": data.notes,
        "assigned_by": current_user["id"],
        "assigned_at": datetime.now(timezone.utc)
    }
    result = db.staff_allocations.insert_one(alloc_doc)

    # Notify staff member
    create_notification(
        user_id=data.staff_id,
        title=f"New Responsibility Assigned: {ev['name']}",
        message=f"You have been assigned as '{data.role_in_event}' for '{ev['name']}' ({ev['start_date']}).",
        type="info",
        link="/staff/timetable"
    )

    return {"message": "Staff member allocated successfully.", "allocation_id": str(result.inserted_id)}

@router.delete("/allocate/{allocation_id}")
def remove_allocation(allocation_id: str, current_user: dict = Depends(require_coordinator_or_admin)):
    db = get_db()
    try:
        result = db.staff_allocations.delete_one({"_id": ObjectId(allocation_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid allocation ID")
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Allocation not found")
    return {"message": "Staff allocation removed successfully."}

@router.get("/my/timetable")
def get_personal_timetable(current_user: dict = Depends(require_staff_or_above)):
    """Personalized timetable for the currently logged in staff member."""
    db = get_db()
    user_id = current_user["id"]

    allocations = list(db.staff_allocations.find({"staff_id": user_id}))
    timetable_events = []
    for alloc in allocations:
        try:
            ev = db.events.find_one({"_id": ObjectId(alloc["event_id"])})
            if ev and ev.get("status") not in ["cancelled"]:
                timetable_events.append({
                    "id": str(ev["_id"]),
                    "allocation_id": str(alloc["_id"]),
                    "title": ev.get("name"),
                    "start": f"{ev.get('start_date')}T{ev.get('start_time')}",
                    "end": f"{ev.get('end_date')}T{ev.get('end_time')}",
                    "venue": ev.get("venue"),
                    "role_in_event": alloc.get("role_in_event"),
                    "notes": alloc.get("notes"),
                    "category": ev.get("category"),
                    "status": ev.get("status")
                })
        except Exception:
            pass

    # Tasks assigned to this staff
    tasks = list(db.tasks.find({"assigned_to": user_id}))
    task_items = []
    for t in tasks:
        ev = db.events.find_one({"_id": ObjectId(t["event_id"])}) if t.get("event_id") else None
        task_items.append({
            "id": str(t["_id"]),
            "title": t.get("title"),
            "event_name": ev.get("name") if ev else "General",
            "deadline": t.get("deadline"),
            "priority": t.get("priority"),
            "status": t.get("status"),
            "completion_percentage": t.get("completion_percentage", 0)
        })

    return {
        "staff_name": current_user["name"],
        "assigned_events": timetable_events,
        "assigned_tasks": task_items,
        "workload": calculate_workload_metrics(user_id)
    }

