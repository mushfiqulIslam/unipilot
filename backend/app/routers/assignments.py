from fastapi import APIRouter, Query
from typing import Optional
from app.services import data_loader

router = APIRouter(prefix="/api/assignments", tags=["assignments"])


@router.get("")
async def get_assignments(course_id: Optional[str] = Query(None)):
    # Returns all assignments, optionally filtered by course_id
    # e.g. GET /api/assignments?course_id=cu-cs101
    # Source: mock-data/assignments.json > assessmentItems
    pass


@router.get("/deadlines")
async def get_deadlines():
    # Returns all assignments sorted ascending by dueDate
    # Used by the Dashboard to show upcoming deadlines
    pass


@router.get("/{assignment_id}")
async def get_assignment(assignment_id: str):
    # Returns a single assignment by identifier
    # e.g. GET /api/assignments/asgn-cs101-01
    pass
