import json
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from models import SessionLocal, UserProfile, ActivityLog, GeneratedNudge, create_tables

def seed_db():
    create_tables()
    db = SessionLocal()

    # Create profile
    profile = db.query(UserProfile).filter(UserProfile.id == 1).first()
    if not profile:
        profile = UserProfile(id=1, username="EcoWarrior", total_xp=2450, level=5, impact_score=45.2, current_streak=4, last_active_date=datetime.utcnow().date().isoformat())
        db.add(profile)
    else:
        profile.total_xp = 2450
        profile.level = 5
        profile.impact_score = 45.2
        profile.current_streak = 4
        profile.last_active_date = datetime.utcnow().date().isoformat()

    db.query(ActivityLog).delete()
    db.query(GeneratedNudge).delete()

    # Create activity logs over the past week
    today = datetime.utcnow()
    activities = [
        {"desc": "Biked to work", "cat": "transport", "co2": -2.5, "xp": 75, "days_ago": 0},
        {"desc": "Ate a vegan lunch", "cat": "diet", "co2": -1.2, "xp": 36, "days_ago": 0},
        {"desc": "Turned off AC for 4 hours", "cat": "energy", "co2": -1.8, "xp": 54, "days_ago": 1},
        {"desc": "Carpool instead of driving", "cat": "transport", "co2": -3.0, "xp": 90, "days_ago": 1},
        {"desc": "Bought second-hand clothes", "cat": "consumption", "co2": -5.0, "xp": 150, "days_ago": 2},
        {"desc": "Used reusable coffee cup", "cat": "consumption", "co2": -0.2, "xp": 10, "days_ago": 3},
        {"desc": "Took public transit", "cat": "transport", "co2": -4.1, "xp": 123, "days_ago": 4},
        {"desc": "Meatless Monday dinner", "cat": "diet", "co2": -1.5, "xp": 45, "days_ago": 5},
        {"desc": "Installed LED bulbs", "cat": "energy", "co2": -6.0, "xp": 180, "days_ago": 6},
    ]

    for act in activities:
        log_time = today - timedelta(days=act["days_ago"])
        db.add(ActivityLog(
            user_id=1,
            description=act["desc"],
            category=act["cat"],
            co2_impact_kg=act["co2"],
            xp_earned=act["xp"],
            timestamp=log_time,
            notes="Seeded data"
        ))

    # Create a nudge
    nudge = GeneratedNudge(
        user_id=1,
        mission_title="Operation: Vampire Drain",
        difficulty="medium",
        co2_savings_potential_kg=3.5,
        behavioral_nudge_text="Did you know appliances use energy even when turned off? Unplug 3 idle devices tonight.",
        action_steps=json.dumps([
            "Locate appliances you rarely use (e.g., guest room TV, microwave).",
            "Unplug them directly from the wall.",
            "Save roughly 5-10% on your next electricity bill!"
        ]),
        xp_reward=150,
        ui_icon_identifier="Zap",
        is_accepted=0
    )
    db.add(nudge)

    db.commit()
    db.close()
    print("Database seeded successfully!")

if __name__ == "__main__":
    seed_db()
