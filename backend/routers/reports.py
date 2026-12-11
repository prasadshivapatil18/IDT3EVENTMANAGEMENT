from fastapi import APIRouter, HTTPException, status, Depends, Response
from fastapi.responses import StreamingResponse
import io
from utils.auth_deps import require_coordinator_or_admin
from services.report_service import generate_events_csv, generate_attendance_csv, generate_events_pdf

router = APIRouter(prefix="/api/reports", tags=["Reports Export"])

@router.get("/events/csv")
def export_events_csv(current_user: dict = Depends(require_coordinator_or_admin)):
    csv_data = generate_events_csv()
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=institutional_events_report.csv"}
    )

@router.get("/attendance/{event_id}/csv")
def export_attendance_csv(event_id: str, current_user: dict = Depends(require_coordinator_or_admin)):
    csv_data = generate_attendance_csv(event_id)
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=attendance_report_{event_id}.csv"}
    )

@router.get("/events/pdf")
def export_events_pdf(current_user: dict = Depends(require_coordinator_or_admin)):
    pdf_bytes = generate_events_pdf()
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=official_events_summary.pdf"}
    )

