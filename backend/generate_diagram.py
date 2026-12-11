from PIL import Image, ImageDraw, ImageFont
import os

def draw_rounded_rect(draw, xy, radius, fill, outline=None, width=2):
    x0, y0, x1, y1 = xy
    draw.rounded_rectangle([x0, y0, x1, y1], radius=radius, fill=fill, outline=outline, width=width)

def draw_arrow(draw, x1, y1, x2, y2, color="#64748b", width=3):
    draw.line([(x1, y1), (x2, y2)], fill=color, width=width)
    # Arrowhead pointing down or up
    if y2 > y1:
        draw.polygon([(x2, y2), (x2 - 7, y2 - 12), (x2 + 7, y2 - 12)], fill=color)
    elif y2 < y1:
        draw.polygon([(x2, y2), (x2 - 7, y2 + 12), (x2 + 7, y2 + 12)], fill=color)

def get_font(size, bold=False):
    font_paths = [
        "C:/Windows/Fonts/segoeui.ttf" if not bold else "C:/Windows/Fonts/segoeuib.ttf",
        "C:/Windows/Fonts/arial.ttf" if not bold else "C:/Windows/Fonts/arialbd.ttf",
    ]
    for path in font_paths:
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()

def create_block_diagram(output_path):
    W, H = 1600, 1080
    img = Image.new("RGB", (W, H), "#f8fafc")
    draw = ImageDraw.Draw(img)

    title_font = get_font(30, bold=True)
    subtitle_font = get_font(16, bold=False)
    layer_font = get_font(18, bold=True)
    box_title_font = get_font(15, bold=True)
    box_desc_font = get_font(12, bold=False)

    # Header
    draw_rounded_rect(draw, (40, 25, W - 40, 115), 16, fill="#0f172a")
    draw.text((70, 42), "NexEvent: Institutional Event Management & Staffing Platform", font=title_font, fill="#ffffff")
    draw.text((70, 82), "Full-Stack System Architecture Block Diagram  |  React.js + Python FastAPI + MongoDB", font=subtitle_font, fill="#94a3b8")

    # ---------------- LAYER 1: FRONTEND ----------------
    l1_y0, l1_y1 = 145, 330
    draw_rounded_rect(draw, (40, l1_y0, W - 40, l1_y1), 16, fill="#eef2ff", outline="#6366f1", width=2)
    draw.text((65, l1_y0 + 14), "1. PRESENTATION LAYER  (React.js 18, Tailwind CSS, FullCalendar, Recharts, html5-qrcode)", font=layer_font, fill="#312e81")

    fe_boxes = [
        ("Public & Auth", "Landing Page, Login,\nRegister, Password Reset\n& Demo Role Switcher", "#ffffff", "#4f46e5"),
        ("Super Admin Console", "KPI Analytics, Event\nApprovals, User Roles,\nPDF/CSV Reports", "#ffffff", "#e11d48"),
        ("Coordinator Hub", "Event CRUD, AI Staff\nMatcher, Kanban Tasks,\nBudget & Ledger", "#ffffff", "#4f46e5"),
        ("Staff / Volunteer", "Personal Timetable,\nQR Gate Scanner,\nTask Checklist", "#ffffff", "#059669"),
        ("Student Portal", "Event Discovery,\n1-Click Registration,\nQR Ticket Wallet", "#ffffff", "#d97706"),
    ]
    bw = 275
    gap = 20
    start_x = 65
    for i, (t, d, bg, border) in enumerate(fe_boxes):
        bx0 = start_x + i * (bw + gap)
        bx1 = bx0 + bw
        by0 = l1_y0 + 52
        by1 = l1_y1 - 20
        draw_rounded_rect(draw, (bx0, by0, bx1, by1), 12, fill=bg, outline=border, width=2)
        draw.text((bx0 + 16, by0 + 14), t, font=box_title_font, fill=border)
        draw.text((bx0 + 16, by0 + 42), d, font=box_desc_font, fill="#334155")

    # Arrow Layer 1 -> Layer 2
    draw_arrow(draw, W // 2, l1_y1, W // 2, 375, color="#4f46e5", width=3)
    draw.text((W // 2 + 14, l1_y1 + 12), "REST API (JSON / JWT Bearer Token)", font=box_desc_font, fill="#4f46e5")

    # ---------------- LAYER 2: API GATEWAY ----------------
    l2_y0, l2_y1 = 375, 535
    draw_rounded_rect(draw, (40, l2_y0, W - 40, l2_y1), 16, fill="#f0fdf4", outline="#10b981", width=2)
    draw.text((65, l2_y0 + 14), "2. API GATEWAY & SECURITY LAYER  (Python 3.13 + FastAPI + Pydantic v2 + JWT)", font=layer_font, fill="#064e3b")

    api_boxes = [
        ("Auth & RBAC", "JWT Tokens, Bcrypt\nHashing, 4-Role Guards", "#ffffff", "#059669"),
        ("Events & Scheduling", "CRUD, Status Workflow,\nFullCalendar Endpoints", "#ffffff", "#059669"),
        ("Staff & Tasks", "Profiles, Allocations,\nKanban Task Endpoints", "#ffffff", "#059669"),
        ("Registrations & QR", "Capacity Checks, Ticket\nCodes, Scan Verification", "#ffffff", "#059669"),
        ("Budget & Reports", "Expense Ledger, Live\nAnalytics, PDF/CSV", "#ffffff", "#059669"),
    ]
    for i, (t, d, bg, border) in enumerate(api_boxes):
        bx0 = start_x + i * (bw + gap)
        bx1 = bx0 + bw
        by0 = l2_y0 + 52
        by1 = l2_y1 - 18
        draw_rounded_rect(draw, (bx0, by0, bx1, by1), 12, fill=bg, outline=border, width=2)
        draw.text((bx0 + 16, by0 + 12), t, font=box_title_font, fill="#065f46")
        draw.text((bx0 + 16, by0 + 38), d, font=box_desc_font, fill="#334155")

    # Arrow Layer 2 -> Layer 3
    draw_arrow(draw, W // 2, l2_y1, W // 2, 580, color="#059669", width=3)
    draw.text((W // 2 + 14, l2_y1 + 12), "Validated Service Calls", font=box_desc_font, fill="#059669")

    # ---------------- LAYER 3: BUSINESS LOGIC ----------------
    l3_y0, l3_y1 = 580, 765
    draw_rounded_rect(draw, (40, l3_y0, W - 40, l3_y1), 16, fill="#faf5ff", outline="#8b5cf6", width=2)
    draw.text((65, l3_y0 + 14), "3. CORE PYTHON BUSINESS LOGIC & INTELLIGENCE ENGINES", font=layer_font, fill="#4c1d95")

    svc_boxes = [
        ("AI Staff Recommender", "Ranks staff by Skill\nMatch, Dept, Workload\n& Conflict Penalty", "#ffffff", "#7c3aed"),
        ("Conflict Detection", "Prevents overlapping\nVenue Bookings & Staff\nDouble-Assignments", "#ffffff", "#7c3aed"),
        ("QR Code Engine", "Generates tamper-proof\nBase64 QR Passes &\nDuplicate Scan Guard", "#ffffff", "#7c3aed"),
        ("ReportLab PDF/CSV", "Generates Official\nExecutive PDFs &\nAttendance CSVs", "#ffffff", "#7c3aed"),
        ("Notification Service", "In-app Alerts for\nApprovals, Tasks &\nRegistrations", "#ffffff", "#7c3aed"),
    ]
    for i, (t, d, bg, border) in enumerate(svc_boxes):
        bx0 = start_x + i * (bw + gap)
        bx1 = bx0 + bw
        by0 = l3_y0 + 52
        by1 = l3_y1 - 18
        draw_rounded_rect(draw, (bx0, by0, bx1, by1), 12, fill=bg, outline=border, width=2)
        draw.text((bx0 + 16, by0 + 14), t, font=box_title_font, fill="#5b21b6")
        draw.text((bx0 + 16, by0 + 42), d, font=box_desc_font, fill="#334155")

    # Arrow Layer 3 -> Layer 4
    draw_arrow(draw, W // 2, l3_y1, W // 2, 810, color="#7c3aed", width=3)
    draw.text((W // 2 + 14, l3_y1 + 12), "PyMongo Driver (Indexed Queries)", font=box_desc_font, fill="#7c3aed")

    # ---------------- LAYER 4: DATABASE ----------------
    l4_y0, l4_y1 = 810, 1020
    draw_rounded_rect(draw, (40, l4_y0, W - 40, l4_y1), 16, fill="#fff7ed", outline="#f97316", width=2)
    draw.text((65, l4_y0 + 14), "4. DATA PERSISTENCE LAYER  (MongoDB / MongoDB Atlas)", font=layer_font, fill="#7c2d12")

    db_collections = [
        ("users & staff_profiles", "Accounts, Roles, Skills,\nAvailability"),
        ("events & venues", "Schedules, Capacities,\nBudgets, Status"),
        ("staff_allocations & tasks", "Shifts, Kanban Status,\nDeadlines"),
        ("registrations & attendance", "QR Tickets, Check-in\nTimestamps"),
        ("expenses, feedback & notifs", "Financial Ledger,\nRatings, Alerts"),
    ]
    for i, (t, d) in enumerate(db_collections):
        bx0 = start_x + i * (bw + gap)
        bx1 = bx0 + bw
        by0 = l4_y0 + 55
        by1 = l4_y1 - 25
        draw_rounded_rect(draw, (bx0, by0, bx1, by1), 12, fill="#ffffff", outline="#ea580c", width=2)
        draw.text((bx0 + 16, by0 + 16), t, font=box_title_font, fill="#9a3412")
        draw.text((bx0 + 16, by0 + 46), d, font=box_desc_font, fill="#334155")

    img.save(output_path, "PNG")
    print(f"Block diagram saved to {output_path}")

if __name__ == "__main__":
    create_block_diagram(r"c:\Users\SHIVA PRASAD\Desktop\EVENT\block_diagram.png")
