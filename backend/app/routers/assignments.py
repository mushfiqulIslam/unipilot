from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from app.services import data_loader

router = APIRouter(prefix="/api/assignments", tags=["assignments"])


@router.get("")
async def get_assignments(course_id: Optional[str] = Query(None)):
    if course_id:
        return data_loader.get_assignments_by_course(course_id)
    return data_loader.get_assignments()


@router.get("/deadlines")
async def get_deadlines():
    return data_loader.get_deadlines()


@router.get("/{assignment_id}")
async def get_assignment(assignment_id: str):
    assignment = data_loader.get_assignment_by_id(assignment_id)
    if assignment is None:
        raise HTTPException(status_code=404, detail="Assignment not found")
    return assignment
