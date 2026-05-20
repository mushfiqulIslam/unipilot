from fastapi import APIRouter
from app.services import data_loader

router = APIRouter(prefix="/api/student", tags=["student"])


@router.get("")
async def get_student():
    return data_loader.get_student()


@router.get("/progress")
async def get_student_progress():
    return data_loader.get_degree_program()["studentProgress"]["summary"]
