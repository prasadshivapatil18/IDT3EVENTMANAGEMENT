from fastapi import APIRouter, HTTPException, status, Depends
from typing import List
from datetime import datetime, timezone
from bson import ObjectId
from config.database import get_db
from schemas.notification_schema import NotificationResponse
from utils.auth_deps import get_current_user

router = APIRouter(prefix="/api/notifications", tags=["Notifications"])

@router.get("", response_model=List[NotificationResponse])
def get_user_notifications(current_user: dict = Depends(get_current_user)):
    db = get_db()
    notifs = list(db.notifications.find({"user_id": current_user["id"]}).sort("created_at", -1).limit(40))
    result = []
    for n in notifs:
        result.append(NotificationResponse(
            id=str(n["_id"]),
            user_id=n.get("user_id"),
            title=n.get("title", "Notification"),
            message=n.get("message", ""),
            type=n.get("type", "info"),
            link=n.get("link"),
            is_read=n.get("is_read", False),
            created_at=n.get("created_at", datetime.now(timezone.utc))
        ))
    return result

@router.get("/unread-count")
def get_unread_count(current_user: dict = Depends(get_current_user)):
    db = get_db()
    count = db.notifications.count_documents({"user_id": current_user["id"], "is_read": False})
    return {"unread_count": count}

@router.patch("/{notification_id}/read")
def mark_notification_read(notification_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    try:
        db.notifications.update_one(
            {"_id": ObjectId(notification_id), "user_id": current_user["id"]},
            {"$set": {"is_read": True}}
        )
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid notification ID")
    return {"message": "Notification marked as read."}

@router.post("/read-all")
def mark_all_notifications_read(current_user: dict = Depends(get_current_user)):
    db = get_db()
    db.notifications.update_many(
        {"user_id": current_user["id"], "is_read": False},
        {"$set": {"is_read": True}}
    )
    return {"message": "All notifications marked as read."}

