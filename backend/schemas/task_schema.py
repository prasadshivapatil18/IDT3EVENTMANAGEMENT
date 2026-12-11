from pydantic import BaseModel, Field
from typing import Optional, List
from enum import Enum
from datetime import datetime, date

class TaskStatus(str, Enum):
    TODO = "todo"
    IN_PROGRESS = "in_progress"
    UNDER_REVIEW = "under_review"
    COMPLETED = "completed"

class TaskPriority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"

class TaskCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=150)
    description: Optional[str] = ""
    event_id: str
    assigned_to: str # user_id of staff
    priority: TaskPriority = TaskPriority.MEDIUM
    start_date: Optional[str] = None
    deadline: str # YYYY-MM-DD
    status: TaskStatus = TaskStatus.TODO
    completion_percentage: int = Field(default=0, ge=0, le=100)
    attachments: Optional[List[str]] = []

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    event_id: Optional[str] = None
    assigned_to: Optional[str] = None
    priority: Optional[TaskPriority] = None
    start_date: Optional[str] = None
    deadline: Optional[str] = None
    status: Optional[TaskStatus] = None
    completion_percentage: Optional[int] = None
    attachments: Optional[List[str]] = None

class TaskStatusUpdate(BaseModel):
    status: TaskStatus
    completion_percentage: Optional[int] = None

class TaskResponse(BaseModel):
    id: str
    title: str
    description: Optional[str] = None
    event_id: str
    event_name: Optional[str] = None
    assigned_to: str
    assigned_to_name: Optional[str] = None
    assigned_to_avatar: Optional[str] = None
    priority: TaskPriority
    start_date: Optional[str] = None
    deadline: str
    status: TaskStatus
    completion_percentage: int
    attachments: List[str] = []
    is_overdue: bool = False
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

