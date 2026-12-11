from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

class FeedbackCreate(BaseModel):
    event_id: str
    overall_rating: int = Field(..., ge=1, le=5)
    organization_rating: int = Field(..., ge=1, le=5)
    venue_rating: int = Field(..., ge=1, le=5)
    comments: Optional[str] = ""
    suggestions: Optional[str] = ""

class FeedbackResponse(BaseModel):
    id: str
    event_id: str
    event_name: Optional[str] = None
    user_id: str
    user_name: str
    overall_rating: int
    organization_rating: int
    venue_rating: int
    comments: Optional[str] = None
    suggestions: Optional[str] = None
    created_at: datetime

class FeedbackStatsResponse(BaseModel):
    event_id: str
    event_name: str
    total_reviews: int
    avg_overall: float
    avg_organization: float
    avg_venue: float
    rating_distribution: dict # {"5": count, "4": count, ...}
    reviews: List[FeedbackResponse] = []

