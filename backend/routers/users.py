from fastapi import APIRouter, HTTPException, status, Depends, Query
from typing import List, Optional
from bson import ObjectId
from config.database import get_db
from schemas.user_schema import UserResponse, UserRole
from utils.auth_deps import require_super_admin
from routers.auth import format_user_response

router = APIRouter(prefix="/api/users", tags=["User Management"])

@router.get("", response_model=List[UserResponse])
def list_users(
    role: Optional[str] = None,
    department: Optional[str] = None,
    search: Optional[str] = None,
    current_user: dict = Depends(require_super_admin)
):
    db = get_db()
    query = {}
    if role and role != "all":
        query["role"] = role
    if department and department != "all":
        query["department"] = {"$regex": department, "$options": "i"}
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"email": {"$regex": search, "$options": "i"}},
            {"student_or_staff_id": {"$regex": search, "$options": "i"}}
        ]

    users = list(db.users.find(query).sort("created_at", -1))
    return [format_user_response(u) for u in users]

@router.patch("/{user_id}/status")
def toggle_user_status(user_id: str, is_active: bool, current_user: dict = Depends(require_super_admin)):
    db = get_db()
    try:
        user = db.users.find_one({"_id": ObjectId(user_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid user ID")
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Cannot deactivate self
    if str(user["_id"]) == current_user["id"]:
        raise HTTPException(status_code=400, detail="You cannot deactivate your own Super Admin account.")

    db.users.update_one({"_id": ObjectId(user_id)}, {"$set": {"is_active": is_active}})
    return {"message": f"User account has been {'activated' if is_active else 'deactivated'}."}

@router.patch("/{user_id}/role")
def update_user_role(user_id: str, role: UserRole, current_user: dict = Depends(require_super_admin)):
    db = get_db()
    try:
        user = db.users.find_one({"_id": ObjectId(user_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid user ID")
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    db.users.update_one({"_id": ObjectId(user_id)}, {"$set": {"role": role.value}})
    return {"message": f"User role updated to '{role.value}' successfully."}

