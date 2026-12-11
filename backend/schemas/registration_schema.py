from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import datetime

class RegistrationCreate(BaseModel):
    event_id: str
    participant_name: str
    student_id: str
    email: EmailStr
    department: str
    contact_number: str

class RegistrationResponse(BaseModel):
    id: str
    event_id: str
    event_name: str
    event_start_date: str
    event_start_time: str
    event_venue: str
    user_id: str
    participant_name: str
    student_id: str
    email: str
    department: str
    contact_number: str
    ticket_code: str
    qr_code_base64: str
    status: str # confirmed, cancelled
    attended: bool = False
    registered_at: datetime

class TicketResponse(BaseModel):
    ticket_code: str
    event_name: str
    category: str
    venue: str
    date: str
    time: str
    participant_name: str
    student_id: str
    department: str
    qr_code_base64: str
    status: str

