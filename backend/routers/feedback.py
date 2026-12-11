from fastapi import APIRouter, HTTPException, status, Depends
from typing import List, Optional
from datetime import datetime, timezone
from bson import ObjectId
from config.database import get_db
from schemas.feedback_schema import FeedbackCreate, FeedbackResponse, FeedbackStatsResponse
from utils.auth_deps import get_current_user

router = APIRouter(prefix="/api/feedback", tags=["Feedback & Reviews"])

@router.post("", response_model=FeedbackResponse, status_code=status.HTTP_201_CREATED)
def submit_feedback(data: FeedbackCreate, current_user: dict = Depends(get_current_user)):
    db = get_db()
    # Check registration / participation
    reg = db.registrations.find_one({"event_id": data.event_id, "user_id": current_user["id"]})
    if not reg:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You must be registered for this event to provide feedback."
        )

    # Check duplicate
    existing = db.feedback.find_one({"event_id": data.event_id, "user_id": current_user["id"]})
    if existing:
        raise HTTPException(status_code=400, detail="You have already submitted feedback for this event.")

    ev = db.events.find_one({"_id": ObjectId(data.event_id)})
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")

    feed_doc = {
        "event_id": data.event_id,
        "user_id": current_user["id"],
        "user_name": current_user["name"],
        "overall_rating": data.overall_rating,
        "organization_rating": data.organization_rating,
        "venue_rating": data.venue_rating,
        "comments": data.comments.strip() if data.comments else "",
        "suggestions": data.suggestions.strip() if data.suggestions else "",
        "created_at": datetime.now(timezone.utc)
    }

    result = db.feedback.insert_one(feed_doc)
    feed_doc["_id"] = result.inserted_id

    return FeedbackResponse(
        id=str(result.inserted_id),
        event_id=data.event_id,
        event_name=ev.get("name"),
        user_id=current_user["id"],
        user_name=current_user["name"],
        overall_rating=data.overall_rating,
        organization_rating=data.organization_rating,
        venue_rating=data.venue_rating,
        comments=data.comments,
        suggestions=data.suggestions,
        created_at=feed_doc["created_at"]
    )

@router.get("/event/{event_id}", response_model=FeedbackStatsResponse)
def get_event_feedback(event_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    ev = db.events.find_one({"_id": ObjectId(event_id)})
    event_name = ev.get("name") if ev else "Event"

    reviews_cursor = list(db.feedback.find({"event_id": event_id}).sort("created_at", -1))
    total = len(reviews_cursor)

    if total == 0:
        return FeedbackStatsResponse(
            event_id=event_id,
            event_name=event_name,
            total_reviews=0,
            avg_overall=0.0,
            avg_organization=0.0,
            avg_venue=0.0,
            rating_distribution={"5": 0, "4": 0, "3": 0, "2": 0, "1": 0},
            reviews=[]
        )

    sum_overall = sum(r["overall_rating"] for r in reviews_cursor)
    sum_org = sum(r["organization_rating"] for r in reviews_cursor)
    sum_venue = sum(r["venue_rating"] for r in reviews_cursor)

    distribution = {"5": 0, "4": 0, "3": 0, "2": 0, "1": 0}
    reviews_list = []
    for r in reviews_cursor:
        r_star = str(r["overall_rating"])
        distribution[r_star] = distribution.get(r_star, 0) + 1
        reviews_list.append(FeedbackResponse(
            id=str(r["_id"]),
            event_id=event_id,
            event_name=event_name,
            user_id=r["user_id"],
            user_name=r.get("user_name", "Anonymous"),
            overall_rating=r["overall_rating"],
            organization_rating=r["organization_rating"],
            venue_rating=r["venue_rating"],
            comments=r.get("comments"),
            suggestions=r.get("suggestions"),
            created_at=r["created_at"]
        ))

    return FeedbackStatsResponse(
        event_id=event_id,
        event_name=event_name,
        total_reviews=total,
        avg_overall=round(sum_overall / total, 1),
        avg_organization=round(sum_org / total, 1),
        avg_venue=round(sum_venue / total, 1),
        rating_distribution=distribution,
        reviews=reviews_list
    )

