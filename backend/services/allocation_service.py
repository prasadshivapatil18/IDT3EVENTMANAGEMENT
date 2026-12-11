from typing import List, Dict, Any, Optional
from config.database import get_db
from bson import ObjectId
from services.scheduling_service import check_staff_conflicts

def calculate_workload_metrics(staff_user_id: str) -> Dict[str, Any]:
    """Calculates active assignments, tasks, and workload score for a staff member."""
    db = get_db()
    
    # Active event allocations
    allocations = list(db.staff_allocations.find({"staff_id": staff_user_id}))
    active_events_count = 0
    for alloc in allocations:
        try:
            ev = db.events.find_one({"_id": ObjectId(alloc["event_id"])})
            if ev and ev.get("status") in ["approved", "published", "ongoing"]:
                active_events_count += 1
        except Exception:
            pass

    # Tasks assigned
    tasks = list(db.tasks.find({"assigned_to": staff_user_id}))
    total_tasks = len(tasks)
    pending_tasks = sum(1 for t in tasks if t.get("status") != "completed")
    completed_tasks = total_tasks - pending_tasks

    # Workload score (0 - 100)
    # Weight: 15 pts per active event, 8 pts per pending task
    raw_score = (active_events_count * 15) + (pending_tasks * 8)
    workload_score = min(100.0, float(raw_score))

    if workload_score < 30:
        status = "Light"
    elif workload_score < 70:
        status = "Normal"
    elif workload_score < 85:
        status = "Heavy"
    else:
        status = "Overburdened"

    return {
        "active_events_count": active_events_count,
        "total_tasks": total_tasks,
        "pending_tasks": pending_tasks,
        "completed_tasks": completed_tasks,
        "workload_score": round(workload_score, 1),
        "workload_status": status
    }

def recommend_staff_for_event(
    event_id: str,
    required_skills: List[str] = [],
    preferred_department: Optional[str] = None,
    limit: int = 5
) -> List[Dict[str, Any]]:
    """
    Intelligent Python-based recommendation algorithm that ranks available staff
    based on skill overlap, department alignment, availability status, and workload balance.
    """
    db = get_db()
    event = db.events.find_one({"_id": ObjectId(event_id)})
    if not event:
        return []

    ev_start_date = event["start_date"]
    ev_end_date = event["end_date"]
    ev_start_time = event["start_time"]
    ev_end_time = event["end_time"]

    # Retrieve all users with role 'staff'
    staff_users = list(db.users.find({"role": "staff", "is_active": True}))
    recommendations = []

    req_skills_lower = [s.strip().lower() for s in required_skills if s.strip()]

    for user in staff_users:
        user_id_str = str(user["_id"])

        # Fetch profile
        profile = db.staff_profiles.find_one({"user_id": user_id_str}) or {}
        staff_skills = profile.get("skills", [])
        staff_skills_lower = [s.strip().lower() for s in staff_skills]
        staff_dept = (user.get("department") or profile.get("department") or "").strip()
        availability = profile.get("availability_status", "available").lower()

        # 1. Skill Matching Score (up to 45 pts)
        matched_skills = [s for s in staff_skills if s.strip().lower() in req_skills_lower]
        if req_skills_lower:
            skill_ratio = len(matched_skills) / len(req_skills_lower)
            skill_score = skill_ratio * 45.0
        else:
            skill_score = 30.0 # base if no specific skills specified

        # 2. Department Alignment (up to 25 pts)
        dept_match = False
        if preferred_department and preferred_department.lower() in staff_dept.lower():
            dept_score = 25.0
            dept_match = True
        elif not preferred_department:
            dept_score = 20.0
        else:
            dept_score = 8.0

        # 3. Workload Balance Score (up to 30 pts)
        metrics = calculate_workload_metrics(user_id_str)
        workload = metrics["workload_score"]
        # Invert workload: less busy staff get higher score
        workload_score_component = max(0.0, (100.0 - workload) * 0.3)

        # 4. Availability penalty
        avail_penalty = 0.0
        if availability == "busy":
            avail_penalty = 20.0
        elif availability == "on_leave":
            avail_penalty = 60.0

        # Calculate final match score
        total_score = max(0.0, min(100.0, (skill_score + dept_score + workload_score_component) - avail_penalty))

        # Check schedule clash
        conflicts = check_staff_conflicts(
            staff_user_id=user_id_str,
            start_date=ev_start_date,
            end_date=ev_end_date,
            start_time=ev_start_time,
            end_time=ev_end_time,
            exclude_event_id=event_id
        )
        has_conflict = len(conflicts) > 0
        conflict_msg = conflicts[0]["message"] if has_conflict else None

        # If has conflict, heavily reduce score and set warning
        if has_conflict:
            total_score = max(5.0, total_score - 40.0)

        recommendations.append({
            "staff_id": user_id_str,
            "user_id": user_id_str,
            "name": user.get("name", "Staff Member"),
            "email": user.get("email"),
            "department": staff_dept,
            "designation": profile.get("designation", "Staff Member"),
            "skills": staff_skills,
            "match_score": round(total_score, 1),
            "skills_matched": matched_skills,
            "department_match": dept_match,
            "current_workload_score": metrics["workload_score"],
            "workload_status": metrics["workload_status"],
            "has_conflict": has_conflict,
            "conflict_reason": conflict_msg
        })

    # Sort descending by match_score
    recommendations.sort(key=lambda x: (not x["has_conflict"], x["match_score"]), reverse=True)
    return recommendations[:limit]

