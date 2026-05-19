from fastapi import APIRouter
from app.services import data_loader

router = APIRouter(prefix="/api/courses", tags=["courses"])


@router.get("")
async def get_courses():
    # Returns all enrolled course units + their realizations
    # Source: mock-data/courses.json
    pass


@router.get("/{realization_id}")
async def get_course(realization_id: str):
    # Returns a single course realization by identifier
    # e.g. GET /api/courses/cur-cs101-2025-spring
    pass
