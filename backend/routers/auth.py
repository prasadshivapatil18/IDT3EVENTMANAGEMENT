from fastapi import APIRouter, HTTPException, status, Depends
from datetime import datetime, timezone, timedelta
from bson import ObjectId
from config.database import get_db
from schemas.user_schema import (
    UserRegister, UserLogin, UserResponse, TokenResponse,
    PasswordChange, PasswordResetRequest, PasswordResetConfirm,
    UserProfileUpdate
)
from utils.security import get_password_hash, verify_password, create_access_token
from utils.auth_deps import get_current_user

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

def format_user_response(user: dict) -> UserResponse:
    return UserResponse(
        id=str(user["_id"]),
        name=user["name"],
        email=user["email"],
        role=user["role"],
        phone=user.get("phone"),
        department=user.get("department"),
        student_or_staff_id=user.get("student_or_staff_id"),
        avatar=user.get("avatar"),
        is_active=user.get("is_active", True),
        created_at=user.get("created_at")
    )

@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(data: UserRegister):
    db = get_db()
    existing = db.users.find_one({"email": data.email.lower()})
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email address already exists."
        )

    hashed_pw = get_password_hash(data.password)
    user_doc = {
        "name": data.name.strip(),
        "email": data.email.lower().strip(),
        "password": hashed_pw,
        "role": data.role.value,
        "phone": data.phone,
        "department": data.department,
        "student_or_staff_id": data.student_or_staff_id,
        "avatar": f"https://api.dicebear.com/7.x/avataaars/svg?seed={data.name.replace(' ', '')}",
        "is_active": True,
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }

    result = db.users.insert_one(user_doc)
    user_id = str(result.inserted_id)
    user_doc["_id"] = result.inserted_id

    # If role is staff, automatically create default staff profile
    if data.role.value == "staff":
        db.staff_profiles.insert_one({
            "user_id": user_id,
            "department": data.department or "General Operations",
            "designation": "Staff Specialist",
            "skills": ["Event Logistics", "Crowd Management"],
            "areas_of_expertise": ["Logistics"],
            "availability_status": "available",
            "max_concurrent_events": 3,
            "created_at": datetime.now(timezone.utc)
        })

    token = create_access_token(data={"sub": user_id, "role": data.role.value, "email": data.email.lower()})
    return TokenResponse(
        access_token=token,
        token_type="bearer",
        user=format_user_response(user_doc)
    )

@router.post("/login", response_model=TokenResponse)
def login(data: UserLogin):
    db = get_db()
    user = db.users.find_one({"email": data.email.lower().strip()})
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password."
        )

    if not verify_password(data.password, user["password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password."
        )

    if not user.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated. Contact an administrator."
        )

    token = create_access_token(data={"sub": str(user["_id"]), "role": user["role"], "email": user["email"]})
    return TokenResponse(
        access_token=token,
        token_type="bearer",
        user=format_user_response(user)
    )

@router.get("/me", response_model=UserResponse)
def get_me(current_user: dict = Depends(get_current_user)):
    return format_user_response(current_user)

@router.put("/me", response_model=UserResponse)
def update_profile(data: UserProfileUpdate, current_user: dict = Depends(get_current_user)):
    db = get_db()
    user_id = ObjectId(current_user["id"])
    
    update_fields = {"updated_at": datetime.now(timezone.utc)}
    if data.name is not None:
        update_fields["name"] = data.name.strip()
    if data.phone is not None:
        update_fields["phone"] = data.phone.strip()
    if data.department is not None:
        update_fields["department"] = data.department.strip()
    if data.avatar is not None:
        update_fields["avatar"] = data.avatar.strip()

    db.users.update_one({"_id": user_id}, {"$set": update_fields})

    # If user is staff, also update staff profile
    if current_user["role"] == "staff":
        staff_update = {}
        if data.designation is not None:
            staff_update["designation"] = data.designation
        if data.department is not None:
            staff_update["department"] = data.department
        if data.skills is not None:
            staff_update["skills"] = data.skills
        if data.availability_status is not None:
            staff_update["availability_status"] = data.availability_status
        if staff_update:
            db.staff_profiles.update_one({"user_id": current_user["id"]}, {"$set": staff_update}, upsert=True)

    updated_user = db.users.find_one({"_id": user_id})
    return format_user_response(updated_user)

@router.post("/change-password")
def change_password(data: PasswordChange, current_user: dict = Depends(get_current_user)):
    db = get_db()
    user = db.users.find_one({"_id": ObjectId(current_user["id"])})
    if not verify_password(data.old_password, user["password"]):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect."
        )

    new_hash = get_password_hash(data.new_password)
    db.users.update_one({"_id": ObjectId(current_user["id"])}, {"$set": {"password": new_hash, "updated_at": datetime.now(timezone.utc)}})
    return {"message": "Password updated successfully."}

@router.post("/forgot-password")
def forgot_password(data: PasswordResetRequest):
    db = get_db()
    user = db.users.find_one({"email": data.email.lower().strip()})
    if not user:
        # Prevent email enumeration: return standard response
        return {"message": "If this email exists in our records, a reset token has been generated."}
    
    # Generate reset token valid for 30 minutes
    reset_token = create_access_token(data={"sub": str(user["_id"]), "purpose": "reset_password"}, expires_delta=timedelta(minutes=30))
    # In production would email; for testing we return or persist
    db.users.update_one({"_id": user["_id"]}, {"$set": {"reset_token": reset_token}})
    return {
        "message": "Password reset token generated successfully.",
        "demo_reset_token": reset_token
    }

@router.post("/reset-password")
def reset_password(data: PasswordResetConfirm):
    from utils.security import decode_token
    payload = decode_token(data.token)
    if payload.get("purpose") != "reset_password":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid token for password reset.")
    
    user_id = payload.get("sub")
    db = get_db()
    user = db.users.find_one({"_id": ObjectId(user_id), "email": data.email.lower().strip()})
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    new_hash = get_password_hash(data.new_password)
    db.users.update_one({"_id": ObjectId(user_id)}, {"$set": {"password": new_hash, "reset_token": None, "updated_at": datetime.now(timezone.utc)}})
    return {"message": "Password has been reset successfully. You can now login with your new password."}

