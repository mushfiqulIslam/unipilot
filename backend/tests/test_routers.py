from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


class TestStudentRoutes:
    def test_get_student_returns_profile(self):
        resp = client.get("/api/student")
        assert resp.status_code == 200
        data = resp.json()
        assert data["identifier"] == "stu-20240001"
        assert data["firstName"] == "Aino"
        assert "university" in data

    def test_get_student_progress_returns_summary(self):
        resp = client.get("/api/student/progress")
        assert resp.status_code == 200
        data = resp.json()
        assert "creditsCompleted" in data
        assert "gpa" in data
        assert data["creditsCompleted"] == 47


class TestCoursesRoutes:
    def test_get_courses_returns_all(self):
        resp = client.get("/api/courses")
        assert resp.status_code == 200
        data = resp.json()
        assert "courseUnits" in data
        assert "courseUnitRealizations" in data
        assert len(data["courseUnits"]) == 5

    def test_get_course_by_realization_id_found(self):
        resp = client.get("/api/courses/cur-cs101-2025-spring")
        assert resp.status_code == 200
        data = resp.json()
        assert data["identifier"] == "cur-cs101-2025-spring"
        assert data["courseUnitIdentifier"] == "cu-cs101"

    def test_get_course_by_realization_id_not_found(self):
        resp = client.get("/api/courses/nonexistent-id")
        assert resp.status_code == 404
        assert resp.json()["detail"] == "Course realization not found"


class TestAssignmentsRoutes:
    def test_get_assignments_returns_all(self):
        resp = client.get("/api/assignments")
        assert resp.status_code == 200
        data = resp.json()
        assert isinstance(data, list)
        assert len(data) == 9

    def test_get_assignments_filtered_by_course(self):
        resp = client.get("/api/assignments?course_id=cu-cs101")
        assert resp.status_code == 200
        data = resp.json()
        assert all(a["courseUnitIdentifier"] == "cu-cs101" for a in data)
        assert len(data) == 3

    def test_get_assignments_filtered_no_matches(self):
        resp = client.get("/api/assignments?course_id=cu-nonexistent")
        assert resp.status_code == 200
        assert resp.json() == []

    def test_get_deadlines_returns_sorted(self):
        resp = client.get("/api/assignments/deadlines")
        assert resp.status_code == 200
        data = resp.json()
        assert isinstance(data, list)
        assert len(data) == 9
        dates = [a["dueDate"] for a in data]
        assert dates == sorted(dates)

    def test_get_assignment_by_id_found(self):
        resp = client.get("/api/assignments/asgn-cs101-01")
        assert resp.status_code == 200
        data = resp.json()
        assert data["identifier"] == "asgn-cs101-01"
        assert data["courseUnitIdentifier"] == "cu-cs101"

    def test_get_assignment_by_id_not_found(self):
        resp = client.get("/api/assignments/nonexistent-id")
        assert resp.status_code == 404
        assert resp.json()["detail"] == "Assignment not found"
