"""
Activity Router — CRUD for activity logs and user profile.
"""

import json
from datetime import datetime, date, timedelta
from typing import Optional, Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from models import ActivityLog, UserProfile, get_db

router = APIRouter()


# ---------------------------------------------------------------------------
# Pydantic schemas
# ---------------------------------------------------------------------------

class ActivityCreate(BaseModel):
    description: str = Field(min_length=1, max_length=500)
    category: Literal["transport", "diet", "energy", "consumption"]
    co2_impact_kg: float   # Negative = saved CO₂; positive = emitted
    user_id: int = Field(default=1, gt=0)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ActivityOut(BaseModel):
    id: int
    description: str
    category: str
    co2_impact_kg: float
    xp_earned: int
    timestamp: str
    notes: Optional[str]

    class Config:
        from_attributes = True


class ActivityLogResponse(BaseModel):
    activity_id: int
    xp_earned: int
    total_xp: int
    level: int
    current_streak: int
    impact_score: float


class UserProfileOut(BaseModel):
    id: int
    username: str
    total_xp: int
    level: int
    impact_score: float
    current_streak: int

    class Config:
        from_attributes = True


# ---------------------------------------------------------------------------
# CO₂ → XP conversion helper
# ---------------------------------------------------------------------------

def _calculate_xp(co2_impact_kg: float) -> int:
    """Award XP based on how much CO₂ was saved (negative impact = saved)."""
    saved = abs(min(co2_impact_kg, 0))  # only credit savings
    return max(10, int(saved * 30))     # 30 XP per kg saved, minimum 10


def _ensure_profile(db: Session, user_id: int = 1) -> UserProfile:
    """Get or create the user profile (single-user MVP)."""
    profile = db.query(UserProfile).filter(UserProfile.id == user_id).first()
    if not profile:
        profile = UserProfile(id=user_id, username="EcoWarrior")
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@router.post("/log", response_model=ActivityLogResponse)
def log_activity(payload: ActivityCreate, db: Session = Depends(get_db)):
    """Log a new eco-activity and update user XP and impact score."""
    description = payload.description.strip()
    if not description:
        raise HTTPException(status_code=422, detail="Description is required")

    notes = payload.notes.strip() if payload.notes else None
    if notes == "":
        notes = None
    xp = _calculate_xp(payload.co2_impact_kg)

    entry = ActivityLog(
        user_id=payload.user_id,
        description=description,
        category=payload.category,
        co2_impact_kg=payload.co2_impact_kg,
        xp_earned=xp,
        notes=notes,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)

    # Update streak & profile
    profile = _ensure_profile(db, payload.user_id)
    today_str = date.today().isoformat()

    if profile.last_active_date == today_str:
        pass  # Already active today — streak unchanged
    elif profile.last_active_date == (date.today() - timedelta(days=1)).isoformat():
        profile.current_streak += 1
    else:
        profile.current_streak = 1

    profile.last_active_date = today_str
    profile.total_xp += xp
    profile.level = max(1, profile.total_xp // 500 + 1)
    profile.impact_score += abs(min(payload.co2_impact_kg, 0))  # accumulate savings
    db.commit()

    return {
        "activity_id": entry.id,
        "xp_earned": xp,
        "total_xp": profile.total_xp,
        "level": profile.level,
        "current_streak": profile.current_streak,
        "impact_score": profile.impact_score,
    }


@router.get("/history", response_model=list[ActivityOut])
def activity_history(
    user_id: int = Query(default=1, ge=1),
    limit: int = Query(default=30, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """Return the last N activity logs for a user."""
    logs = (
        db.query(ActivityLog)
        .filter(ActivityLog.user_id == user_id)
        .order_by(ActivityLog.timestamp.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": log.id,
            "description": log.description,
            "category": log.category,
            "co2_impact_kg": log.co2_impact_kg,
            "xp_earned": log.xp_earned,
            "timestamp": log.timestamp.isoformat(),
            "notes": log.notes,
        }
        for log in logs
    ]


@router.get("/weekly-stats")
def weekly_stats(user_id: int = Query(default=1, ge=1), db: Session = Depends(get_db)):
    """
    Return daily CO₂ savings for the last 7 days.
    Used by the dashboard chart component.
    """
    from sqlalchemy import func

    results = (
        db.query(
            func.date(ActivityLog.timestamp).label("day"),
            func.sum(ActivityLog.co2_impact_kg).label("total_co2"),
        )
        .filter(ActivityLog.user_id == user_id)
        .group_by(func.date(ActivityLog.timestamp))
        .order_by(func.date(ActivityLog.timestamp).desc())
        .limit(7)
        .all()
    )

    # Build a 7-day list (fill missing days with 0)
    from datetime import timedelta
    today = date.today()
    days = {(today - timedelta(days=i)).isoformat(): 0.0 for i in range(6, -1, -1)}
    for row in results:
        day_key = str(row.day)
        if day_key in days:
            # Negative co2 = savings → we display as positive savings
            days[day_key] = abs(min(row.total_co2, 0))

    return [
        {"date": k, "co2_saved_kg": round(v, 2), "label": datetime.fromisoformat(k).strftime("%a")}
        for k, v in days.items()
    ]


@router.get("/profile", response_model=UserProfileOut)
def get_profile(user_id: int = Query(default=1, ge=1), db: Session = Depends(get_db)):
    """Fetch the user profile, creating it on first call."""
    profile = _ensure_profile(db, user_id)
    return {
        "id": profile.id,
        "username": profile.username,
        "total_xp": profile.total_xp,
        "level": profile.level,
        "impact_score": round(profile.impact_score, 2),
        "current_streak": profile.current_streak,
    }
