# UniPilot

AI-powered academic copilot that connects students, teachers, and universities through Finland's shared higher education data infrastructure (Digivisio 2030 / Opin.fi).

Built at the **Learning Futures Hackathon — May 21–22, 2026 @ Aalto University**.

---

## What It Does

UniPilot sits on top of Opin.fi / HEDS data and gives students one intelligent workspace for their academic life:

- **Dashboard** — all your courses and deadlines auto-loaded from Opin.fi, no manual setup
- **Assignment Planner** — teachers pre-load assignments into the system; UniPilot breaks them down into a step-by-step action plan with timeline
- **Email Assistant** — draft professional emails to professors in seconds

---

## Project Structure

```
unipilot/
├── frontend/        React + Vite (student UI)
├── backend/         FastAPI + Ollama (API + AI)
├── mock-data/       HEDS-shaped JSON (swap with real data on Day 1)
└── README.md
```

---

## Prerequisites

Make sure you have these installed:

| Tool | Version | Install |
|------|---------|---------|
| Node.js | 18+ | https://nodejs.org |
| Python | 3.10+ | https://python.org |
| Ollama | latest | https://ollama.com |

Pull a model in Ollama before running:
```bash
ollama pull llama3
```

---

## Getting Started

### 1. Clone the repo

```bash
git clone https://github.com/<your-org>/unipilot.git
cd unipilot
```

### 2. Start the backend

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# Mac / Linux
source venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Backend runs at: `http://localhost:8000`  
API docs at: `http://localhost:8000/docs`

### 3. Start the frontend

Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: `http://localhost:5173`

### 4. Make sure Ollama is running

```bash
ollama serve
```

Ollama runs at: `http://localhost:11434`

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/student` | Student profile |
| GET | `/api/courses` | Enrolled courses + realizations |
| GET | `/api/assignments` | All assignments |
| GET | `/api/deadlines` | Assignments sorted by due date |
| POST | `/api/assignment/plan` | AI task breakdown for a teacher-loaded assignment |
| POST | `/api/email/draft` | AI-drafted email to a professor |

---

## Swapping in Real Data (Hackathon Day 1)

The organizers will provide a real HEDS mock dataset. To use it:

1. Replace the JSON files in `mock-data/` with the organizer-provided files
2. Check field names match — update `backend/app/data/loader.py` if needed
3. Restart the backend — frontend needs no changes

See [`mock-data/README.md`](mock-data/README.md) for the full schema reference.

---

## Team

**Team Pilot**
