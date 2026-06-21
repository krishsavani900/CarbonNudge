"""
Carbon Nudge — FastAPI Entry Point
Wires up CORS, all routers, and DB initialisation.
"""

import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from models import create_tables
from ai_insights import router as ai_router
from activity_router import router as activity_router
from squad_router import router as squad_router

load_dotenv()

# ---------------------------------------------------------------------------
# Lifespan: create DB tables on startup
# ---------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    create_tables()
    print("Database tables created / verified.")
    yield
    print("Shutting down Carbon Nudge API.")


# ---------------------------------------------------------------------------
# App instance
# ---------------------------------------------------------------------------

app = FastAPI(
    title="Carbon Nudge API",
    description="Gamified carbon footprint tracking with AI-powered behavioural nudges.",
    version="1.0.0",
    lifespan=lifespan,
)

# ---------------------------------------------------------------------------
# CORS — allow the Next.js dev server (and production URL)
# ---------------------------------------------------------------------------

frontend_url = os.getenv("FRONTEND_URL", "http://localhost:3000")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        frontend_url,
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------

app.include_router(ai_router, prefix="/api", tags=["AI Insights"])
app.include_router(activity_router, prefix="/api/activity", tags=["Activity"])
app.include_router(squad_router, prefix="/api/squads", tags=["Squads"])


# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------

@app.get("/", tags=["Health"])
def health_check():
    return {"status": "Carbon Nudge API is live!", "version": "1.0.0"}


@app.get("/health", tags=["Health"])
def health():
    return {"status": "ok"}
