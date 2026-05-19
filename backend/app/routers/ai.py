from fastapi import APIRouter, HTTPException
from app.models.schemas import (
    AssignmentPlanRequest, AssignmentPlanResponse,
    EmailDraftRequest, EmailDraftResponse,
)
from app.services import data_loader, ollama

router = APIRouter(prefix="/api/ai", tags=["ai"])


@router.post("/assignment/plan", response_model=AssignmentPlanResponse)
async def plan_assignment(request: AssignmentPlanRequest):
    # 1. Load assignment by request.assignment_id from mock-data
    # 2. Load course by request.course_id from mock-data
    # 3. Build prompt via ollama.build_assignment_plan_prompt()
    # 4. Call ollama.generate(prompt)
    # 5. Parse JSON response → return AssignmentPlanResponse
    # Raises 404 if assignment or course not found
    pass


@router.post("/email/draft", response_model=EmailDraftResponse)
async def draft_email(request: EmailDraftRequest):
    # 1. Build prompt via ollama.build_email_draft_prompt()
    # 2. Call ollama.generate(prompt)
    # 3. Parse JSON response → return EmailDraftResponse
    pass
