from fastapi import APIRouter, HTTPException
from app.services import data_loader

router = APIRouter(prefix="/api/courses", tags=["courses"])


@router.get("")
async def get_courses():
    return data_loader.get_courses()


@router.get("/{realization_id}")
async def get_course(realization_id: str):
    course = data_loader.get_course_by_realization_id(realization_id)
    if course is None:
        raise HTTPException(status_code=404, detail="Course realization not found")
    return course
