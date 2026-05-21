from pydantic import BaseModel
from typing import Optional


# ── Email ────────────────────────────────────────────────────────

class EmailDraftRequest(BaseModel):
    teacher_name: str
    teacher_email: str
    course_code: str
    course_name: str
    topic: str
    tone: str           # "formal" | "polite" | "urgent"

class EmailDraftResponse(BaseModel):
    subject: str
    body: str
    tone: str


# ── Plan Polish ──────────────────────────────────────────────────
# Student writes their OWN plan — AI reviews and gives feedback only

class PlanPolishRequest(BaseModel):
    assignment_id: str          # e.g. "asgn-cs101-01"
    course_id: str              # e.g. "cu-cs101"
    student_plan: str           # the student's own written plan

class PlanPolishResponse(BaseModel):
    feedback: str               # overall feedback on the plan
    suggestions: list[str]      # specific actionable suggestions
    improved_plan: str          # a refined version of the student's plan (preserving their ideas)


# ── Assignment Polish ────────────────────────────────────────────
# Student writes their OWN draft — AI improves grammar/clarity/tone only

class AssignmentPolishRequest(BaseModel):
    assignment_id: str          # for context
    student_draft: str          # the student's own written draft

class AssignmentPolishResponse(BaseModel):
    polished_text: str          # improved version — same ideas, better language
    changes_summary: str        # short summary of what was improved
    tone_notes: str             # notes on academic tone improvements
