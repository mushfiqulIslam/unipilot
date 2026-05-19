import json
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parents[3] / "mock-data"


def _load(filename: str) -> dict:
    with open(DATA_DIR / filename, "r", encoding="utf-8") as f:
        return json.load(f)


def get_student() -> dict:
    # Returns the student object from student.json
    return _load("student.json")["student"]


def get_courses() -> dict:
    # Returns courseUnits and courseUnitRealizations from courses.json
    return _load("courses.json")


def get_course_by_realization_id(realization_id: str) -> dict | None:
    # Returns a single courseUnitRealization matched by identifier
    pass


def get_assignments() -> list:
    # Returns all assessmentItems from assignments.json
    return _load("assignments.json")["assessmentItems"]


def get_assignments_by_course(course_id: str) -> list:
    # Returns assessmentItems filtered by courseUnitIdentifier == course_id
    pass


def get_assignment_by_id(assignment_id: str) -> dict | None:
    # Returns a single assessmentItem matched by identifier
    pass


def get_deadlines() -> list:
    # Returns all assessmentItems sorted ascending by dueDate
    pass


def get_degree_program() -> dict:
    # Returns formalStudyOption and studentProgress from degree-program.json
    return _load("degree-program.json")
