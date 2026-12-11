import io
import csv
from datetime import datetime
from config.database import get_db
from bson import ObjectId

# ReportLab imports for PDF generation
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

def generate_events_csv() -> str:
    """Generates CSV string of all events and participation stats."""
    db = get_db()
    events = list(db.events.find().sort("start_date", -1))
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Event ID", "Name", "Category", "Venue", "Start Date", "End Date",
        "Start Time", "End Time", "Status", "Max Capacity", "Registrations",
        "Est Budget ($)", "Actual Expenses ($)"
    ])
    
    for ev in events:
        ev_id = str(ev["_id"])
        reg_count = db.registrations.count_documents({"event_id": ev_id, "status": "confirmed"})
        writer.writerow([
            ev_id,
            ev.get("name", ""),
            ev.get("category", ""),
            ev.get("venue", ""),
            ev.get("start_date", ""),
            ev.get("end_date", ""),
            ev.get("start_time", ""),
            ev.get("end_time", ""),
            ev.get("status", ""),
            ev.get("max_capacity", 0),
            reg_count,
            ev.get("estimated_budget", 0),
            ev.get("actual_expenses", 0)
        ])
    return output.getvalue()

def generate_attendance_csv(event_id: str) -> str:
    """Generates CSV string of attendance for a given event."""
    db = get_db()
    ev = db.events.find_one({"_id": ObjectId(event_id)})
    event_name = ev.get("name") if ev else "Event"
    
    regs = list(db.registrations.find({"event_id": event_id}))
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Event", event_name])
    writer.writerow(["Ticket Code", "Participant Name", "Student ID", "Email", "Department", "Contact", "Attended", "Status"])
    
    for r in regs:
        reg_id = str(r["_id"])
        att = db.attendance.find_one({"registration_id": reg_id, "status": "present"})
        is_attended = "YES (Present)" if att else "NO (Absent)"
        writer.writerow([
            r.get("ticket_code", ""),
            r.get("participant_name", ""),
            r.get("student_id", ""),
            r.get("email", ""),
            r.get("department", ""),
            r.get("contact_number", ""),
            is_attended,
            r.get("status", "")
        ])
    return output.getvalue()

def generate_events_pdf() -> bytes:
    """Generates professional PDF document summarizing institutional events."""
    db = get_db()
    events = list(db.events.find().sort("start_date", -1).limit(25))
    
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=36, leftMargin=36, topMargin=36, bottomMargin=36)
    elements = []
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        name="TitleStyle",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=20,
        leading=24,
        textColor=colors.HexColor("#0f172a")
    )
    subtitle_style = ParagraphStyle(
        name="SubTitleStyle",
        parent=styles["Normal"],
        fontSize=10,
        textColor=colors.HexColor("#64748b")
    )
    
    elements.append(Paragraph("Institutional Event Management System", title_style))
    elements.append(Paragraph(f"Official Event Summary Report • Generated on {datetime.now().strftime('%Y-%m-%d %H:%M')}", subtitle_style))
    elements.append(Spacer(1, 15))
    
    table_data = [
        ["Event Name", "Category", "Venue", "Dates", "Status", "Capacity", "Regs"]
    ]
    
    for ev in events:
        ev_id = str(ev["_id"])
        reg_count = db.registrations.count_documents({"event_id": ev_id, "status": "confirmed"})
        table_data.append([
            ev.get("name", "")[:24],
            ev.get("category", "").title(),
            ev.get("venue", "")[:18],
            f"{ev.get('start_date', '')}",
            ev.get("status", "").replace("_", " ").title(),
            str(ev.get("max_capacity", 0)),
            str(reg_count)
        ])
    
    col_widths = [150, 65, 110, 75, 75, 45, 35]
    table = Table(table_data, colWidths=col_widths)
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#1e293b")),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 9),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 7),
        ('TOPPADDING', (0, 0), (-1, 0), 7),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ('FONTSIZE', (0, 1), (-1, -1), 8),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
        ('BOTTOMPADDING', (0, 1), (-1, -1), 5),
        ('TOPPADDING', (0, 1), (-1, -1), 5),
    ]))
    
    elements.append(table)
    doc.build(elements)
    
    buffer.seek(0)
    return buffer.getvalue()

