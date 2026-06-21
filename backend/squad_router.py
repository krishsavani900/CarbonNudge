"""Squad Router - team-based social accountability and leaderboards."""

from datetime import date, datetime, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session

from models import ActivityLog, Squad, SquadMember, UserProfile, get_db

router = APIRouter()

DEFAULT_SQUADS = (
    {
        "name": "Engineering Dept",
        "description": "Prototype crew optimizing product decisions and shipping cleaner defaults.",
        "weekly_goal_kg": 50.0,
    },
    {
        "name": "Floor 3 Hostel",
        "description": "Dorm energy savers, shared rides, and meal-swap champions.",
        "weekly_goal_kg": 50.0,
    },
    {
        "name": "Remote Crew",
        "description": "Distributed teammates reducing travel emissions and nudging habits from anywhere.",
        "weekly_goal_kg": 50.0,
    },
)


class SquadOut(BaseModel):
    id: int
    name: str
    description: Optional[str]
    weekly_goal_kg: float


class SquadListItem(SquadOut):
    member_count: int
    weekly_saved_kg: float
    is_joined: bool


class LeaderboardMember(BaseModel):
    user_id: int
    display_name: str
    total_xp: int
    level: int
    impact_score: float
    weekly_saved_kg: float


class SquadLeaderboardResponse(BaseModel):
    squad: SquadOut
    collective_saved_kg: float
    weekly_goal_kg: float
    goal_progress_percent: float
    members: list[LeaderboardMember]


class JoinSquadRequest(BaseModel):
    squad_id: int = Field(gt=0)
    user_id: int = Field(default=1, gt=0)
    display_name: str = Field(min_length=2, max_length=100)


class JoinSquadResponse(BaseModel):
    message: str
    squad: SquadOut
    current_member_count: int
    leaderboard: SquadLeaderboardResponse


def _seed_default_squads(db: Session) -> None:
    for squad_data in DEFAULT_SQUADS:
        exists = db.query(Squad).filter(Squad.name == squad_data["name"]).first()
        if not exists:
            db.add(Squad(**squad_data))
    db.commit()


def _ensure_default_squad(db: Session) -> Squad:
    _seed_default_squads(db)
    squad = db.query(Squad).filter(Squad.name == "Engineering Dept").first()
    if not squad:
        squad = Squad(
            name="Engineering Dept",
            description="Default carbon-reduction squad for the prototype.",
            weekly_goal_kg=50.0,
        )
        db.add(squad)
        db.commit()
        db.refresh(squad)

    profile = db.query(UserProfile).filter(UserProfile.id == 1).first()
    if not profile:
        profile = UserProfile(id=1, username="EcoWarrior")
        db.add(profile)
        db.commit()
        db.refresh(profile)

    member = (
        db.query(SquadMember)
        .filter(SquadMember.squad_id == squad.id, SquadMember.user_id == profile.id)
        .first()
    )
    if not member:
        db.add(
            SquadMember(
                squad_id=squad.id,
                user_id=profile.id,
                display_name=profile.username,
            )
        )
        db.commit()

    return squad


def _get_or_create_profile(db: Session, user_id: int = 1, display_name: str = "EcoWarrior") -> UserProfile:
    profile = db.query(UserProfile).filter(UserProfile.id == user_id).first()
    if not profile:
        profile = UserProfile(id=user_id, username=display_name)
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


