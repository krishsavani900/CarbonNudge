"""
AI Insights Router — /api/generate-nudge
Uses OpenAI to produce a structured JSON nudge/mission for the user.
Falls back to a deterministic mock response if no API key is configured.
"""

import json
import os
import random
from typing import Optional, Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from models import GeneratedNudge, ActivityLog, get_db
from relatable_engine import generate_relatable_insight

router = APIRouter()


# ---------------------------------------------------------------------------
# Pydantic schemas
# ---------------------------------------------------------------------------

class NudgeRequest(BaseModel):
    activity_description: str = Field(min_length=3, max_length=500)
    category: Literal["transport", "diet", "energy", "consumption"]
    user_id: int = Field(default=1, gt=0)
    activity_log_id: Optional[int] = None


class NudgeResponse(BaseModel):
    mission_title: str
    difficulty: str                     # easy | medium | hard | epic
    co2_savings_potential_kg: float
    behavioral_nudge_text: str
    action_steps: list[str]
    xp_reward: int
    ui_icon_identifier: str             # e.g. "leaf", "bike", "zap", "recycle"
    nudge_id: Optional[int] = None


class RelatableInsightRequest(BaseModel):
    co2_kg: float = Field()


class RelatableInsightResponse(BaseModel):
    co2_kg: float
    comparison: str
    equivalent_metric: str
    emotional_frame: str


class DecisionNudgeRequest(BaseModel):
    intent: str = Field(min_length=8, max_length=500)
    user_id: int = Field(default=1, gt=0)


class DecisionNudgeResponse(BaseModel):
    detected_choice: str
    suggested_swap: str
    estimated_co2_saved_kg: float
    nudge_text: str
    accept_button_label: str
    category: Literal["transport", "diet", "energy", "consumption"]


# ---------------------------------------------------------------------------
# Deterministic fallback nudges (used when OPENAI_API_KEY is absent / invalid)
# ---------------------------------------------------------------------------

FALLBACK_NUDGES = {
    "transport": [
        {
            "mission_title": "🚲 Two-Wheel Warrior",
            "difficulty": "medium",
            "co2_savings_potential_kg": 2.4,
            "behavioral_nudge_text": "Every car trip under 5 km you replace with cycling saves roughly 1 kg of CO₂. You just proved you can do it — keep that momentum going tomorrow!",
            "action_steps": [
                "Identify your next 3 car trips under 5 km",
                "Download a cycling route app (Komoot/Google Maps cycling mode)",
                "Share your route with a friend to stay accountable",
            ],
            "xp_reward": 120,
            "ui_icon_identifier": "bike",
        }
    ],
    "diet": [
        {
            "mission_title": "🥗 Plant-Power Protocol",
            "difficulty": "easy",
            "co2_savings_potential_kg": 1.7,
            "behavioral_nudge_text": "Replacing one beef meal with a plant-based alternative saves ~1.7 kg CO₂ — equivalent to driving 10 km. Small swaps compound into massive change.",
            "action_steps": [
                "Try one fully plant-based meal today",
                "Explore a new plant-based recipe (legumes, tofu, tempeh)",
                "Challenge a friend to a 'Meatless Monday' streak",
            ],
            "xp_reward": 80,
            "ui_icon_identifier": "leaf",
        }
    ],
    "energy": [
        {
            "mission_title": "⚡ Phantom Load Slayer",
            "difficulty": "easy",
            "co2_savings_potential_kg": 0.5,
            "behavioral_nudge_text": "Standby power ('phantom load') can account for 10% of home electricity. Unplugging idle devices is the easiest CO₂ win there is.",
            "action_steps": [
                "Audit all plugged-in devices not in active use",
                "Install smart power strips in your entertainment/work setup",
                "Set your PC/monitor to sleep after 5 minutes of inactivity",
            ],
            "xp_reward": 60,
            "ui_icon_identifier": "zap",
        }
    ],
    "consumption": [
        {
            "mission_title": "♻️ Second-Life Champion",
            "difficulty": "hard",
            "co2_savings_potential_kg": 3.1,
            "behavioral_nudge_text": "Manufacturing new clothes emits 10x more CO₂ than wearing what you have. Before buying new, explore thrift stores, swap events, or repair options.",
            "action_steps": [
                "List 3 items you can repair instead of replace this month",
                "Join a local clothing swap or use a resale platform (Vinted, Depop)",
                "Delay a planned purchase by 48 hours to test if you still need it",
            ],
            "xp_reward": 150,
            "ui_icon_identifier": "recycle",
        }
    ],
}


def _get_fallback_nudge(category: str) -> dict:
    """Return a random fallback nudge for the given category."""
    options = FALLBACK_NUDGES.get(category.lower(), FALLBACK_NUDGES["transport"])
    return random.choice(options)


# ---------------------------------------------------------------------------
# OpenAI helper
# ---------------------------------------------------------------------------

