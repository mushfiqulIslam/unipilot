import json
import re
from fastapi import APIRouter, HTTPException
from app.models.schemas import (
    PlanPolishRequest,      PlanPolishResponse,
    AssignmentPolishRequest, AssignmentPolishResponse,
    EmailDraftRequest,      EmailDraftResponse,
)
from app.services import data_loader, ollama

router = APIRouter(prefix="/api/ai", tags=["ai"])


def _parse_json(raw: str) -> dict:
    """Parse JSON from Ollama — handles extra text the model sometimes adds."""
    raw = raw.strip()
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        pass
    match = re.search(r'\{.*\}', raw, re.DOTALL)
    if match:
        try:
            return json.loads(match.group())
        except json.JSONDecodeError:
            pass
    raise ValueError(f"Could not parse JSON from model response: {raw[:200]}")


# ── Plan Polish ──────────────────────────────────────────────────

@router.post("/plan/polish", response_model=PlanPolishResponse)
async def polish_plan(request: PlanPolishRequest):
    """
    Student submits their own plan → AI reviews it and gives feedback.
    AI does NOT write the plan — it only coaches and refines the student's own words.
    """
    assignment = data_loader.get_assignment_by_id(request.assignment_id)
    if not assignment:
        raise HTTPException(status_code=404, detail=f"Assignment '{request.assignment_id}' not found")

    course = data_loader.get_course_unit_by_id(request.course_id)
    if not course:
        raise HTTPException(status_code=404, detail=f"Course '{request.course_id}' not found")

    if not request.student_plan.strip():
        raise HTTPException(status_code=400, detail="Student plan cannot be empty")

    prompt = ollama.build_plan_polish_prompt(assignment, course, request.student_plan)

    try:
        raw  = await ollama.generate(prompt)
        data = _parse_json(raw)
    except ValueError as e:
        raise HTTPException(status_code=500, detail=f"AI response parsing failed: {e}")
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Ollama error: {e}")

    return PlanPolishResponse(
        feedback=data.get("feedback", ""),
        suggestions=data.get("suggestions", []),
        improved_plan=data.get("improved_plan", ""),
    )


# ── Assignment Polish ────────────────────────────────────────────

@router.post("/assignment/polish", response_model=AssignmentPolishResponse)
async def polish_assignment(request: AssignmentPolishRequest):
    """
    Student submits their own draft → AI improves grammar, clarity, and academic tone only.
    AI does NOT change the student's ideas or content.
    """
    assignment = data_loader.get_assignment_by_id(request.assignment_id)
    if not assignment:
        raise HTTPException(status_code=404, detail=f"Assignment '{request.assignment_id}' not found")

    if not request.student_draft.strip():
        raise HTTPException(status_code=400, detail="Student draft cannot be empty")

    prompt = ollama.build_assignment_polish_prompt(assignment, request.student_draft)

    try:
        raw  = await ollama.generate(prompt)
        data = _parse_json(raw)
    except ValueError as e:
        raise HTTPException(status_code=500, detail=f"AI response parsing failed: {e}")
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Ollama error: {e}")

    return AssignmentPolishResponse(
        polished_text=data.get("polished_text", ""),
        changes_summary=data.get("changes_summary", ""),
        tone_notes=data.get("tone_notes", ""),
    )


# ── Email Draft ──────────────────────────────────────────────────

@router.post("/email/draft", response_model=EmailDraftResponse)
async def draft_email(request: EmailDraftRequest):
    prompt = ollama.build_email_draft_prompt(request.model_dump())

    try:
        raw  = await ollama.generate(prompt)
        data = _parse_json(raw)
    except ValueError as e:
        raise HTTPException(status_code=500, detail=f"AI response parsing failed: {e}")
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Ollama error: {e}")

    return EmailDraftResponse(
        subject=data.get("subject", ""),
        body=data.get("body", ""),
        tone=request.tone,
    )
