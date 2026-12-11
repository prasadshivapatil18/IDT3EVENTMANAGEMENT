from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

class AnnouncementCreate(BaseModel):
    event_id: str
    title: str = Field(..., min_length=2, max_length=150)
    content: str = Field(..., min_length=5)
    priority: str = "normal" # low, normal, urgent
    target_audience: str = "all" # all, staff, participants

class CommentCreate(BaseModel):
    announcement_id: str
    content: str = Field(..., min_length=1)

class CommentResponse(BaseModel):
    id: str
    announcement_id: str
    user_id: str
    user_name: str
    user_role: str
    user_avatar: Optional[str] = None
    content: str
    created_at: datetime

class AnnouncementResponse(BaseModel):
    id: str
    event_id: str
    event_name: Optional[str] = None
    title: str
    content: str
    priority: str
    target_audience: str
    author_id: str
    author_name: str
    author_role: str
    comments: List[CommentResponse] = []
    created_at: datetime

