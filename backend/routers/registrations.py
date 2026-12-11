from fastapi import APIRouter, HTTPException, status, Depends
from typing import List, Optional
from datetime import datetime, timezone
import uuid
from bson import ObjectId
from config.database import get_db
from schemas.registration_schema import RegistrationCreate, RegistrationResponse, TicketResponse
from utils.auth_deps import get_current_user
from utils.qr_generator import generate_qr_code_base64
from services.notification_service import create_notification

router = APIRouter(prefix="/api/registrations", tags=["Registrations & Tickets"])

def format_registration_response(reg: dict, db=None) -> RegistrationResponse:
    if db is None:
        db = get_db()
    ev = db.events.find_one({"_id": ObjectId(reg["event_id"])}) if reg.get("event_id") else None

    # Check if attended
    att = db.attendance.find_one({"registration_id": str(reg["_id"]), "status": "present"})

    return RegistrationResponse(
        id=str(reg["_id"]),
        event_id=reg.get("event_id", ""),
        event_name=ev.get("name", "Event") if ev else "Event",
        event_start_date=ev.get("start_date", "") if ev else "",
        event_start_time=ev.get("start_time", "") if ev else "",
        event_venue=ev.get("venue", "") if ev else "",
        user_id=reg.get("user_id", ""),
        participant_name=reg.get("participant_name", ""),
        student_id=reg.get("student_id", ""),
        email=reg.get("email", ""),
        department=reg.get("department", ""),
        contact_number=reg.get("contact_number", ""),
        ticket_code=reg.get("ticket_code", ""),
        qr_code_base64=reg.get("qr_code_base64", ""),
        status=reg.get("status", "confirmed"),
        attended=bool(att),
        registered_at=reg.get("registered_at", datetime.now(timezone.utc))
    )

@router.post("", response_model=RegistrationResponse, status_code=status.HTTP_201_CREATED)
def register_for_event(data: RegistrationCreate, current_user: dict = Depends(get_current_user)):
    db = get_db()
    event_id = data.event_id

    # Check event exists and is published
    try:
        ev = db.events.find_one({"_id": ObjectId(event_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid event ID")
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")

    if ev.get("status") not in ["published", "ongoing"]:
        raise HTTPException(status_code=400, detail=f"Registrations are not open for this event (Status: {ev.get('status')}).")

    # Check deadline
    deadline = ev.get("registration_deadline")
    if deadline:
        try:
            deadline_date = datetime.strptime(deadline, "%Y-%m-%d").date()
            if datetime.now().date() > deadline_date:
                raise HTTPException(status_code=400, detail=f"Registration closed on {deadline}.")
        except ValueError:
            pass

    # Check duplicate registration
    existing = db.registrations.find_one({
        "event_id": event_id,
        "user_id": current_user["id"],
        "status": "confirmed"
    })
    if existing:
        raise HTTPException(status_code=400, detail="You are already registered for this event.")

    # Check capacity
    confirmed_count = db.registrations.count_documents({"event_id": event_id, "status": "confirmed"})
    max_cap = ev.get("max_capacity", 100)
    if confirmed_count >= max_cap:
        raise HTTPException(status_code=400, detail="This event has reached full registration capacity.")

    # Generate unique ticket code
    random_part = uuid.uuid4().hex[:6].upper()
    ticket_code = f"NX-{ev.get('category', 'EVT')[:3].upper()}-{random_part}"

    # Generate QR Code Payload
    # QR code embeds ticket code, event id, participant id and verification string
    qr_payload = f"NEXEVENT:{ticket_code}:{event_id}:{current_user['id']}"
    qr_base64 = generate_qr_code_base64(qr_payload)

    reg_doc = {
        "event_id": event_id,
        "user_id": current_user["id"],
        "participant_name": data.participant_name.strip(),
        "student_id": data.student_id.strip(),
        "email": data.email.lower().strip(),
        "department": data.department.strip(),
        "contact_number": data.contact_number.strip(),
        "ticket_code": ticket_code,
        "qr_code_base64": qr_base64,
        "qr_payload": qr_payload,
        "status": "confirmed",
        "registered_at": datetime.now(timezone.utc)
    }

    result = db.registrations.insert_one(reg_doc)
    reg_doc["_id"] = result.inserted_id

    # Create confirmation notification
    create_notification(
        user_id=current_user["id"],
        title="Registration Confirmed!",
        message=f"You are successfully registered for '{ev['name']}'. Your ticket code is {ticket_code}.",
        type="success",
        link=f"/student/tickets/{str(result.inserted_id)}"
    )

    return format_registration_response(reg_doc, db)

@router.get("/my", response_model=List[RegistrationResponse])
def get_my_registrations(current_user: dict = Depends(get_current_user)):
    db = get_db()
    regs = list(db.registrations.find({"user_id": current_user["id"]}).sort("registered_at", -1))
    return [format_registration_response(r, db) for r in regs]

@router.get("/{registration_id}", response_model=RegistrationResponse)
def get_registration(registration_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    try:
        reg = db.registrations.find_one({"_id": ObjectId(registration_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid registration ID")
    if not reg:
        raise HTTPException(status_code=404, detail="Registration not found")
    
    # Permissions: student owner, staff, coordinator, or super_admin
    if current_user["role"] == "student" and reg.get("user_id") != current_user["id"]:
        raise HTTPException(status_code=403, detail="Unauthorized")

    return format_registration_response(reg, db)

@router.post("/{registration_id}/cancel")
def cancel_registration(registration_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    try:
        reg = db.registrations.find_one({"_id": ObjectId(registration_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid registration ID")
    if not reg:
        raise HTTPException(status_code=404, detail="Registration not found")

    if current_user["role"] == "student" and reg.get("user_id") != current_user["id"]:
        raise HTTPException(status_code=403, detail="Unauthorized")

    db.registrations.update_one({"_id": ObjectId(registration_id)}, {"$set": {"status": "cancelled"}})
    return {"message": "Registration cancelled successfully."}

@router.get("/event/{event_id}", response_model=List[RegistrationResponse])
def get_event_registrations(event_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    if current_user["role"] == "student":
        raise HTTPException(status_code=403, detail="Unauthorized")
    regs = list(db.registrations.find({"event_id": event_id}).sort("registered_at", -1))
    return [format_registration_response(r, db) for r in regs]

