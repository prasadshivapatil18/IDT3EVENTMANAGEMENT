import os
import sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_all():
    print("1. Testing Health Endpoint...")
    r = client.get("/api/health")
    assert r.status_code == 200, f"Health failed: {r.text}"
    print("   [PASS] Health OK")

    print("2. Testing Authentication for all 4 roles...")
    tokens = {}
    creds = {
        "super_admin": ("admin@campus.edu", "Admin@123"),
        "coordinator": ("coordinator@campus.edu", "Coord@123"),
        "staff": ("staff1@campus.edu", "Staff@123"),
        "student": ("student1@campus.edu", "Student@123"),
    }
    for role, (email, pwd) in creds.items():
        res = client.post("/api/auth/login", json={"email": email, "password": pwd})
        assert res.status_code == 200, f"Login failed for {role}: {res.text}"
        tokens[role] = res.json()["access_token"]
        print(f"   [PASS] {role} logged in")

    admin_hdr = {"Authorization": f"Bearer {tokens['super_admin']}"}
    coord_hdr = {"Authorization": f"Bearer {tokens['coordinator']}"}
    staff_hdr = {"Authorization": f"Bearer {tokens['staff']}"}
    student_hdr = {"Authorization": f"Bearer {tokens['student']}"}

    print("3. Testing Public Events & Event Creation...")
    res = client.get("/api/events/published")
    assert res.status_code == 200 and len(res.json()) > 0
    first_event = res.json()[0]
    print(f"   [PASS] Found {len(res.json())} published events")

    print("4. Testing Venue Conflict Detection...")
    conflict_payload = {
        "name": "Conflict Test Event",
        "description": "Testing if venue overlap is properly caught by Python engine.",
        "category": "technical",
        "start_date": first_event["start_date"],
        "end_date": first_event["end_date"],
        "start_time": first_event["start_time"],
        "end_time": first_event["end_time"],
        "venue": first_event["venue"],
        "organizer": "QA Team",
        "max_capacity": 50,
        "estimated_budget": 1000.0
    }
    res = client.post("/api/events", json=conflict_payload, headers=coord_hdr)
    assert res.status_code == 409, f"Expected 409 Conflict, got {res.status_code}: {res.text}"
    print("   [PASS] Conflict detection caught overlapping venue booking (409)")

    print("5. Testing AI Staff Recommendation...")
    res = client.post(
        "/api/staff/recommend",
        json={"event_id": first_event["id"], "required_skills": ["Audio/Visual"], "number_needed": 3},
        headers=coord_hdr
    )
    assert res.status_code == 200 and len(res.json()) > 0
    print(f"   [PASS] AI Staff Recommendation returned {len(res.json())} ranked candidates")

    print("6. Testing Staff Timetable...")
    res = client.get("/api/staff/my/timetable", headers=staff_hdr)
    assert res.status_code == 200
    print("   [PASS] Staff personal timetable loaded")

    print("7. Testing Student Registrations & QR Tickets...")
    res = client.get("/api/registrations/my", headers=student_hdr)
    assert res.status_code == 200 and len(res.json()) > 0
    ticket = res.json()[0]
    assert ticket["qr_code_base64"].startswith("data:image/png;base64,")
    print(f"   [PASS] Student has {len(res.json())} QR tickets")

    print("8. Testing QR Attendance Check-in...")
    res = client.post(
        "/api/attendance/scan-verify",
        json={"ticket_code": ticket["ticket_code"]},
        headers=staff_hdr
    )
    assert res.status_code == 200
    print(f"   [PASS] QR Scan Verify responded: {res.json()['message']}")

    print("9. Testing Analytics & Reports (PDF/CSV)...")
    res = client.get("/api/analytics/dashboard-stats", headers=admin_hdr)
    assert res.status_code == 200
    assert "metrics" in res.json()
    print("   [PASS] Dashboard analytics loaded")

    res_pdf = client.get("/api/reports/events/pdf", headers=admin_hdr)
    assert res_pdf.status_code == 200 and res_pdf.headers["content-type"] == "application/pdf"
    print("   [PASS] Official PDF report generated")

    res_csv = client.get("/api/reports/events/csv", headers=admin_hdr)
    assert res_csv.status_code == 200 and "text/csv" in res_csv.headers["content-type"]
    print("   [PASS] Events CSV report generated")

    print("\nALL END-TO-END TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    test_all()
