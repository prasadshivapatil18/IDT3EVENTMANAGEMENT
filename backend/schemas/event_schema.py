from pydantic import BaseModel, Field
from typing import Optional, List, Any
from enum import Enum
from datetime import datetime, date

class EventStatus(str, Enum):
    DRAFT = "draft"
    PENDING_APPROVAL = "pending_approval"
    APPROVED = "approved"
    PUBLISHED = "published"
    ONGOING = "ongoing"
    COMPLETED = "completed"
    CANCELLED = "cancelled"

class EventCategory(str, Enum):
    ACADEMIC = "academic"
    CULTURAL = "cultural"
    SPORTS = "sports"
    TECHNICAL = "technical"
    WORKSHOP = "workshop"
    SEMINAR = "seminar"
    HACKATHON = "hackathon"
    CONFERENCE = "conference"
    OTHER = "other"

class EventCreate(BaseModel):
    name: str = Field(..., min_length=3, max_length=150)
    description: str = Field(..., min_length=10)
    category: EventCategory = EventCategory.TECHNICAL
    banner_url: Optional[str] = None
    start_date: str # YYYY-MM-DD
    end_date: str # YYYY-MM-DD
    start_time: str # HH:MM
    end_time: str # HH:MM
    venue: str
    organizer: str
    coordinator_id: Optional[str] = None
    registration_deadline: Optional[str] = None
    max_capacity: int = Field(default=100, ge=1)
    estimated_budget: float = Field(default=0.0, ge=0)
    requirements: Optional[List[str]] = []
    tags: Optional[List[str]] = []
    attachments: Optional[List[str]] = []
    status: EventStatus = EventStatus.DRAFT

class EventUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    category: Optional[EventCategory] = None
    banner_url: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    venue: Optional[str] = None
    organizer: Optional[str] = None
    coordinator_id: Optional[str] = None
    registration_deadline: Optional[str] = None
    max_capacity: Optional[int] = None
    estimated_budget: Optional[float] = None
    requirements: Optional[List[str]] = None
    tags: Optional[List[str]] = None
    attachments: Optional[List[str]] = None
    status: Optional[EventStatus] = None

class EventStatusUpdate(BaseModel):
    status: EventStatus
    rejection_reason: Optional[str] = None

class EventResponse(BaseModel):
    id: str
    name: str
    description: str
    category: EventCategory
    banner_url: Optional[str] = None
    start_date: str
    end_date: str
    start_time: str
    end_time: str
    venue: str
    organizer: str
    coordinator_id: Optional[str] = None
    coordinator_name: Optional[str] = None
    registration_deadline: Optional[str] = None
    max_capacity: int
    registered_count: int = 0
    available_seats: int = 0
    estimated_budget: float = 0.0
    actual_expenses: float = 0.0
    requirements: List[str] = []
    tags: List[str] = []
    attachments: List[str] = []
    status: EventStatus
    assigned_staff_count: int = 0
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