def _build_leaderboard(db: Session, squad: Squad) -> SquadLeaderboardResponse:
    week_start = datetime.combine(date.today() - timedelta(days=6), datetime.min.time())

    rows = (
        db.query(
            SquadMember.user_id,
            SquadMember.display_name,
            UserProfile.total_xp,
            UserProfile.level,
            UserProfile.impact_score,
            func.coalesce(func.sum(ActivityLog.co2_impact_kg), 0.0).label("weekly_co2"),
        )
        .join(UserProfile, UserProfile.id == SquadMember.user_id)
        .outerjoin(
            ActivityLog,
            (ActivityLog.user_id == SquadMember.user_id)
            & (ActivityLog.timestamp >= week_start),
        )
        .filter(SquadMember.squad_id == squad.id)
        .group_by(
            SquadMember.user_id,
            SquadMember.display_name,
            UserProfile.total_xp,
            UserProfile.level,
            UserProfile.impact_score,
        )
        .order_by(UserProfile.total_xp.desc())
        .all()
    )

    members = []
    collective_saved = 0.0
    for row in rows:
        weekly_saved = round(abs(min(float(row.weekly_co2 or 0.0), 0.0)), 2)
        collective_saved += weekly_saved
        members.append(
            LeaderboardMember(
                user_id=row.user_id,
                display_name=row.display_name,
                total_xp=row.total_xp,
                level=row.level,
                impact_score=round(row.impact_score, 2),
                weekly_saved_kg=weekly_saved,
            )
        )

    collective_saved = round(collective_saved, 2)
    progress = round(min(100.0, (collective_saved / squad.weekly_goal_kg) * 100), 1)

    return SquadLeaderboardResponse(
        squad=SquadOut(
            id=squad.id,
            name=squad.name,
            description=squad.description,
            weekly_goal_kg=squad.weekly_goal_kg,
        ),
        collective_saved_kg=collective_saved,
        weekly_goal_kg=squad.weekly_goal_kg,
        goal_progress_percent=progress,
        members=members,
    )


@router.get("/list", response_model=list[SquadListItem])
def list_squads(user_id: int = Query(default=1, ge=1), db: Session = Depends(get_db)):
    """Return available squads and whether the user is already on them."""
    profile = _get_or_create_profile(db, user_id=user_id)
    _seed_default_squads(db)

    joined_ids = {
        member.squad_id
        for member in db.query(SquadMember).filter(SquadMember.user_id == profile.id).all()
    }
    items: list[SquadListItem] = []
    for squad in db.query(Squad).order_by(Squad.name.asc()).all():
        leaderboard = _build_leaderboard(db, squad)
        items.append(
            SquadListItem(
                id=squad.id,
                name=squad.name,
                description=squad.description,
                weekly_goal_kg=squad.weekly_goal_kg,
                member_count=len(leaderboard.members),
                weekly_saved_kg=leaderboard.collective_saved_kg,
                is_joined=squad.id in joined_ids,
            )
        )
    return items


@router.post("/join", response_model=JoinSquadResponse)
def join_squad(payload: JoinSquadRequest, db: Session = Depends(get_db)):
    """Join or switch to a squad for the current user."""
    display_name = payload.display_name.strip()
    if not display_name:
        raise HTTPException(status_code=422, detail="Display name is required")

    _seed_default_squads(db)
    profile = _get_or_create_profile(db, user_id=payload.user_id, display_name=display_name)
    squad = db.query(Squad).filter(Squad.id == payload.squad_id).first()
    if not squad:
        raise HTTPException(status_code=404, detail="Squad not found")

    existing_membership = db.query(SquadMember).filter(SquadMember.user_id == profile.id).first()
    if existing_membership:
        existing_membership.squad_id = squad.id
        existing_membership.display_name = display_name
    else:
        db.add(
            SquadMember(
                squad_id=squad.id,
                user_id=profile.id,
                display_name=display_name,
            )
        )
    profile.username = display_name
    db.commit()

    leaderboard = _build_leaderboard(db, squad)
    current_member_count = len(leaderboard.members)

    return JoinSquadResponse(
        message=f"Joined {squad.name}",
        squad=SquadOut(
            id=squad.id,
            name=squad.name,
            description=squad.description,
            weekly_goal_kg=squad.weekly_goal_kg,
        ),
        current_member_count=current_member_count,
        leaderboard=leaderboard,
    )


@router.get("/leaderboard", response_model=SquadLeaderboardResponse)
def squad_leaderboard(
    squad_id: Optional[int] = Query(default=None, gt=0),
    db: Session = Depends(get_db),
):
    """Return members ranked by XP, plus the squad's weekly CO2 progress."""
    _seed_default_squads(db)
    squad = db.query(Squad).filter(Squad.id == squad_id).first() if squad_id else None
    if not squad:
        squad = _ensure_default_squad(db)
    return _build_leaderboard(db, squad)
