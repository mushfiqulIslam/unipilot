from fastapi import APIRouter
from app.services import data_loader

router = APIRouter(prefix="/api/student", tags=["student"])


@router.get("")
async def get_student():
    # Returns student profile
    # Source: mock-data/student.json > student
    pass


@router.get("/progress")
async def get_student_progress():
    # Returns degree progress (credits completed, in progress, remaining, GPA)
    # Source: mock-data/degree-program.json > studentProgress > summary
    pass
