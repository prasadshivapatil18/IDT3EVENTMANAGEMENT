from fastapi import APIRouter, HTTPException, status, Depends, Query
from typing import List, Optional
from datetime import datetime, timezone, date
from bson import ObjectId
from config.database import get_db
from schemas.task_schema import (
    TaskCreate, TaskUpdate, TaskStatusUpdate, TaskResponse, TaskStatus, TaskPriority
)
from utils.auth_deps import get_current_user, require_staff_or_above, require_coordinator_or_admin
from services.notification_service import create_notification

router = APIRouter(prefix="/api/tasks", tags=["Tasks"])

def format_task_response(t: dict, db=None) -> TaskResponse:
    if db is None:
        db = get_db()
    task_id = str(t["_id"])
    
    # Event name
    event_name = "General Task"
    if t.get("event_id"):
        try:
            ev = db.events.find_one({"_id": ObjectId(t["event_id"])})
            if ev:
                event_name = ev.get("name", "General Task")
        except Exception:
            pass

    # Staff name
    assigned_name = "Unassigned"
    assigned_avatar = None
    if t.get("assigned_to"):
        try:
            u = db.users.find_one({"_id": ObjectId(t["assigned_to"])})
            if u:
                assigned_name = u.get("name", "Staff")
                assigned_avatar = u.get("avatar")
        except Exception:
            pass

    # Check overdue
    is_overdue = False
    deadline_str = t.get("deadline", "")
    if deadline_str and t.get("status") != TaskStatus.COMPLETED:
        try:
            deadline_date = datetime.strptime(deadline_str, "%Y-%m-%d").date()
            if deadline_date < datetime.now().date():
                is_overdue = True
        except Exception:
            pass

    return TaskResponse(
        id=task_id,
        title=t.get("title", ""),
        description=t.get("description", ""),
        event_id=t.get("event_id", ""),
        event_name=event_name,
        assigned_to=t.get("assigned_to", ""),
        assigned_to_name=assigned_name,
        assigned_to_avatar=assigned_avatar,
        priority=t.get("priority", TaskPriority.MEDIUM),
        start_date=t.get("start_date"),
        deadline=t.get("deadline", ""),
        status=t.get("status", TaskStatus.TODO),
        completion_percentage=t.get("completion_percentage", 0),
        attachments=t.get("attachments", []),
        is_overdue=is_overdue,
        created_at=t.get("created_at"),
        updated_at=t.get("updated_at")
    )

@router.get("", response_model=List[TaskResponse])
def list_tasks(
    event_id: Optional[str] = None,
    assigned_to: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    current_user: dict = Depends(require_staff_or_above)
):
    db = get_db()
    query = {}
    
    # If staff, can view all tasks if requested or restricted to their tasks if preferred
    if current_user["role"] == "staff" and not assigned_to:
        # Default staff view to their assigned tasks
        query["assigned_to"] = current_user["id"]
    elif assigned_to and assigned_to != "all":
        query["assigned_to"] = assigned_to

    if event_id and event_id != "all":
        query["event_id"] = event_id
    if status and status != "all":
        query["status"] = status
    if priority and priority != "all":
        query["priority"] = priority

    tasks = list(db.tasks.find(query).sort("deadline", 1))
    return [format_task_response(t, db) for t in tasks]

@router.post("", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
def create_task(data: TaskCreate, current_user: dict = Depends(require_coordinator_or_admin)):
    db = get_db()
    task_doc = data.model_dump()
    task_doc["created_by"] = current_user["id"]
    task_doc["created_at"] = datetime.now(timezone.utc)
    task_doc["updated_at"] = datetime.now(timezone.utc)

    result = db.tasks.insert_one(task_doc)
    task_doc["_id"] = result.inserted_id

    # Notify assigned staff member
    if data.assigned_to:
        create_notification(
            user_id=data.assigned_to,
            title="New Task Assigned",
            message=f"You have been assigned the task: '{data.title}' (Deadline: {data.deadline}).",
            type="info",
            link="/staff/tasks"
        )

    return format_task_response(task_doc, db)

@router.put("/{task_id}", response_model=TaskResponse)
def update_task(task_id: str, data: TaskUpdate, current_user: dict = Depends(require_staff_or_above)):
    db = get_db()
    try:
        task = db.tasks.find_one({"_id": ObjectId(task_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid task ID")
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    # Staff can only update their own tasks
    if current_user["role"] == "staff" and task.get("assigned_to") != current_user["id"]:
        raise HTTPException(status_code=403, detail="You can only update tasks assigned to you.")

    update_dict = {k: v for k, v in data.model_dump().items() if v is not None}
    update_dict["updated_at"] = datetime.now(timezone.utc)

    # Auto-adjust completion percentage if completed
    if update_dict.get("status") == TaskStatus.COMPLETED and "completion_percentage" not in update_dict:
        update_dict["completion_percentage"] = 100

    db.tasks.update_one({"_id": ObjectId(task_id)}, {"$set": update_dict})
    updated_task = db.tasks.find_one({"_id": ObjectId(task_id)})
    return format_task_response(updated_task, db)

@router.patch("/{task_id}/status", response_model=TaskResponse)
def update_task_status(task_id: str, data: TaskStatusUpdate, current_user: dict = Depends(require_staff_or_above)):
    db = get_db()
    try:
        task = db.tasks.find_one({"_id": ObjectId(task_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid task ID")
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    # Determine percentage
    pct = data.completion_percentage
    if pct is None:
        if data.status == TaskStatus.COMPLETED:
            pct = 100
        elif data.status == TaskStatus.UNDER_REVIEW:
            pct = 85
        elif data.status == TaskStatus.IN_PROGRESS:
            pct = 50
        else:
            pct = 0

    db.tasks.update_one(
        {"_id": ObjectId(task_id)},
        {"$set": {
            "status": data.status.value,
            "completion_percentage": pct,
            "updated_at": datetime.now(timezone.utc)
        }}
    )
    updated_task = db.tasks.find_one({"_id": ObjectId(task_id)})
    return format_task_response(updated_task, db)

@router.delete("/{task_id}")
def delete_task(task_id: str, current_user: dict = Depends(require_coordinator_or_admin)):
    db = get_db()
    try:
        result = db.tasks.delete_one({"_id": ObjectId(task_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid task ID")
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"message": "Task deleted successfully."}

