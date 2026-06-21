from sqlalchemy import Column, Integer, String, Float, DateTime, Text, create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker
from datetime import datetime
import os
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./carbon_nudge.db")

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False}  # Required for SQLite
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


class UserProfile(Base):
    """Stores persistent user profile data including XP, level, and streak info."""
    __tablename__ = "user_profiles"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(100), default="EcoWarrior")
    total_xp = Column(Integer, default=0)
    level = Column(Integer, default=1)
    impact_score = Column(Float, default=0.0)  # Cumulative CO2 saved in kg
    current_streak = Column(Integer, default=0)  # Days in a row with activity
    last_active_date = Column(String(20), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class ActivityLog(Base):
    """Logs every eco-action the user takes."""
    __tablename__ = "activity_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, default=1)  # Single-user MVP; extend with FK later
    description = Column(String(500), nullable=False)
    category = Column(String(50), nullable=False)  # transport | diet | energy | consumption
    co2_impact_kg = Column(Float, default=0.0)     # Negative = saved, Positive = emitted
    xp_earned = Column(Integer, default=0)
    timestamp = Column(DateTime, default=datetime.utcnow)
    notes = Column(Text, nullable=True)


class Squad(Base):
    """A team that users can join for social accountability and shared goals."""
    __tablename__ = "squads"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False, unique=True, index=True)
    description = Column(String(500), nullable=True)
    weekly_goal_kg = Column(Float, default=50.0)
    created_at = Column(DateTime, default=datetime.utcnow)


class SquadMember(Base):
    """Links users to squads without changing the existing user profile table."""
    __tablename__ = "squad_members"

    id = Column(Integer, primary_key=True, index=True)
    squad_id = Column(Integer, nullable=False, index=True)
    user_id = Column(Integer, nullable=False, index=True)
    display_name = Column(String(100), nullable=False)
    joined_at = Column(DateTime, default=datetime.utcnow)


class GeneratedNudge(Base):
    """Caches AI-generated nudges so we can display history."""
    __tablename__ = "generated_nudges"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, default=1)
    activity_log_id = Column(Integer, nullable=True)
    mission_title = Column(String(200))
    difficulty = Column(String(20))         # easy | medium | hard | epic
    co2_savings_potential_kg = Column(Float)
    behavioral_nudge_text = Column(Text)
    action_steps = Column(Text)             # Stored as JSON string
    xp_reward = Column(Integer)
    ui_icon_identifier = Column(String(50))
    created_at = Column(DateTime, default=datetime.utcnow)
    is_accepted = Column(Integer, default=0)  # 0 = pending, 1 = accepted, 2 = skipped


def create_tables():
    Base.metadata.create_all(bind=engine)


def get_db():
    """FastAPI dependency that yields a DB session and ensures it's closed."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