SYSTEM_PROMPT = """You are an expert behavioral coach and climate scientist embedded in a gamified carbon-footprint app.
Your job: given a user's recent eco-activity, generate a motivating follow-up MISSION (quest card) that nudges them toward the next impactful action.

You MUST respond with ONLY valid JSON matching this exact schema — no markdown fences, no extra keys:
{
  "mission_title": "string (emoji + punchy title, max 60 chars)",
  "difficulty": "easy | medium | hard | epic",
  "co2_savings_potential_kg": float,
  "behavioral_nudge_text": "2-3 sentences. Be specific, uplifting, and data-grounded.",
  "action_steps": ["step 1", "step 2", "step 3"],
  "xp_reward": integer (40-200, calibrated to difficulty),
  "ui_icon_identifier": "one of: leaf | bike | zap | recycle | droplet | sun | globe | flame"
}"""


async def _call_openai(activity_description: str, category: str) -> dict:
    """Call the OpenAI Chat Completions API and parse the JSON response."""
    try:
        from openai import AsyncOpenAI
        client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))

        user_message = (
            f"The user just logged this eco-activity:\n"
            f"Category: {category}\n"
            f"Description: {activity_description}\n\n"
            f"Generate the next mission JSON for them."
        )

        response = await client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user_message},
            ],
            temperature=0.8,
            max_tokens=500,
            response_format={"type": "json_object"},
        )

        raw = response.choices[0].message.content
        return json.loads(raw)

    except Exception as exc:
        print(f"[ai_insights] OpenAI call failed: {exc}. Using fallback.")
        return _get_fallback_nudge(category)


DECISION_SYSTEM_PROMPT = """You are a behavioral climate coach inside a real-time decision simulator.
The user is describing something they are planning to do. Intercept the choice before it happens with one practical, gentle lower-carbon swap.

Return ONLY valid JSON matching this schema:
{
  "detected_choice": "short summary of the user's plan",
  "suggested_swap": "specific lower-carbon alternative",
  "estimated_co2_saved_kg": float,
  "nudge_text": "2 friendly sentences with one relatable comparison",
  "accept_button_label": "short action label",
  "category": "transport | diet | energy | consumption"
}

Rules:
- Be specific and realistic.
- Do not shame the user.
- If the user's plan is already sustainable, suggest a small next improvement.
- Keep estimated_co2_saved_kg between 0.1 and 20.
"""


def _fallback_decision_nudge(intent: str) -> dict:
    normalized = intent.lower()
    if any(word in normalized for word in ["burger", "beef", "steak", "meat"]):
        return {
            "detected_choice": intent[:120],
            "suggested_swap": "Try a black bean or paneer burger instead",
            "estimated_co2_saved_kg": 3.5,
            "nudge_text": "A plant-forward burger can save about 3.5 kg CO2. That is roughly like avoiding an 8.8 mile car trip.",
            "accept_button_label": "Accept lunch swap",
            "category": "diet",
        }
    if any(word in normalized for word in ["uber", "drive", "car", "cab", "taxi"]):
        return {
            "detected_choice": intent[:120],
            "suggested_swap": "Use metro, bus, carpool, or bike for this trip",
            "estimated_co2_saved_kg": 2.2,
            "nudge_text": "Switching this trip can save about 2.2 kg CO2. That is like skipping the emissions from driving 5.5 miles.",
            "accept_button_label": "Choose lower-carbon route",
            "category": "transport",
        }
    if any(word in normalized for word in ["ac", "air conditioner", "laundry", "heater", "electric"]):
        return {
            "detected_choice": intent[:120],
            "suggested_swap": "Raise AC by 2 degrees or delay heavy appliance use",
            "estimated_co2_saved_kg": 1.1,
            "nudge_text": "This small energy shift can save about 1.1 kg CO2. That is close to 130 phone charges.",
            "accept_button_label": "Take energy-saving option",
            "category": "energy",
        }
    return {
        "detected_choice": intent[:120],
        "suggested_swap": "Delay the purchase and check a second-hand or shared option first",
        "estimated_co2_saved_kg": 1.4,
        "nudge_text": "Trying a reuse-first option can save about 1.4 kg CO2. That is like avoiding a short 3.5 mile drive.",
        "accept_button_label": "Try the lower-impact option",
        "category": "consumption",
    }


