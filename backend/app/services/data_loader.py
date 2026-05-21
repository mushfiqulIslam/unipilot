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


def get_course_unit_by_id(course_id: str) -> dict | None:
    units = _load("courses.json")["courseUnits"]
    return next((c for c in units if c["identifier"] == course_id), None)


def get_course_by_realization_id(realization_id: str) -> dict | None:
    realizations = _load("courses.json")["courseUnitRealizations"]
    return next((r for r in realizations if r["identifier"] == realization_id), None)


def get_assignments() -> list:
    return _load("assignments.json")["assessmentItems"]


def get_assignments_by_course(course_id: str) -> list:
    return [a for a in get_assignments() if a["courseUnitIdentifier"] == course_id]


def get_assignment_by_id(assignment_id: str) -> dict | None:
    return next((a for a in get_assignments() if a["identifier"] == assignment_id), None)


def get_deadlines() -> list:
    return sorted(get_assignments(), key=lambda a: a["dueDate"])


def get_degree_program() -> dict:
    # Returns formalStudyOption and studentProgress from degree-program.json
    return _load("degree-program.json")
