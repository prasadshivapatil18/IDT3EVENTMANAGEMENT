from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

class StaffProfileCreate(BaseModel):
    user_id: str
    designation: str = "Staff Member"
    department: str
    skills: List[str] = []
    areas_of_expertise: List[str] = []
    availability_status: str = "available" # available, busy, on_leave
    max_concurrent_events: int = 3

class StaffProfileUpdate(BaseModel):
    designation: Optional[str] = None
    department: Optional[str] = None
    skills: Optional[List[str]] = None
    areas_of_expertise: Optional[List[str]] = None
    availability_status: Optional[str] = None
    max_concurrent_events: Optional[int] = None

class StaffAllocationRequest(BaseModel):
    event_id: str
    staff_id: str
    role_in_event: str # e.g. Stage Manager, Technical Lead, Registration Desk, Logistics
    notes: Optional[str] = None

class StaffAllocationItem(BaseModel):
    id: str
    event_id: str
    event_name: str
    role_in_event: str
    assigned_at: datetime
    notes: Optional[str] = None

class StaffProfileResponse(BaseModel):
    id: str
    user_id: str
    name: str
    email: str
    phone: Optional[str] = None
    staff_id_number: Optional[str] = None
    department: str
    designation: str
    skills: List[str] = []
    areas_of_expertise: List[str] = []
    availability_status: str = "available"
    avatar: Optional[str] = None
    assigned_events: List[StaffAllocationItem] = []
    assigned_events_count: int = 0
    assigned_tasks_count: int = 0
    completed_tasks_count: int = 0
    pending_tasks_count: int = 0
    workload_score: float = 0.0 # 0 to 100 percentage
    workload_status: str = "Normal" # "Light", "Normal", "Heavy", "Overburdened"

class StaffRecommendationRequest(BaseModel):
    event_id: str
    required_skills: List[str] = []
    preferred_department: Optional[str] = None
    number_needed: int = 3

class StaffRecommendationResult(BaseModel):
    staff_id: str
    user_id: str
    name: str
    email: str
    department: str
    designation: str
    skills: List[str]
    match_score: float # percentage 0-100
    skills_matched: List[str]
    department_match: bool
    current_workload_score: float
    workload_status: str
    has_conflict: bool
    conflict_reason: Optional[str] = None

