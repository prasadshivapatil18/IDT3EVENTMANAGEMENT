from datetime import datetime, timezone
from typing import Optional, List
from config.database import get_db
from bson import ObjectId

def create_notification(
    user_id: str,
    title: str,
    message: str,
    type: str = "info",
    link: Optional[str] = None
) -> str:
    """Inserts a notification record into the database."""
    db = get_db()
    notif = {
        "user_id": user_id,
        "title": title,
        "message": message,
        "type": type,
        "link": link,
        "is_read": False,
        "created_at": datetime.now(timezone.utc)
    }
    result = db.notifications.insert_one(notif)
    return str(result.inserted_id)

def broadcast_role_notification(
    role: str,
    title: str,
    message: str,
    type: str = "info",
    link: Optional[str] = None
):
    """Sends notification to all active users with the given role."""
    db = get_db()
    users = list(db.users.find({"role": role, "is_active": True}, {"_id": 1}))
    notifications = []
    now = datetime.now(timezone.utc)
    for u in users:
        notifications.append({
            "user_id": str(u["_id"]),
            "title": title,
            "message": message,
            "type": type,
            "link": link,
            "is_read": False,
            "created_at": now
        })
    if notifications:
        db.notifications.insert_many(notifications)

