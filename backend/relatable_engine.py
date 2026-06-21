"""
Relatable Engine - translates raw CO2 numbers into human comparisons.
"""

import json
import os


RELATABLE_SYSTEM_PROMPT = """You are the Relatable Engine for Carbon Nudge.
Translate a raw CO2 impact value into one emotionally clear, everyday comparison.

Return ONLY valid JSON with this schema:
{
  "co2_kg": number,
  "comparison": "one concise sentence, max 120 chars",
  "equivalent_metric": "short concrete metric",
  "emotional_frame": "short second-person framing"
}

Rules:
- Use accessible comparisons: phone charges, car miles avoided, AC hours, home electricity, meals, trees.
- Keep the tone specific and encouraging, not guilt-heavy.
- If the value is negative, treat it as savings. If positive, describe the footprint impact.
"""


def _fallback_relatable_insight(co2_kg: float) -> dict:
    magnitude = abs(co2_kg)
    mode = "saving" if co2_kg < 0 else "emitting"

    phone_charges = max(1, round(magnitude * 120))
    car_miles = max(0.1, round(magnitude * 2.5, 1))
    ac_hours = max(0.5, round(magnitude * 1.7, 1))

    if magnitude < 0.5:
        comparison = (
            f"This is like {mode} the energy for about {phone_charges} phone charges."
        )
        equivalent = f"{phone_charges} phone charges"
    elif magnitude < 3:
        comparison = f"This is like {mode} the emissions from driving {car_miles} miles."
        equivalent = f"{car_miles} car miles"
    else:
        comparison = f"This is like {mode} enough energy to run an AC for {ac_hours} hours."
        equivalent = f"{ac_hours} AC hours"

    if co2_kg < 0:
        emotional = "Your choice made an invisible win feel tangible."
    else:
        emotional = "This is a useful moment to choose a lower-carbon alternative."

    return {
        "co2_kg": round(co2_kg, 2),
        "comparison": comparison,
        "equivalent_metric": equivalent,
        "emotional_frame": emotional,
    }


async def generate_relatable_insight(co2_kg: float) -> dict:
    """Generate a relatable CO2 comparison, falling back if the LLM is unavailable."""
    if not isinstance(co2_kg, (int, float)) or abs(co2_kg) > 10000:
        raise ValueError("co2_kg must be a realistic numeric value")

    api_key = os.getenv("OPENAI_API_KEY", "")
    if not api_key or api_key == "sk-your-openai-api-key-here":
        return _fallback_relatable_insight(float(co2_kg))

    try:
        from openai import AsyncOpenAI

        client = AsyncOpenAI(api_key=api_key)
        response = await client.chat.completions.create(
            model=os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
            messages=[
                {"role": "system", "content": RELATABLE_SYSTEM_PROMPT},
                {"role": "user", "content": f"CO2 impact in kg: {float(co2_kg)}"},
            ],
            temperature=0.6,
            max_tokens=220,
            response_format={"type": "json_object"},
        )
        raw = response.choices[0].message.content or "{}"
        data = json.loads(raw)
        return {
            "co2_kg": round(float(data.get("co2_kg", co2_kg)), 2),
            "comparison": str(data["comparison"])[:180],
            "equivalent_metric": str(data["equivalent_metric"])[:80],
            "emotional_frame": str(data["emotional_frame"])[:180],
        }
    except Exception as exc:
        print(f"[relatable_engine] OpenAI call failed: {exc}. Using fallback.")
        return _fallback_relatable_insight(float(co2_kg))


generateRelatableInsight = generate_relatable_insight
