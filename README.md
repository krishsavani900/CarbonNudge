# 🌍 Carbon Nudge — Gamified Carbon Footprint Platform

A full-stack carbon footprint awareness app built with **Next.js 15** (frontend) and **FastAPI** (backend). It uses AI-generated missions to nudge users toward sustainable behaviours, wrapped in a sci-fi / fitness-app aesthetic.

---

## 🗂️ Project Structure

```
carbon-nudge/
├── backend/          # FastAPI + SQLAlchemy + SQLite
│   ├── main.py
│   ├── models.py
│   ├── ai_insights.py
│   ├── activity_router.py
│   ├── requirements.txt
│   └── .env.example
└── frontend/         # Next.js 15 + Tailwind CSS + Framer Motion
    ├── app/
    ├── components/
    └── ...
```

---

## ⚙️ Backend Setup (FastAPI)

### Prerequisites
- Python 3.11+
- pip

### Steps

```bash
cd backend

# 1. Create and activate a virtual environment
python -m venv venv

# Windows
venv\Scripts\activate

# macOS / Linux
source venv/bin/activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Configure environment
cp .env.example .env
# Edit .env and add your OPENAI_API_KEY (optional — falls back to mock nudges)

# 4. Start the server
uvicorn main:app --reload --port 8000
```

The API will be live at **http://localhost:8000**.  
Interactive docs: **http://localhost:8000/docs**

---

## 🌐 Frontend Setup (Next.js)

### Prerequisites
- Node.js 20+
- npm

### Steps

```bash
cd frontend

# 1. Install dependencies
npm install

# 2. Start the dev server
npm run dev
```

The app will be live at **http://localhost:3000**.

---

## 🔑 Environment Variables

### Backend (`backend/.env`)

| Variable | Description | Default |
|---|---|---|
| `OPENAI_API_KEY` | Your OpenAI API key (optional) | — |
| `DATABASE_URL` | SQLite path | `sqlite:///./carbon_nudge.db` |
| `FRONTEND_URL` | Next.js URL for CORS | `http://localhost:3000` |

> **Without an `OPENAI_API_KEY`**, the backend automatically falls back to a library of curated static nudges — the app works fully without an AI key.

---

## 🚀 Quick-Start (Both Servers)

Open two terminals:

**Terminal 1 — Backend**
```bash
cd backend && venv\Scripts\activate && uvicorn main:app --reload --port 8000
```

**Terminal 2 — Frontend**
```bash
cd frontend && npm run dev
```

Then open [http://localhost:3000](http://localhost:3000) 🎉

---

## 🎮 Features

| Feature | Description |
|---|---|
| **Daily Budget Ring** | Animated circular progress showing today's carbon budget |
| **AI Mission Cards** | GPT-4o-mini powered quest cards with actionable steps |
| **Activity Logger** | Log transport, diet, energy & consumption actions |
| **Impact Chart** | 7-day area chart of CO₂ savings |
| **XP & Levelling** | Every action earns XP; accept missions for bonus XP |
| **Streak Tracker** | Daily streak counter to build habits |

---

## 📡 API Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/` | Health check |
| `POST` | `/api/generate-nudge` | Generate an AI mission nudge |
| `POST` | `/api/accept-nudge/{id}` | Accept a mission (awards XP) |
| `GET` | `/api/nudge-history` | List past nudges |
| `POST` | `/api/activity/log` | Log a new eco-activity |
| `GET` | `/api/activity/history` | Fetch activity history |
| `GET` | `/api/activity/weekly-stats` | 7-day CO₂ savings (for chart) |
| `GET` | `/api/activity/profile` | Get user profile (XP, level, streak) |

---

## 🌿 Tech Stack

- **Frontend:** Next.js 15, TypeScript, Tailwind CSS, Framer Motion, Lucide React, Recharts
- **Backend:** FastAPI, Uvicorn, SQLAlchemy, Pydantic, OpenAI SDK
- **Database:** SQLite (via SQLAlchemy)
- **AI:** OpenAI GPT-4o-mini (with deterministic fallback)
