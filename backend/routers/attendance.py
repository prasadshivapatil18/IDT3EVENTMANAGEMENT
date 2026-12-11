from fastapi import APIRouter, HTTPException, status, Depends
from typing import List, Optional
from datetime import datetime, timezone
from bson import ObjectId
from config.database import get_db
from schemas.attendance_schema import (
    QRScanCheckInRequest, ManualAttendanceRequest,
    AttendanceRecordResponse, AttendanceStatsResponse
)
from utils.auth_deps import require_staff_or_above

router = APIRouter(prefix="/api/attendance", tags=["Attendance & QR Verification"])

@router.post("/scan-verify")
def scan_and_verify_qr(
    data: QRScanCheckInRequest,
    current_user: dict = Depends(require_staff_or_above)
):
    """
    Parses QR payload or ticket code, verifies registration for the event,
    and marks attendance preventing duplicate check-ins.
    """
    db = get_db()
    raw_code = data.ticket_code.strip()

    # If payload is formatted like NEXEVENT:ticket_code:event_id:user_id
    ticket_code = raw_code
    if raw_code.startswith("NEXEVENT:"):
        parts = raw_code.split(":")
        if len(parts) >= 2:
            ticket_code = parts[1]

    # Look up registration
    reg = db.registrations.find_one({"ticket_code": ticket_code})
    if not reg:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Ticket code '{ticket_code}' not found in registration database."
        )

    event_id = str(reg["event_id"])
    if data.event_id and data.event_id != event_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ticket is for a different event than the one currently selected."
        )

    if reg.get("status") == "cancelled":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This registration was cancelled and is invalid for entry."
        )

    # Check if already checked in
    existing_att = db.attendance.find_one({
        "registration_id": str(reg["_id"]),
        "status": "present"
    })
    if existing_att:
        check_in_time = existing_att.get("check_in_time", datetime.now(timezone.utc)).strftime("%I:%M %p")
        return {
            "success": False,
            "already_checked_in": True,
            "message": f"Participant already checked in at {check_in_time}!",
            "participant": {
                "name": reg.get("participant_name"),
                "student_id": reg.get("student_id"),
                "department": reg.get("department"),
                "ticket_code": reg.get("ticket_code")
            }
        }

    # Mark attendance
    now = datetime.now(timezone.utc)
    att_doc = {
        "event_id": event_id,
        "registration_id": str(reg["_id"]),
        "participant_name": reg.get("participant_name"),
        "student_id": reg.get("student_id"),
        "ticket_code": ticket_code,
        "status": "present",
        "method": "qr_scan",
        "marked_by": current_user.get("name", "Staff"),
        "marked_by_id": current_user["id"],
        "check_in_time": now
    }
    db.attendance.insert_one(att_doc)

    return {
        "success": True,
        "already_checked_in": False,
        "message": f"Check-in verified successfully for {reg.get('participant_name')}!",
        "participant": {
            "name": reg.get("participant_name"),
            "student_id": reg.get("student_id"),
            "department": reg.get("department"),
            "ticket_code": reg.get("ticket_code"),
            "check_in_time": now.strftime("%I:%M %p")
        }
    }

@router.post("/manual")
def manual_mark_attendance(
    data: ManualAttendanceRequest,
    current_user: dict = Depends(require_staff_or_above)
):
    db = get_db()
    try:
        reg = db.registrations.find_one({"_id": ObjectId(data.registration_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid registration ID")
    if not reg:
        raise HTTPException(status_code=404, detail="Registration not found")

    existing_att = db.attendance.find_one({"registration_id": data.registration_id})
    now = datetime.now(timezone.utc)

    if existing_att:
        db.attendance.update_one(
            {"_id": existing_att["_id"]},
            {"$set": {
                "status": data.status,
                "marked_by": current_user.get("name", "Staff"),
                "marked_by_id": current_user["id"],
                "check_in_time": now if data.status == "present" else None
            }}
        )
    else:
        db.attendance.insert_one({
            "event_id": data.event_id,
            "registration_id": data.registration_id,
            "participant_name": reg.get("participant_name"),
            "student_id": reg.get("student_id"),
            "ticket_code": reg.get("ticket_code"),
            "status": data.status,
            "method": "manual",
            "marked_by": current_user.get("name", "Staff"),
            "marked_by_id": current_user["id"],
            "check_in_time": now if data.status == "present" else None
        })

    return {"message": f"Attendance marked as '{data.status}' successfully."}

@router.get("/event/{event_id}", response_model=AttendanceStatsResponse)
def get_event_attendance_stats(
    event_id: str,
    current_user: dict = Depends(require_staff_or_above)
):
    db = get_db()
    ev = db.events.find_one({"_id": ObjectId(event_id)})
    event_name = ev.get("name", "Event") if ev else "Event"

    regs = list(db.registrations.find({"event_id": event_id, "status": "confirmed"}))
    total_regs = len(regs)

    records = []
    present_count = 0

    for r in regs:
        reg_id = str(r["_id"])
        att = db.attendance.find_one({"registration_id": reg_id})
        status_val = att.get("status") if att else "absent"
        if status_val == "present":
            present_count += 1

        records.append(AttendanceRecordResponse(
            id=str(att["_id"]) if att else f"absent_{reg_id}",
            event_id=event_id,
            registration_id=reg_id,
            participant_name=r.get("participant_name", ""),
            student_id=r.get("student_id", ""),
            ticket_code=r.get("ticket_code", ""),
            status=status_val,
            check_in_time=att.get("check_in_time") if att else None,
            marked_by=att.get("marked_by") if att else None,
            method=att.get("method", "manual") if att else "manual"
        ))

    absent_count = total_regs - present_count
    pct = round((present_count / total_regs * 100), 1) if total_regs > 0 else 0.0

    return AttendanceStatsResponse(
        event_id=event_id,
        event_name=event_name,
        total_registrations=total_regs,
        present_count=present_count,
        absent_count=absent_count,
        attendance_percentage=pct,
        records=records
    )

