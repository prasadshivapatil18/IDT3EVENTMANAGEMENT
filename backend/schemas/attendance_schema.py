from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

class QRScanCheckInRequest(BaseModel):
    ticket_code: str
    event_id: Optional[str] = None

class ManualAttendanceRequest(BaseModel):
    registration_id: str
    event_id: str
    status: str = "present" # present, absent

class AttendanceRecordResponse(BaseModel):
    id: str
    event_id: str
    registration_id: str
    participant_name: str
    student_id: str
    ticket_code: str
    status: str # present, absent
    check_in_time: Optional[datetime] = None
    marked_by: Optional[str] = None # Staff/Coordinator name
    method: str = "qr_scan" # qr_scan, manual

class AttendanceStatsResponse(BaseModel):
    event_id: str
    event_name: str
    total_registrations: int
    present_count: int
    absent_count: int
    attendance_percentage: float
    records: List[AttendanceRecordResponse] = []

