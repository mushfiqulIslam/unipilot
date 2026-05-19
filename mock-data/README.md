# UniPilot — Mock Data

This folder contains mock data shaped after the **HEDS (Higher Education Data Schema)** used by Digivisio 2030 / Opin.fi.
On hackathon Day 1, the organizers will provide a real mock dataset — replace these files with theirs and the app should work as-is.

---

## Files

| File | What it contains |
|------|-----------------|
| `student.json` | Student profile, enrollment info, university, degree program, credits summary |
| `courses.json` | Enrolled course units + course unit realizations (schedule, teacher, location) |
| `assignments.json` | All assignments/exams across enrolled courses (deadlines, descriptions, weights) |
| `degree-program.json` | Degree program structure + student's completed courses and progress |

---

## Key HEDS Concepts

| HEDS Term | What it means | Example |
|-----------|--------------|---------|
| `courseUnit` | The course itself (permanent) | "Programming 1" |
| `courseUnitRealization` | A specific offering of the course | "Programming 1, Spring 2025" |
| `assessmentItem` | An assignment, exam, or task within a course | "Final Exam", "Project 1" |
| `formalStudyOption` | A degree program | "Bachelor's in Computer Science" |
| `organisation` | A university or faculty | "Aalto University" |

---

## Student Context

The mock data represents a **2nd semester student at Aalto University**:
- **Name:** Aino Mäkinen
- **Program:** Bachelor's in Computer Science
- **Credits:** 47 completed / 180 target
- **Currently enrolled in 5 courses** with upcoming deadlines

---

## Upcoming Deadlines (sorted)

| Date | Assignment | Course | Priority |
|------|-----------|--------|----------|
| 21 May 2025 | Homework Set 3 — Integration Techniques | Calculus 1 | HIGH |
| 22 May 2025 | Midterm Exam | Calculus 1 | CRITICAL |
| 23 May 2025 | Weekly Exercise Set 1 | Programming 1 | HIGH |
| 25 May 2025 | Assignment 1 — OO Design | Programming 2 | HIGH |
| 26 May 2025 | Academic Essay | Academic English | HIGH |
| 28 May 2025 | Final Exam | Programming 1 | CRITICAL |
| 30 May 2025 | Lab Assignment 1 — Sorting | Data Structures | MEDIUM |
| 1 Jun 2025 | Assignment 2 — Algorithms | Programming 2 | MEDIUM |
| 6 Jun 2025 | Programming Project | Programming 1 | HIGH |

---

## API Endpoints (what the backend will expose)

```
GET  /api/student                          → student.json > student
GET  /api/courses                          → courses.json (all)
GET  /api/courses/:realizationId           → single course realization
GET  /api/assignments                      → assignments.json (all)
GET  /api/assignments?courseId=cu-cs101    → filtered by course
GET  /api/deadlines                        → assignments sorted by dueDate
GET  /api/degree                           → degree-program.json

POST /api/assignment/plan                  → { assignmentId, description } → AI task plan
POST /api/email/draft                      → { teacherName, courseCode, topic } → AI email
```

---

## Adding Real Data on Hackathon Day

When the organizers provide the real mock dataset:
1. Replace the JSON files in this folder with the organizer-provided files
2. Update field names in the backend if they differ from this schema
3. Restart the backend — frontend requires no changes
