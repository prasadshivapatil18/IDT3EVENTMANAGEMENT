import os
import sys
from datetime import datetime, timezone, timedelta
from bson import ObjectId

# Ensure backend root is in python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from config.database import get_db, init_db
from utils.security import get_password_hash
from utils.qr_generator import generate_qr_code_base64

def seed():
    print("Initializing database connection...")
    init_db()
    db = get_db()

    print("Clearing existing collections...")
    db.users.delete_many({})
    db.staff_profiles.delete_many({})
    db.events.delete_many({})
    db.staff_allocations.delete_many({})
    db.tasks.delete_many({})
    db.registrations.delete_many({})
    db.attendance.delete_many({})
    db.expenses.delete_many({})
    db.announcements.delete_many({})
    db.announcement_comments.delete_many({})
    db.feedback.delete_many({})
    db.notifications.delete_many({})
    db.venues.delete_many({})
    db.settings.delete_many({})

    print("Seeding settings & venues...")
    db.settings.insert_one({
        "type": "institution",
        "institution_name": "Apex Institute of Technology & Science",
        "tagline": "Empowering Future Innovators & Campus Community",
        "contact_email": "events@apexinstitute.edu",
        "contact_phone": "+1 (555) 234-5678",
        "website": "https://apexinstitute.edu",
        "address": "400 Campus Parkway, Tech Valley, CA 94025",
        "default_currency": "USD",
        "timezone": "UTC"
    })

    venues_data = [
        {"name": "Grand University Auditorium", "capacity": 1200, "location": "Main Campus Block A", "amenities": ["Surround Sound", "Theatrical Lighting", "Full AC", "VIP Green Room"]},
        {"name": "Tech Seminar Hall 1", "capacity": 250, "location": "Computer Science Wing", "amenities": ["Dual Projectors", "Podium Mic", "High-speed Wi-Fi", "Lecture Recording"]},
        {"name": "Open Air Amphitheatre", "capacity": 2500, "location": "Central Quad", "amenities": ["Open Stage", "Acoustic Reflectors", "Tiered Seating"]},
        {"name": "Indoor Sports Complex", "capacity": 800, "location": "Athletics Pavilion", "amenities": ["Hardwood Court", "Scoreboard", "Locker Rooms", "Medical Bay"]},
        {"name": "Innovation & Robotics Lab", "capacity": 120, "location": "R&D Centre 2nd Floor", "amenities": ["Workstations", "3D Printers", "Soldering Stations", "High-amp Power"]},
        {"name": "Executive Conference Hall B", "capacity": 150, "location": "Administrative Building", "amenities": ["Video Conference", "Round Tables", "Smart Interactive Display"]}
    ]
    db.venues.insert_many(venues_data)

    print("Seeding Users (Admin, Coordinators, Staff, Students)...")
    now = datetime.now(timezone.utc)

    # 1. Super Admin
    admin_id = ObjectId()
    admin_user = {
        "_id": admin_id,
        "name": "Dr. Eleanor Vance",
        "email": "admin@campus.edu",
        "password": get_password_hash("Admin@123"),
        "role": "super_admin",
        "phone": "+1 555-0100",
        "department": "Campus Administration",
        "student_or_staff_id": "ADM-001",
        "avatar": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80",
        "is_active": True,
        "created_at": now
    }

    # 2. Coordinators
    coord1_id = ObjectId()
    coord1_user = {
        "_id": coord1_id,
        "name": "Prof. Marcus Thorne",
        "email": "coordinator@campus.edu",
        "password": get_password_hash("Coord@123"),
        "role": "coordinator",
        "phone": "+1 555-0101",
        "department": "Computer Science & Engineering",
        "student_or_staff_id": "CRD-101",
        "avatar": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80",
        "is_active": True,
        "created_at": now
    }

    coord2_id = ObjectId()
    coord2_user = {
        "_id": coord2_id,
        "name": "Sarah Jenkins",
        "email": "sarah.coord@campus.edu",
        "password": get_password_hash("Coord@123"),
        "role": "coordinator",
        "phone": "+1 555-0102",
        "department": "Student Affairs & Cultural Council",
        "student_or_staff_id": "CRD-102",
        "avatar": "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=256&q=80",
        "is_active": True,
        "created_at": now
    }

    # 3. Staff Members
    staff_defs = [
        {
            "name": "David Miller",
            "email": "staff1@campus.edu",
            "phone": "+1 555-0201",
            "department": "Design & Media Arts",
            "id_num": "STF-201",
            "designation": "Audio-Visual Specialist",
            "skills": ["Audio/Visual", "Stage Lighting", "Sound Engineering", "Live Streaming"],
            "areas_of_expertise": ["Production", "Sound"],
            "avatar": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&q=80"
        },
        {
            "name": "Jessica Chen",
            "email": "staff2@campus.edu",
            "phone": "+1 555-0202",
            "department": "Athletics & Physical Education",
            "id_num": "STF-202",
            "designation": "Operations & Security Lead",
            "skills": ["Crowd Management", "Security", "Logistics", "Emergency Response"],
            "areas_of_expertise": ["Safety", "Crowd Control"],
            "avatar": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80"
        },
        {
            "name": "Alex Rodriguez",
            "email": "staff3@campus.edu",
            "phone": "+1 555-0203",
            "department": "Computer Science & Engineering",
            "id_num": "STF-203",
            "designation": "Technical Infrastructure Lead",
            "skills": ["Network Engineering", "Server Setup", "Hardware Diagnostics", "Wi-Fi Management"],
            "areas_of_expertise": ["Networking", "IT Support"],
            "avatar": "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=256&q=80"
        },
        {
            "name": "Priya Sharma",
            "email": "staff4@campus.edu",
            "phone": "+1 555-0204",
            "department": "Biotechnology",
            "id_num": "STF-204",
            "designation": "Registration & Hospitality Coordinator",
            "skills": ["Registration Desk", "Guest Relations", "First Aid", "Catering Coordination"],
            "areas_of_expertise": ["Hospitality", "Registration"],
            "avatar": "https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&w=256&q=80"
        },
        {
            "name": "Kevin Peterson",
            "email": "staff5@campus.edu",
            "phone": "+1 555-0205",
            "department": "Business Administration & MBA",
            "id_num": "STF-205",
            "designation": "Logistics & Vendor Manager",
            "skills": ["Vendor Management", "Budget Tracking", "Inventory", "Stage Management"],
            "areas_of_expertise": ["Logistics", "Procurement"],
            "avatar": "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=256&q=80"
        }
    ]

    staff_user_ids = []
    staff_docs = []
    staff_profiles = []
    for s in staff_defs:
        s_id = ObjectId()
        staff_user_ids.append(s_id)
        staff_docs.append({
            "_id": s_id,
            "name": s["name"],
            "email": s["email"],
            "password": get_password_hash("Staff@123"),
            "role": "staff",
            "phone": s["phone"],
            "department": s["department"],
            "student_or_staff_id": s["id_num"],
            "avatar": s["avatar"],
            "is_active": True,
            "created_at": now
        })
        staff_profiles.append({
            "user_id": str(s_id),
            "designation": s["designation"],
            "department": s["department"],
            "skills": s["skills"],
            "areas_of_expertise": s["areas_of_expertise"],
            "availability_status": "available",
            "max_concurrent_events": 4,
            "created_at": now
        })

    # 4. Students
    student_defs = [
        {"name": "Liam Anderson", "email": "student1@campus.edu", "dept": "Computer Science & Engineering", "id": "STU-8801"},
        {"name": "Emma Watson", "email": "student2@campus.edu", "dept": "Electronics & Communication", "id": "STU-8802"},
        {"name": "Noah Garcia", "email": "student3@campus.edu", "dept": "Mechanical Engineering", "id": "STU-8803"},
        {"name": "Olivia Martinez", "email": "student4@campus.edu", "dept": "Design & Media Arts", "id": "STU-8804"},
        {"name": "Ethan Clark", "email": "student5@campus.edu", "dept": "Biotechnology", "id": "STU-8805"}
    ]
    student_user_ids = []
    student_docs = []
    for st in student_defs:
        st_id = ObjectId()
        student_user_ids.append(st_id)
        student_docs.append({
            "_id": st_id,
            "name": st["name"],
            "email": st["email"],
            "password": get_password_hash("Student@123"),
            "role": "student",
            "phone": "+1 555-030" + str(len(student_user_ids)),
            "department": st["dept"],
            "student_or_staff_id": st["id"],
            "avatar": f"https://api.dicebear.com/7.x/avataaars/svg?seed={st['name'].replace(' ', '')}",
            "is_active": True,
            "created_at": now
        })

    db.users.insert_many([admin_user, coord1_user, coord2_user] + staff_docs + student_docs)
    db.staff_profiles.insert_many(staff_profiles)

    print("Seeding Sample Events (8+ events with different categories & statuses)...")
    today_dt = datetime.now()
    d_fmt = "%Y-%m-%d"

    # Dates relative to current day
    d_m10 = (today_dt - timedelta(days=10)).strftime(d_fmt)
    d_m9 = (today_dt - timedelta(days=9)).strftime(d_fmt)
    d_m5 = (today_dt - timedelta(days=5)).strftime(d_fmt)
    d_today = today_dt.strftime(d_fmt)
    d_p2 = (today_dt + timedelta(days=2)).strftime(d_fmt)
    d_p3 = (today_dt + timedelta(days=3)).strftime(d_fmt)
    d_p5 = (today_dt + timedelta(days=5)).strftime(d_fmt)
    d_p7 = (today_dt + timedelta(days=7)).strftime(d_fmt)
    d_p14 = (today_dt + timedelta(days=14)).strftime(d_fmt)
    d_p20 = (today_dt + timedelta(days=20)).strftime(d_fmt)

    event_docs = [
        # 1. Hackathon - Published
        {
            "_id": ObjectId(),
            "name": "HackApex 2026: 36-Hour National Collegiate Hackathon",
            "description": "The premier annual campus hackathon bringing together over 300 student builders, designers, and innovators to build cutting-edge AI and Web3 solutions. Mentorship, swag, and $15,000 in prizes.",
            "category": "hackathon",
            "banner_url": "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80",
            "start_date": d_p5,
            "end_date": d_p7,
            "start_time": "09:00",
            "end_time": "21:00",
            "venue": "Grand University Auditorium",
            "organizer": "Department of Computer Science & ACM Student Chapter",
            "coordinator_id": str(coord1_id),
            "registration_deadline": d_p3,
            "max_capacity": 300,
            "estimated_budget": 12500.0,
            "actual_expenses": 8200.0,
            "requirements": ["Laptop required", "Student ID verification", "Team of 2-4 members"],
            "tags": ["AI", "Hackathon", "Coding", "Prizes"],
            "status": "published",
            "created_at": now - timedelta(days=12)
        },
        # 2. Cultural Fest - Published
        {
            "_id": ObjectId(),
            "name": "Symphony 2026: Annual Inter-College Cultural Carnival",
            "description": "Three days of mesmerizing dance, music competitions, theatrical drama, fashion extravaganza, and food festival celebrating campus diversity and creative arts.",
            "category": "cultural",
            "banner_url": "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80",
            "start_date": d_p14,
            "end_date": (today_dt + timedelta(days=16)).strftime(d_fmt),
            "start_time": "16:00",
            "end_time": "23:00",
            "venue": "Open Air Amphitheatre",
            "organizer": "Student Affairs & Cultural Council",
            "coordinator_id": str(coord2_id),
            "registration_deadline": d_p7,
            "max_capacity": 1500,
            "estimated_budget": 24000.0,
            "actual_expenses": 14500.0,
            "requirements": ["Institutional ID card", "Wristbands required for gate entry"],
            "tags": ["Cultural", "Music", "Dance", "Carnival"],
            "status": "published",
            "created_at": now - timedelta(days=15)
        },
        # 3. AI & Robotics Workshop - Ongoing
        {
            "_id": ObjectId(),
            "name": "Generative AI & Autonomous Robotics Hands-on Masterclass",
            "description": "Intensive hands-on training on transformer models, ROS2 robotics stacks, computer vision pipelines, and deploying physical robot dogs on campus grounds.",
            "category": "workshop",
            "banner_url": "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=1200&q=80",
            "start_date": d_today,
            "end_date": d_p2,
            "start_time": "10:00",
            "end_time": "17:00",
            "venue": "Innovation & Robotics Lab",
            "organizer": "Robotics & Automation Society",
            "coordinator_id": str(coord1_id),
            "registration_deadline": d_m5,
            "max_capacity": 60,
            "estimated_budget": 4500.0,
            "actual_expenses": 3900.0,
            "requirements": ["Python proficiency", "Hardware kit provided at check-in"],
            "tags": ["Robotics", "AI", "Hands-on", "ROS2"],
            "status": "ongoing",
            "created_at": now - timedelta(days=20)
        },
        # 4. Tech Symposium - Completed
        {
            "_id": ObjectId(),
            "name": "Global Tech Summit: Quantum Computing & Cloud Horizons",
            "description": "Distinguished guest keynote addresses from industry leaders at IBM Quantum and Google DeepMind on scalable architectures, photonic quantum hardware, and resilient cloud networks.",
            "category": "technical",
            "banner_url": "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80",
            "start_date": d_m10,
            "end_date": d_m9,
            "start_time": "09:30",
            "end_time": "18:00",
            "venue": "Grand University Auditorium",
            "organizer": "School of Computing & Engineering",
            "coordinator_id": str(coord1_id),
            "registration_deadline": (today_dt - timedelta(days=12)).strftime(d_fmt),
            "max_capacity": 500,
            "estimated_budget": 8500.0,
            "actual_expenses": 7950.0,
            "requirements": ["Formal or Business Casual attire"],
            "tags": ["Quantum", "Keynote", "Tech", "Cloud"],
            "status": "completed",
            "created_at": now - timedelta(days=30)
        },
        # 5. Sports Meet - Pending Approval
        {
            "_id": ObjectId(),
            "name": "Inter-Collegiate Athletics & Badminton Championship 2026",
            "description": "Two days of high-intensity badminton, volleyball, and track events. Over 18 partner universities participating for the Apex Chancellor's Trophy.",
            "category": "sports",
            "banner_url": "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1200&q=80",
            "start_date": d_p20,
            "end_date": (today_dt + timedelta(days=22)).strftime(d_fmt),
            "start_time": "08:00",
            "end_time": "19:00",
            "venue": "Indoor Sports Complex",
            "organizer": "Athletics Council",
            "coordinator_id": str(coord2_id),
            "registration_deadline": d_p14,
            "max_capacity": 400,
            "estimated_budget": 9200.0,
            "actual_expenses": 0.0,
            "requirements": ["Sports kit", "Medical fitness waiver"],
            "tags": ["Athletics", "Sports", "Badminton", "Championship"],
            "status": "pending_approval",
            "created_at": now - timedelta(days=2)
        },
        # 6. Career Fair - Published
        {
            "_id": ObjectId(),
            "name": "Apex Annual Career & Internship Expo 2026",
            "description": "Connect with recruiters from Fortune 500 companies, high-growth startups, and research laboratories. Bring multiple copies of your resume for on-the-spot interviews.",
            "category": "academic",
            "banner_url": "https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1200&q=80",
            "start_date": d_p7,
            "end_date": d_p7,
            "start_time": "09:00",
            "end_time": "17:00",
            "venue": "Tech Seminar Hall 1",
            "organizer": "Career Development Centre",
            "coordinator_id": str(coord1_id),
            "registration_deadline": d_p5,
            "max_capacity": 450,
            "estimated_budget": 6000.0,
            "actual_expenses": 2100.0,
            "requirements": ["Updated Resume", "Formal attire", "Pre-registration QR badge"],
            "tags": ["Career", "Jobs", "Internships", "Networking"],
            "status": "published",
            "created_at": now - timedelta(days=8)
        },
        # 7. Draft Event
        {
            "_id": ObjectId(),
            "name": "Campus Film Festival & Short Documentary Screening",
            "description": "Showcasing student-produced short films, documentaries, and animation projects followed by an interactive panel discussion with indie directors.",
            "category": "cultural",
            "banner_url": "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1200&q=80",
            "start_date": (today_dt + timedelta(days=28)).strftime(d_fmt),
            "end_date": (today_dt + timedelta(days=29)).strftime(d_fmt),
            "start_time": "17:00",
            "end_time": "22:00",
            "venue": "Tech Seminar Hall 1",
            "organizer": "Film & Photography Club",
            "coordinator_id": str(coord2_id),
            "registration_deadline": (today_dt + timedelta(days=25)).strftime(d_fmt),
            "max_capacity": 200,
            "estimated_budget": 3500.0,
            "actual_expenses": 0.0,
            "requirements": ["Film submission deadline has passed"],
            "tags": ["Cinema", "Documentary", "Screening"],
            "status": "draft",
            "created_at": now - timedelta(days=1)
        },
        # 8. Cancelled Event
        {
            "_id": ObjectId(),
            "name": "Spring Outdoor Cycling Rally",
            "description": "25km scenic morning cycling rally through the outskirts of campus to promote green commuting and wellness.",
            "category": "sports",
            "banner_url": "https://images.unsplash.com/photo-1517649763962-0c623266ddc0?auto=format&fit=crop&w=1200&q=80",
            "start_date": (today_dt + timedelta(days=1)).strftime(d_fmt),
            "end_date": (today_dt + timedelta(days=1)).strftime(d_fmt),
            "start_time": "06:00",
            "end_time": "10:00",
            "venue": "Open Air Amphitheatre",
            "organizer": "Eco Action Society",
            "coordinator_id": str(coord2_id),
            "registration_deadline": d_today,
            "max_capacity": 150,
            "estimated_budget": 1200.0,
            "actual_expenses": 200.0,
            "requirements": ["Helmet mandatory"],
            "tags": ["Cycling", "Wellness", "Green"],
            "status": "cancelled",
            "created_at": now - timedelta(days=10)
        }
    ]

    db.events.insert_many(event_docs)
    hackathon_id = str(event_docs[0]["_id"])
    cultural_id = str(event_docs[1]["_id"])
    robotics_id = str(event_docs[2]["_id"])
    summit_id = str(event_docs[3]["_id"])

    print("Seeding Staff Allocations...")
    allocations_data = [
        {"event_id": hackathon_id, "staff_id": str(staff_user_ids[0]), "role_in_event": "AV & Stage Operations", "notes": "Manage primary presentation screens and microphones.", "assigned_by": str(coord1_id), "assigned_at": now},
        {"event_id": hackathon_id, "staff_id": str(staff_user_ids[2]), "role_in_event": "Network & Power Lead", "notes": "Ensure high-bandwidth switch connections for 300 participants.", "assigned_by": str(coord1_id), "assigned_at": now},
        {"event_id": hackathon_id, "staff_id": str(staff_user_ids[3]), "role_in_event": "Check-in Desk & Badging", "notes": "QR scanning check-in and participant welcome kits.", "assigned_by": str(coord1_id), "assigned_at": now},
        {"event_id": cultural_id, "staff_id": str(staff_user_ids[1]), "role_in_event": "Chief of Crowd Safety", "notes": "Coordinate security perimeter and backstage entry points.", "assigned_by": str(coord2_id), "assigned_at": now},
        {"event_id": cultural_id, "staff_id": str(staff_user_ids[4]), "role_in_event": "Vendor & Catering Coordinator", "notes": "Food trucks and backstage hospitality.", "assigned_by": str(coord2_id), "assigned_at": now},
        {"event_id": robotics_id, "staff_id": str(staff_user_ids[2]), "role_in_event": "Lab Technician & Hardware Safety", "notes": "Oversee soldering and robot battery charging units.", "assigned_by": str(coord1_id), "assigned_at": now}
    ]
    db.staff_allocations.insert_many(allocations_data)

    print("Seeding Tasks (Across To Do, In Progress, Under Review, Completed)...")
    tasks_data = [
        {
            "title": "Configure High-Density Wi-Fi Access Points",
            "description": "Deploy 8 additional Wi-Fi 6 access points in the Grand Auditorium for hackathon hacking teams.",
            "event_id": hackathon_id,
            "assigned_to": str(staff_user_ids[2]),
            "priority": "urgent",
            "start_date": d_today,
            "deadline": d_p3,
            "status": "in_progress",
            "completion_percentage": 65,
            "attachments": [],
            "created_by": str(coord1_id),
            "created_at": now
        },
        {
            "title": "Print QR Participant Badges & Welcome Lanyards",
            "description": "Verify registrations list, generate badge cutouts, and organize in alphabetical bins.",
            "event_id": hackathon_id,
            "assigned_to": str(staff_user_ids[3]),
            "priority": "high",
            "start_date": d_today,
            "deadline": d_p3,
            "status": "todo",
            "completion_percentage": 0,
            "attachments": [],
            "created_by": str(coord1_id),
            "created_at": now
        },
        {
            "title": "Set up Audio Mixing Console & Stage Monitors",
            "description": "Hook up 4 wireless handheld mics, 2 lavaliers, and conduct sound checks for keynote speakers.",
            "event_id": hackathon_id,
            "assigned_to": str(staff_user_ids[0]),
            "priority": "medium",
            "start_date": d_p2,
            "deadline": d_p5,
            "status": "under_review",
            "completion_percentage": 90,
            "attachments": [],
            "created_by": str(coord1_id),
            "created_at": now
        },
        {
            "title": "Inspect Fire Exits and Amphitheatre Barricades",
            "description": "Perform safety walkthrough with campus security marshal and inspect emergency exits.",
            "event_id": cultural_id,
            "assigned_to": str(staff_user_ids[1]),
            "priority": "urgent",
            "start_date": d_p7,
            "deadline": d_p14,
            "status": "todo",
            "completion_percentage": 10,
            "attachments": [],
            "created_by": str(coord2_id),
            "created_at": now
        },
        {
            "title": "Finalize Catering Agreement with Campus Dining",
            "description": "Confirm meal vouchers, midnight energy drinks, and coffee stations for HackApex.",
            "event_id": hackathon_id,
            "assigned_to": str(staff_user_ids[4]),
            "priority": "high",
            "start_date": d_m5,
            "deadline": d_today,
            "status": "completed",
            "completion_percentage": 100,
            "attachments": [],
            "created_by": str(coord1_id),
            "created_at": now - timedelta(days=6)
        },
        {
            "title": "Charge and Calibrate 12 Quadruped Robot Kits",
            "description": "Test battery cycles, calibrate servos, and flash Ubuntu 24.04 robotics SD cards.",
            "event_id": robotics_id,
            "assigned_to": str(staff_user_ids[2]),
            "priority": "high",
            "start_date": d_m5,
            "deadline": d_today,
            "status": "completed",
            "completion_percentage": 100,
            "attachments": [],
            "created_by": str(coord1_id),
            "created_at": now - timedelta(days=4)
        }
    ]
    db.tasks.insert_many(tasks_data)

    print("Seeding Student Registrations and QR Tickets...")
    reg_docs = []
    att_docs = []

    for i, st in enumerate(student_defs):
        s_user_id = str(student_user_ids[i])
        # Register each student for HackApex
        ticket_code = f"NX-HCK-94{i:02d}B"
        qr_payload = f"NEXEVENT:{ticket_code}:{hackathon_id}:{s_user_id}"
        qr_b64 = generate_qr_code_base64(qr_payload)

        reg_id = ObjectId()
        reg_docs.append({
            "_id": reg_id,
            "event_id": hackathon_id,
            "user_id": s_user_id,
            "participant_name": st["name"],
            "student_id": st["id"],
            "email": st["email"],
            "department": st["dept"],
            "contact_number": "+1 555-440" + str(i),
            "ticket_code": ticket_code,
            "qr_code_base64": qr_b64,
            "qr_payload": qr_payload,
            "status": "confirmed",
            "registered_at": now - timedelta(days=3, hours=i*4)
        })

        # Register students 0, 1, 2 for ongoing Robotics workshop and mark attendance for student 0
        if i in [0, 1, 2]:
            rob_ticket = f"NX-WRK-71{i:02d}R"
            rob_payload = f"NEXEVENT:{rob_ticket}:{robotics_id}:{s_user_id}"
            rob_reg_id = ObjectId()
            reg_docs.append({
                "_id": rob_reg_id,
                "event_id": robotics_id,
                "user_id": s_user_id,
                "participant_name": st["name"],
                "student_id": st["id"],
                "email": st["email"],
                "department": st["dept"],
                "contact_number": "+1 555-440" + str(i),
                "ticket_code": rob_ticket,
                "qr_code_base64": generate_qr_code_base64(rob_payload),
                "qr_payload": rob_payload,
                "status": "confirmed",
                "registered_at": now - timedelta(days=7)
            })

            if i == 0:
                # Student 0 is checked in!
                att_docs.append({
                    "event_id": robotics_id,
                    "registration_id": str(rob_reg_id),
                    "participant_name": st["name"],
                    "student_id": st["id"],
                    "ticket_code": rob_ticket,
                    "status": "present",
                    "method": "qr_scan",
                    "marked_by": "Prof. Marcus Thorne",
                    "marked_by_id": str(coord1_id),
                    "check_in_time": now - timedelta(hours=2)
                })

    db.registrations.insert_many(reg_docs)
    if att_docs:
        db.attendance.insert_many(att_docs)

    print("Seeding Budget Expenses...")
    expense_docs = [
        {"event_id": hackathon_id, "title": "Hardware Development Kits & Microcontrollers", "category": "Equipment", "description": "30 ESP32-S3 boards and sensor kits.", "amount": 2200.0, "expense_date": d_m5, "status": "approved", "created_by": str(coord1_id), "created_at": now},
        {"event_id": hackathon_id, "title": "Energy Drinks & Midnight Snacks", "category": "Catering", "description": "Coffee supplies, Red Bull, fresh fruit.", "amount": 3400.0, "expense_date": d_today, "status": "approved", "created_by": str(coord1_id), "created_at": now},
        {"event_id": hackathon_id, "title": "Graphic T-Shirts & Custom Stickers", "category": "Marketing", "description": "Custom printed participant tees and vinyl decals.", "amount": 2600.0, "expense_date": d_m5, "status": "approved", "created_by": str(coord1_id), "created_at": now},
        {"event_id": cultural_id, "title": "Sound Rig & Concert Line Array Rental", "category": "Equipment", "description": "24kW outdoor concert audio system.", "amount": 8500.0, "expense_date": d_today, "status": "approved", "created_by": str(coord2_id), "created_at": now},
        {"event_id": cultural_id, "title": "Guest Performer Honorarium & Travel", "category": "Honorarium", "description": "Headliner indie music band.", "amount": 6000.0, "expense_date": d_today, "status": "approved", "created_by": str(coord2_id), "created_at": now},
        {"event_id": robotics_id, "title": "3D Printing Filament & Robot Spare Servos", "category": "Logistics", "description": "PETG filament rolls and replacement bearings.", "amount": 3900.0, "expense_date": d_m5, "status": "approved", "created_by": str(coord1_id), "created_at": now}
    ]
    db.expenses.insert_many(expense_docs)

    print("Seeding Announcements & Discussions...")
    ann1_id = ObjectId()
    ann_docs = [
        {
            "_id": ann1_id,
            "event_id": hackathon_id,
            "title": "HackApex API Keys & AWS Cloud Credits Distributed",
            "content": "All confirmed teams have been emailed $250 AWS credit vouchers and access keys to the OpenAI and Anthropic student sandbox APIs. Please check your spam folder if not received.",
            "priority": "urgent",
            "target_audience": "participants",
            "author_id": str(coord1_id),
            "author_name": "Prof. Marcus Thorne",
            "author_role": "coordinator",
            "created_at": now - timedelta(hours=6)
        },
        {
            "_id": ObjectId(),
            "event_id": hackathon_id,
            "title": "Mandatory Staff Briefing - 8:00 AM in Green Room",
            "content": "All assigned volunteers and staff leads must assemble in the Grand Auditorium Green Room at 8:00 AM on opening day for radio check and station assignments.",
            "priority": "normal",
            "target_audience": "staff",
            "author_id": str(coord1_id),
            "author_name": "Prof. Marcus Thorne",
            "author_role": "coordinator",
            "created_at": now - timedelta(hours=14)
        }
    ]
    db.announcements.insert_many(ann_docs)

    comments_data = [
        {
            "announcement_id": str(ann1_id),
            "user_id": str(student_user_ids[0]),
            "user_name": "Liam Anderson",
            "user_role": "student",
            "user_avatar": "https://api.dicebear.com/7.x/avataaars/svg?seed=LiamAnderson",
            "content": "Got our AWS voucher! Are teams allowed to use custom pre-trained models on local GPUs?",
            "created_at": now - timedelta(hours=4)
        },
        {
            "announcement_id": str(ann1_id),
            "user_id": str(coord1_id),
            "user_name": "Prof. Marcus Thorne",
            "user_role": "coordinator",
            "user_avatar": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80",
            "content": "Yes, open-source base models are permitted as long as the application logic is written during the 36-hour hackathon.",
            "created_at": now - timedelta(hours=3)
        }
    ]
    db.announcement_comments.insert_many(comments_data)

    print("Seeding Feedback on Completed Summit...")
    feedback_docs = [
        {
            "event_id": summit_id,
            "user_id": str(student_user_ids[0]),
            "user_name": "Liam Anderson",
            "overall_rating": 5,
            "organization_rating": 5,
            "venue_rating": 4,
            "comments": "The quantum computing demonstration was truly breathtaking. Exceptional speakers!",
            "suggestions": "Would love an extended Q&A session next year.",
            "created_at": now - timedelta(days=8)
        },
        {
            "event_id": summit_id,
            "user_id": str(student_user_ids[1]),
            "user_name": "Emma Watson",
            "overall_rating": 4,
            "organization_rating": 4,
            "venue_rating": 5,
            "comments": "Great audio setup in the Grand Auditorium and seamless badge pickup.",
            "suggestions": "Provide more vegan snack choices at high tea.",
            "created_at": now - timedelta(days=8)
        }
    ]
    db.feedback.insert_many(feedback_docs)

    print("Seeding In-App Notifications...")
    notifs = [
        {
            "user_id": str(admin_id),
            "title": "Pending Event Approval",
            "message": "Prof. Marcus Thorne submitted 'Inter-Collegiate Athletics Championship' for administrative approval.",
            "type": "warning",
            "link": "/admin/events",
            "is_read": False,
            "created_at": now - timedelta(hours=1)
        },
        {
            "user_id": str(staff_user_ids[2]),
            "title": "New Assignment: Robotics Lab Lead",
            "message": "You have been allocated to Generative AI & Autonomous Robotics Masterclass.",
            "type": "info",
            "link": "/staff/timetable",
            "is_read": False,
            "created_at": now - timedelta(hours=5)
        },
        {
            "user_id": str(student_user_ids[0]),
            "title": "Ticket Ready for Download",
            "message": "Your QR Ticket for HackApex 2026 is confirmed. Download your entry pass anytime.",
            "type": "success",
            "link": "/student/tickets",
            "is_read": False,
            "created_at": now - timedelta(hours=12)
        }
    ]
    db.notifications.insert_many(notifs)

    print("\nDatabase seeded successfully!")
    print("\n================ DEMO LOGIN CREDENTIALS ================")
    print("1. Super Admin:")
    print("   Email:    admin@campus.edu")
    print("   Password: Admin@123")
    print("   Role:     super_admin")
    print("---------------------------------------------------------")
    print("2. Event Coordinator:")
    print("   Email:    coordinator@campus.edu")
    print("   Password: Coord@123")
    print("   Role:     coordinator")
    print("---------------------------------------------------------")
    print("3. Staff / Volunteer:")
    print("   Email:    staff1@campus.edu  (or staff2@campus.edu ... staff5@campus.edu)")
    print("   Password: Staff@123")
    print("   Role:     staff")
    print("---------------------------------------------------------")
    print("4. Student / Participant:")
    print("   Email:    student1@campus.edu (or student2@campus.edu ... student5@campus.edu)")
    print("   Password: Student@123")
    print("   Role:     student")
    print("=========================================================\n")

if __name__ == "__main__":
    seed()