async def _call_decision_openai(intent: str) -> dict:
    try:
        from openai import AsyncOpenAI

        client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))
        response = await client.chat.completions.create(
            model=os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
            messages=[
                {"role": "system", "content": DECISION_SYSTEM_PROMPT},
                {"role": "user", "content": intent},
            ],
            temperature=0.55,
            max_tokens=350,
            response_format={"type": "json_object"},
        )
        raw = response.choices[0].message.content or "{}"
        data = json.loads(raw)
        data["estimated_co2_saved_kg"] = max(
            0.1, min(20.0, float(data["estimated_co2_saved_kg"]))
        )
        return data
    except Exception as exc:
        print(f"[decision_nudge] OpenAI call failed: {exc}. Using fallback.")
        return _fallback_decision_nudge(intent)


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@router.post("/generate-nudge", response_model=NudgeResponse)
async def generate_nudge(payload: NudgeRequest, db: Session = Depends(get_db)):
    """
    Generate an AI-powered mission nudge based on the user's latest activity.
    Falls back gracefully if OpenAI is unavailable.
    """
    api_key = os.getenv("OPENAI_API_KEY", "")
    activity_description = payload.activity_description.strip()
    if not activity_description:
        raise HTTPException(status_code=422, detail="Activity description is required")
    if api_key and api_key != "sk-your-openai-api-key-here":
        nudge_data = await _call_openai(activity_description, payload.category)
    else:
        nudge_data = _get_fallback_nudge(payload.category)

    # Persist the nudge to DB for history tracking
    db_nudge = GeneratedNudge(
        user_id=payload.user_id,
        activity_log_id=payload.activity_log_id,
        mission_title=nudge_data["mission_title"],
        difficulty=nudge_data["difficulty"],
        co2_savings_potential_kg=float(nudge_data["co2_savings_potential_kg"]),
        behavioral_nudge_text=nudge_data["behavioral_nudge_text"],
        action_steps=json.dumps(nudge_data["action_steps"]),
        xp_reward=int(nudge_data["xp_reward"]),
        ui_icon_identifier=nudge_data["ui_icon_identifier"],
    )
    db.add(db_nudge)
    db.commit()
    db.refresh(db_nudge)

    return NudgeResponse(
        **{k: v for k, v in nudge_data.items()},
        nudge_id=db_nudge.id,
    )


@router.post("/relatable-insight", response_model=RelatableInsightResponse)
async def relatable_insight(payload: RelatableInsightRequest):
    """Translate raw CO2 impact into a relatable everyday comparison."""
    try:
        return await generate_relatable_insight(payload.co2_kg)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.post("/decision-nudge", response_model=DecisionNudgeResponse)
async def decision_nudge(payload: DecisionNudgeRequest):
    """Proactively nudge a planned choice before the user commits to it."""
    intent = payload.intent.strip()
    if len(intent) < 8:
        raise HTTPException(status_code=422, detail="Intent must be at least 8 characters")

    api_key = os.getenv("OPENAI_API_KEY", "")
    if api_key and api_key != "sk-your-openai-api-key-here":
        data = await _call_decision_openai(intent)
    else:
        data = _fallback_decision_nudge(intent)

    category = str(data.get("category", "transport")).lower()
    if category not in {"transport", "diet", "energy", "consumption"}:
        category = "transport"

    return DecisionNudgeResponse(
        detected_choice=str(data["detected_choice"])[:160],
        suggested_swap=str(data["suggested_swap"])[:180],
        estimated_co2_saved_kg=float(data["estimated_co2_saved_kg"]),
        nudge_text=str(data["nudge_text"])[:500],
        accept_button_label=str(data["accept_button_label"])[:80],
        category=category,
    )


@router.post("/accept-nudge/{nudge_id}")
async def accept_nudge(nudge_id: int, db: Session = Depends(get_db)):
    """Mark a nudge as accepted and award XP to the user profile."""
    from models import UserProfile

    nudge = db.query(GeneratedNudge).filter(GeneratedNudge.id == nudge_id).first()
    if not nudge:
        raise HTTPException(status_code=404, detail="Nudge not found")

    nudge.is_accepted = 1
    db.commit()

    # Award XP
    profile = db.query(UserProfile).filter(UserProfile.id == nudge.user_id).first()
    if profile:
        profile.total_xp += nudge.xp_reward
        profile.level = max(1, profile.total_xp // 500 + 1)
        db.commit()
        db.refresh(profile)
        return {"message": "Mission accepted!", "total_xp": profile.total_xp, "level": profile.level}

    return {"message": "Mission accepted!"}


@router.get("/nudge-history")
async def nudge_history(user_id: int = 1, limit: int = 10, db: Session = Depends(get_db)):
    """Fetch the last N generated nudges for a user."""
    nudges = (
        db.query(GeneratedNudge)
        .filter(GeneratedNudge.user_id == user_id)
        .order_by(GeneratedNudge.created_at.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": n.id,
            "mission_title": n.mission_title,
            "difficulty": n.difficulty,
            "co2_savings_potential_kg": n.co2_savings_potential_kg,
            "behavioral_nudge_text": n.behavioral_nudge_text,
            "action_steps": json.loads(n.action_steps),
            "xp_reward": n.xp_reward,
            "ui_icon_identifier": n.ui_icon_identifier,
            "is_accepted": n.is_accepted,
            "created_at": n.created_at.isoformat(),
        }
        for n in nudges
    ]
