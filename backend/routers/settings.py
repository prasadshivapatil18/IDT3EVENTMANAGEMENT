from fastapi import APIRouter, HTTPException, status, Depends
from typing import List, Optional, Dict, Any
from pydantic import BaseModel
from config.database import get_db
from utils.auth_deps import get_current_user, require_super_admin

router = APIRouter(prefix="/api/settings", tags=["Institution Settings"])

class InstitutionSettingsModel(BaseModel):
    institution_name: str = "Apex Institute of Technology & Science"
    tagline: str = "Excellence in Innovation & Campus Life"
    contact_email: str = "events@apexinstitute.edu"
    contact_phone: str = "+1 (555) 234-5678"
    website: str = "https://apexinstitute.edu"
    address: str = "400 Campus Parkway, Tech Valley"
    default_currency: str = "USD"
    timezone: str = "UTC"

class VenueModel(BaseModel):
    name: str
    capacity: int
    location: str
    amenities: List[str] = []

@router.get("")
def get_institution_settings(current_user: dict = Depends(get_current_user)):
    db = get_db()
    settings_doc = db.settings.find_one({"type": "institution"})
    if not settings_doc:
        default_settings = {
            "type": "institution",
            "institution_name": "Apex Institute of Technology & Science",
            "tagline": "Excellence in Innovation & Campus Life",
            "contact_email": "events@apexinstitute.edu",
            "contact_phone": "+1 (555) 234-5678",
            "website": "https://apexinstitute.edu",
            "address": "400 Campus Parkway, Tech Valley",
            "default_currency": "USD",
            "timezone": "UTC"
        }
        db.settings.insert_one(default_settings)
        return default_settings
    
    settings_doc["id"] = str(settings_doc["_id"])
    del settings_doc["_id"]
    return settings_doc

@router.put("")
def update_institution_settings(data: InstitutionSettingsModel, current_user: dict = Depends(require_super_admin)):
    db = get_db()
    db.settings.update_one(
        {"type": "institution"},
        {"$set": data.model_dump()},
        upsert=True
    )
    return {"message": "Institution configuration saved successfully."}

@router.get("/venues")
def list_venues(current_user: dict = Depends(get_current_user)):
    db = get_db()
    venues = list(db.venues.find())
    if not venues:
        default_venues = [
            {"name": "Grand University Auditorium", "capacity": 1200, "location": "Main Campus Block A", "amenities": ["Audio/Visual", "Stage Lighting", "AC"]},
            {"name": "Tech Seminar Hall 1", "capacity": 250, "location": "Computer Science Wing", "amenities": ["Projector", "Podium Mic", "High-speed Wi-Fi"]},
            {"name": "Open Air Amphitheatre", "capacity": 2500, "location": "Central Quad", "amenities": ["Open Stage", "Acoustic Walls"]},
            {"name": "Indoor Sports Complex", "capacity": 800, "location": "Athletics Pavilion", "amenities": ["Courts", "Locker Rooms", "Bleachers"]},
            {"name": "Innovation & Robotics Lab", "capacity": 100, "location": "R&D Centre 2nd Floor", "amenities": ["Workstations", "3D Printers", "Soldering Stations"]},
            {"name": "Conference Hall B", "capacity": 150, "location": "Administrative Building", "amenities": ["Video Conference", "Round Tables", "Smart Screen"]}
        ]
        db.venues.insert_many(default_venues)
        venues = list(db.venues.find())

    return [{"id": str(v["_id"]), "name": v["name"], "capacity": v["capacity"], "location": v.get("location", ""), "amenities": v.get("amenities", [])} for v in venues]

@router.post("/venues")
def add_venue(data: VenueModel, current_user: dict = Depends(require_super_admin)):
    db = get_db()
    result = db.venues.insert_one(data.model_dump())
    return {"message": "Venue added successfully", "id": str(result.inserted_id)}

@router.get("/departments")
def list_departments(current_user: dict = Depends(get_current_user)):
    return [
        "Computer Science & Engineering",
        "Electronics & Communication",
        "Mechanical Engineering",
        "Biotechnology",
        "Business Administration & MBA",
        "Design & Media Arts",
        "Student Affairs & Cultural Council",
        "Athletics & Physical Education"
    ]

