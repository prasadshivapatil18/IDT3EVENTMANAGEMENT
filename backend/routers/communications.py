from fastapi import APIRouter, HTTPException, status, Depends
from typing import List, Optional
from datetime import datetime, timezone
from bson import ObjectId
from config.database import get_db
from schemas.communication_schema import (
    AnnouncementCreate, AnnouncementResponse, CommentCreate, CommentResponse
)
from utils.auth_deps import get_current_user, require_coordinator_or_admin

router = APIRouter(prefix="/api/communications", tags=["Communications & Announcements"])

def format_announcement_response(a: dict, db=None) -> AnnouncementResponse:
    if db is None:
        db = get_db()
    ann_id = str(a["_id"])
    
    # Comments lookup
    comments = list(db.announcement_comments.find({"announcement_id": ann_id}).sort("created_at", 1))
    comment_responses = []
    for c in comments:
        comment_responses.append(CommentResponse(
            id=str(c["_id"]),
            announcement_id=ann_id,
            user_id=c.get("user_id"),
            user_name=c.get("user_name", "User"),
            user_role=c.get("user_role", "Participant"),
            user_avatar=c.get("user_avatar"),
            content=c.get("content", ""),
            created_at=c.get("created_at", datetime.now(timezone.utc))
        ))

    ev = db.events.find_one({"_id": ObjectId(a["event_id"])}) if a.get("event_id") else None

    return AnnouncementResponse(
        id=ann_id,
        event_id=a.get("event_id", ""),
        event_name=ev.get("name") if ev else None,
        title=a.get("title", ""),
        content=a.get("content", ""),
        priority=a.get("priority", "normal"),
        target_audience=a.get("target_audience", "all"),
        author_id=a.get("author_id", ""),
        author_name=a.get("author_name", "Coordinator"),
        author_role=a.get("author_role", "coordinator"),
        comments=comment_responses,
        created_at=a.get("created_at", datetime.now(timezone.utc))
    )

@router.get("/event/{event_id}", response_model=List[AnnouncementResponse])
def get_event_announcements(event_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    announcements = list(db.announcements.find({"event_id": event_id}).sort("created_at", -1))
    return [format_announcement_response(a, db) for a in announcements]

@router.post("", response_model=AnnouncementResponse, status_code=status.HTTP_201_CREATED)
def create_announcement(data: AnnouncementCreate, current_user: dict = Depends(require_coordinator_or_admin)):
    db = get_db()
    try:
        ev = db.events.find_one({"_id": ObjectId(data.event_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid event ID")
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")

    ann_doc = {
        "event_id": data.event_id,
        "title": data.title.strip(),
        "content": data.content.strip(),
        "priority": data.priority,
        "target_audience": data.target_audience,
        "author_id": current_user["id"],
        "author_name": current_user["name"],
        "author_role": current_user["role"],
        "created_at": datetime.now(timezone.utc)
    }

    result = db.announcements.insert_one(ann_doc)
    ann_doc["_id"] = result.inserted_id

    return format_announcement_response(ann_doc, db)

@router.post("/comment", response_model=CommentResponse)
def add_comment(data: CommentCreate, current_user: dict = Depends(get_current_user)):
    db = get_db()
    try:
        ann = db.announcements.find_one({"_id": ObjectId(data.announcement_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid announcement ID")
    if not ann:
        raise HTTPException(status_code=404, detail="Announcement not found")

    comment_doc = {
        "announcement_id": data.announcement_id,
        "user_id": current_user["id"],
        "user_name": current_user["name"],
        "user_role": current_user["role"],
        "user_avatar": current_user.get("avatar"),
        "content": data.content.strip(),
        "created_at": datetime.now(timezone.utc)
    }

    result = db.announcement_comments.insert_one(comment_doc)
    comment_doc["_id"] = result.inserted_id

    return CommentResponse(
        id=str(result.inserted_id),
        announcement_id=data.announcement_id,
        user_id=current_user["id"],
        user_name=current_user["name"],
        user_role=current_user["role"],
        user_avatar=current_user.get("avatar"),
        content=data.content.strip(),
        created_at=comment_doc["created_at"]
    )

