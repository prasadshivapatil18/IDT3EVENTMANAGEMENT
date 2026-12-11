# NexEvent - Institutional Event Management & Staffing Platform

A full-stack, enterprise-grade **Event Management and Staffing Platform** designed primarily for universities, colleges, and educational institutions. 

Built with a **Python FastAPI** backend, **MongoDB** database, and a **React + Tailwind CSS** modern SaaS interface.

---

## 🌟 Key Features

### 1. Four Dedicated User Roles & Portals
- 👑 **Super Admin (`admin@campus.edu` / `Admin@123`)**: Institutional oversight, approve/reject proposed events, visual Recharts analytics, user account management, venue capacity & institutional settings, one-click PDF & CSV exports.
- 🎯 **Event Coordinator (`coordinator@campus.edu` / `Coord@123`)**: Create and schedule events, Python-based intelligent staff recommendation, task delegation on Kanban board, budget tracking, event announcements.
- ⚡ **Staff / Volunteer (`staff1@campus.edu` / `Staff@123`)**: Personalized timetable and shift schedule, camera-based QR code ticket scanning & attendance verification, task kanban checklist.
- 🎓 **Student / Participant (`student1@campus.edu` / `Student@123`)**: Discover campus happenings, 1-click event registration, downloadable pass with encrypted QR badge, submit ratings and reviews.

---

### 2. Intelligent Staff Recommendation Engine
- Custom Python recommendation algorithm that ranks available staff candidates.
- Evaluates:
  1. **Skill Overlap** (Audio/Visual, Stage Lighting, Crowd Control, Networking, etc.)
  2. **Department Alignment**
  3. **Workload Balance Score** (penalizes overburdened staff)
  4. **Schedule Clashing** (cross-checks active assignments)

---

### 3. Automated Conflict Detection Engine
- Validates proposed venue bookings and staff allocations in real time.
- Prevents:
  - Double booking of university auditoriums, halls, or labs.
  - Overlapping staff responsibility assignments.
  - Invalid event start/end date ranges.

---

### 4. QR Code Attendance & Gate Desk
- Real-time QR scanner using device camera (`html5-qrcode`) or manual ticket code verification.
- Enforces single-entry validation (flags and timestamp duplicate scans).
- Live metrics: Total Registered, Checked-In (Present), Absent, and Attendance %.
- Tabular roster with manual check-in toggle and instant CSV download.

---

### 5. Financial Budget & Expense Ledger
- Event-by-event financial tracking with estimated budget ceilings vs. actual expenses.
- Category breakdowns (Logistics, Equipment, Catering, Marketing, Honorarium).
- Recharts visualizations and utilization meters.

---

### 6. Official PDF & CSV Reporting
- Official PDF summary documents generated using **Python ReportLab**.
- Tabular CSV extracts for events, participation, and attendance records.

---

## 🚀 Demo Login Credentials

For quick evaluation, use the one-click demo role switcher on the login page or enter:

| Role | Email | Password | Responsibilities |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@campus.edu` | `Admin@123` | Institutional approvals, reports & system configuration |
| **Coordinator** | `coordinator@campus.edu` | `Coord@123` | Event creation, staff recommendations & budgets |
| **Staff Member** | `staff1@campus.edu` | `Staff@123` | Personal timetable, QR check-in & tasks |
| **Student** | `student1@campus.edu` | `Student@123` | Event registration, tickets & reviews |

*(Additional accounts: `staff2@campus.edu` through `staff5@campus.edu`, `student2@campus.edu` through `student5@campus.edu`)*

---

## 🛠️ Technology Stack

### Backend
- **Python 3.13**
- **FastAPI** (RESTful API architecture)
- **PyMongo** (MongoDB integration)
- **Pydantic v2** (Data validation & schemas)
- **JWT (`python-jose`)** & **Bcrypt** (Secure authentication & hashing)
- **qrcode (`Pillow`)** (Cryptographic QR badge generation)
- **ReportLab** (Official PDF report generation)

### Frontend
- **React.js (Vite)**
- **Tailwind CSS**
- **FullCalendar** (`@fullcalendar/react`, `@fullcalendar/daygrid`, `@fullcalendar/timegrid`)
- **Recharts** (Visual analytics and interactive charts)
- **Lucide React** (Modern iconography)
- **html5-qrcode** (Camera-based QR scanning)

---

## 💻 Local Setup & Execution Guide

### 1. Prerequisites
- Python 3.10+
- Node.js 18+
- MongoDB running locally on port 27017 or a MongoDB Atlas connection string.

### 2. Backend Setup
```bash
# Navigate to backend directory
cd backend

# Create virtual environment (if not already created)
python -m venv venv

# Activate virtual environment
# Windows:
.\venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Seed realistic demo data
python seed_data.py

# Launch FastAPI server
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
API Documentation (Swagger UI): `http://localhost:8000/docs`

### 3. Frontend Setup
```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start Vite development server
npm run dev
```
Frontend App: `http://localhost:5173`

---

## 🌐 Cloud Deployment Guide

### Backend on Render
1. Create a new **Web Service** on [Render](https://render.com).
2. Connect your Git repository.
3. Configure the service:
   - **Environment**: `Python 3`
   - **Root Directory**: `backend`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn main:app --host 0.0.0.0 --port $PORT`
4. Set Environment Variables:
   - `MONGODB_URL`: Your MongoDB Atlas connection URI (`mongodb+srv://...`)
   - `DB_NAME`: `event_platform`
   - `SECRET_KEY`: Random 32+ character hex string
   - `ALGORITHM`: `HS256`
   - `CORS_ORIGINS`: `https://your-frontend.vercel.app`

### Frontend on Vercel
1. Import the repository on [Vercel](https://vercel.com).
2. Set the **Root Directory** to `frontend`.
3. Set Environment Variable:
   - `VITE_API_BASE_URL`: Your Render backend URL (e.g. `https://nexevent-api.onrender.com`)
4. Deploy!

