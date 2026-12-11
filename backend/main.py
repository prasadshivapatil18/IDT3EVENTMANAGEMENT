import os
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from config.settings import settings
from config.database import init_db

# Import all routers
from routers.auth import router as auth_router
from routers.events import router as events_router
from routers.staff import router as staff_router
from routers.tasks import router as tasks_router
from routers.registrations import router as registrations_router
from routers.attendance import router as attendance_router
from routers.budget import router as budget_router
from routers.scheduling import router as scheduling_router
from routers.notifications import router as notifications_router
from routers.communications import router as communications_router
from routers.feedback import router as feedback_router
from routers.analytics import router as analytics_router
from routers.reports import router as reports_router
from routers.users import router as users_router
from routers.settings import router as settings_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize DB indexes and connection on startup
    init_db()
    yield

app = FastAPI(
    title="NexEvent - Campus Event & Staffing Platform API",
    description="Full-stack enterprise event planning, staffing allocation, conflict detection, QR attendance, and analytics API.",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In development allow all; in production configured via settings
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth_router)
app.include_router(events_router)
app.include_router(staff_router)
app.include_router(tasks_router)
app.include_router(registrations_router)
app.include_router(attendance_router)
app.include_router(budget_router)
app.include_router(scheduling_router)
app.include_router(notifications_router)
app.include_router(communications_router)
app.include_router(feedback_router)
app.include_router(analytics_router)
app.include_router(reports_router)
app.include_router(users_router)
app.include_router(settings_router)

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "NexEvent Backend API",
        "version": "1.0.0"
    }

if __name__ == "__main__":
    uvicorn.run("main:app", host=settings.HOST, port=settings.PORT, reload=True)

