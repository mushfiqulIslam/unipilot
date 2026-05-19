from pydantic import BaseModel
from typing import Optional


# ── Request bodies ──────────────────────────────────────────────

class AssignmentPlanRequest(BaseModel):
    assignment_id: str          # e.g. "asgn-cs101-01"
    course_id: str              # e.g. "cu-cs101"


class EmailDraftRequest(BaseModel):
    teacher_name: str           # e.g. "Prof. Jukka Nurminen"
    teacher_email: str          # e.g. "jukka.nurminen@aalto.fi"
    course_code: str            # e.g. "CS-A1110"
    course_name: str            # e.g. "Programming 1"
    topic: str                  # e.g. "extension request for assignment 1"
    tone: str                   # "formal" | "polite" | "urgent"


# ── Response bodies ─────────────────────────────────────────────

class TaskStep(BaseModel):
    step: int
    title: str
    description: str
    estimated_hours: float
    suggested_date: Optional[str]   # ISO date string


class AssignmentPlanResponse(BaseModel):
    assignment_id: str
    assignment_name: str
    due_date: str
    total_estimated_hours: float
    steps: list[TaskStep]
    tips: list[str]


class EmailDraftResponse(BaseModel):
    subject: str
    body: str
    tone: str
