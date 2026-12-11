from datetime import datetime, date, time
from typing import Dict, Any, List, Optional
from config.database import get_db
from bson import ObjectId

class SchedulingConflictException(Exception):
    def __init__(self, message: str, conflicts: List[Dict[str, Any]]):
        super().__init__(message)
        self.message = message
        self.conflicts = conflicts

def parse_datetime(date_str: str, time_str: str) -> datetime:
    """Parses date string (YYYY-MM-DD) and time string (HH:MM or HH:MM:SS)."""
    clean_date = date_str.strip()
    clean_time = time_str.strip()
    if len(clean_time) == 5: # HH:MM
        clean_time += ":00"
    return datetime.strptime(f"{clean_date} {clean_time}", "%Y-%m-%d %H:%M:%S")

def times_overlap(start1: datetime, end1: datetime, start2: datetime, end2: datetime) -> bool:
    """Checks whether two intervals overlap."""
    return max(start1, start2) < min(end1, end2)

def check_venue_conflicts(
    venue: str,
    start_date: str,
    end_date: str,
    start_time: str,
    end_time: str,
    exclude_event_id: Optional[str] = None
) -> List[Dict[str, Any]]:
    """Checks if any other active event is scheduled at the same venue during overlapping times."""
    db = get_db()
    current_start = parse_datetime(start_date, start_time)
    current_end = parse_datetime(end_date, end_time)

    if current_end <= current_start:
        return [{
            "type": "invalid_time_range",
            "message": "Event ending date/time must be strictly after starting date/time."
        }]

    # Query existing events in this venue that are not cancelled or completed
    query = {
        "venue": {"$regex": f"^{venue.strip()}$", "$options": "i"},
        "status": {"$in": ["approved", "published", "ongoing", "pending_approval"]}
    }
    if exclude_event_id:
        try:
            query["_id"] = {"$ne": ObjectId(exclude_event_id)}
        except Exception:
            pass

    existing_events = list(db.events.find(query))
    conflicts = []

    for ev in existing_events:
        try:
            ev_start = parse_datetime(ev["start_date"], ev["start_time"])
            ev_end = parse_datetime(ev["end_date"], ev["end_time"])

            if times_overlap(current_start, current_end, ev_start, ev_end):
                conflicts.append({
                    "type": "venue_overlap",
                    "conflict_event_id": str(ev["_id"]),
                    "conflict_event_name": ev.get("name", "Untitled Event"),
                    "venue": venue,
                    "existing_start": f"{ev['start_date']} {ev['start_time']}",
                    "existing_end": f"{ev['end_date']} {ev['end_time']}",
                    "message": f"Venue '{venue}' is already booked for '{ev.get('name')}' from {ev['start_date']} {ev['start_time']} to {ev['end_date']} {ev['end_time']}."
                })
        except Exception:
            continue

    return conflicts

def check_staff_conflicts(
    staff_user_id: str,
    start_date: str,
    end_date: str,
    start_time: str,
    end_time: str,
    exclude_event_id: Optional[str] = None
) -> List[Dict[str, Any]]:
    """Checks if a staff member is already assigned to another event overlapping with these times."""
    db = get_db()
    current_start = parse_datetime(start_date, start_time)
    current_end = parse_datetime(end_date, end_time)

    # Find staff allocations
    allocations = list(db.staff_allocations.find({"staff_id": staff_user_id}))
    if not allocations:
        return []

    conflicts = []
    for alloc in allocations:
        ev_id_str = alloc.get("event_id")
        if exclude_event_id and ev_id_str == exclude_event_id:
            continue

        try:
            ev = db.events.find_one({"_id": ObjectId(ev_id_str)})
            if not ev or ev.get("status") in ["cancelled", "completed"]:
                continue

            ev_start = parse_datetime(ev["start_date"], ev["start_time"])
            ev_end = parse_datetime(ev["end_date"], ev["end_time"])

            if times_overlap(current_start, current_end, ev_start, ev_end):
                conflicts.append({
                    "type": "staff_schedule_clash",
                    "staff_id": staff_user_id,
                    "conflict_event_id": str(ev["_id"]),
                    "conflict_event_name": ev.get("name"),
                    "assigned_role": alloc.get("role_in_event", "Staff"),
                    "timing": f"{ev['start_date']} {ev['start_time']} - {ev['end_date']} {ev['end_time']}",
                    "message": f"Staff member is already assigned to '{ev.get('name')}' at overlapping timing ({ev['start_date']} {ev['start_time']} to {ev['end_date']} {ev['end_time']})."
                })
        except Exception:
            continue

    return conflicts

