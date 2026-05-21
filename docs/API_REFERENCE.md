# UniPilot API Reference — Dev C Integration

> Base URL: `https://xxx.execute-api.us-east-1.amazonaws.com/api`

All responses include `Content-Type: application/json` and `Access-Control-Allow-Origin: *`.

---

## 1. At-Risk Score

Calculate a student's graduation risk level.

### `POST /api/at-risk`

**Request**

```json
{
  "studentId": "hed://09999.opin.fi/OrganizationLearner/OL-001-01"
}
```

> Omit `studentId` to use the hardcoded demo student.

**Response `200`**

```json
{
  "studentId": "hed://09999.opin.fi/OrganizationLearner/OL-001-01",
  "programmeName": "Degree Programme in Business Information Technology",
  "totalCredits": 180,
  "earnedCredits": 35,
  "studyRightExpiry": "2027-07-31",
  "studyRightStart": "2024-08-01",
  "semestersElapsed": 3,
  "semestersRemaining": 4,
  "requiredPacePerSemester": 36.3,
  "actualPacePerSemester": 11.7,
  "gap": 24.6,
  "riskLevel": "red",
  "graduationEstimate": "December 2030",
  "creditsNeededThisSemester": 37
}
```

| Field | Type | Description |
|-------|------|-------------|
| `riskLevel` | `"green" \| "yellow" \| "red"` | Overall risk |
| `graduationEstimate` | `string` | Date or `"Unlikely at current pace"` |
| `creditsNeededThisSemester` | `number` | Credits to stay on track |

**Error `404`**

```json
{ "error": "No study right found for student" }
```

**Error `500`**

```json
{ "error": "Failed to calculate risk score" }
```

---

## 2. Course List

Get all courses with their assessment items.

### `GET /api/courses`

**No request body.**

**Response `200`**

```json
{
  "courses": [
    {
      "courseUnitId": "urn:code:course-unit:ot1-ot-opintojakso-1001",
      "nameEn": "Orientation to Studies",
      "nameFi": "Orientaatio opintoihin",
      "credits": 5,
      "assessmentItems": [
        {
          "id": "urn:code:assessment-item:ot1-ot-opintojakso-1001-ot1-ot-arvioinninkohde-1000",
          "type": "Teaching Participation",
          "credits": 5
        },
        {
          "id": "urn:code:assessment-item:ot1-ot-opintojakso-1001-ot1-ot-arvioinninkohde-1001",
          "type": "Exam",
          "credits": 3
        }
      ]
    }
  ]
}
```

| Field | Type | Description |
|-------|------|-------------|
| `courses[].courseUnitId` | `string` | Unique course identifier |
| `courses[].nameEn` | `string` | English course name |
| `courses[].nameFi` | `string` | Finnish course name |
| `courses[].credits` | `number` | Total ECTS credits |
| `assessmentItems[].type` | `string` | `Teaching Participation`, `Exam`, `Project Work`, `Seminar`, or `Exercise` |

**Error `500`**

```json
{ "error": "Failed to load courses" }
```

---

## 3. Student Progress

Get a student's progress, streak, risk level, and recent credits.

### `GET /api/progress/:studentId`

**URL parameter:** The last segment of the student HEDS ID.

Example: `/api/progress/OL-001-01`

**Response `200`**

```json
{
  "earnedCredits": 35,
  "totalCredits": 180,
  "percentage": 19,
  "streakDays": 3,
  "riskLevel": "red",
  "graduationEstimate": "December 2030",
  "creditsNeededThisSemester": 37,
  "recentCredits": [
    {
      "name": "Programming Basics",
      "credits": 5,
      "grade": "5",
      "date": "2025-03-15"
    },
    {
      "name": "Mathematics",
      "credits": 5,
      "grade": "4",
      "date": "2025-01-10"
    }
  ]
}
```

| Field | Type | Description |
|-------|------|-------------|
| `percentage` | `number` | 0-100 |
| `streakDays` | `number` | Consecutive days of activity |
| `riskLevel` | `"green" \| "yellow" \| "red"` | Current risk |
| `recentCredits` | `array` | Last 5 completed credits, newest first |

**Error `500`**

```json
{ "error": "Failed to load progress" }
```

---

## 4. Teacher Description

Save and retrieve teacher-written course descriptions.

### `POST /api/teacher/description`

**Request**

```json
{
  "courseUnitId": "urn:code:course-unit:ot1-ot-opintojakso-1001",
  "description": "This course introduces students to basic programming concepts using Python. Topics include variables, loops, functions, and basic data structures."
}
```

**Response `200`**

```json
{ "saved": true }
```

**Error `400`**

```json
{ "error": "courseUnitId and description are required" }
```

### `GET /api/teacher/description/:courseUnitId`

**URL parameter:** The full course unit ID (URL-encoded).

Example: `/api/teacher/description/urn%3Acode%3Acourse-unit%3Aot1-ot-opintojakso-1001`

**Response `200` — found**

```json
{
  "description": "This course introduces students to basic programming concepts..."
}
```

**Response `200` — not found**

```json
{ "description": null }
```

---

## 5. Items (CRUD)

Generic key-value store for the app.

### `GET /api/items`

```json
{
  "items": [
    { "PK": "ITEMS", "SK": "abc-123", "id": "abc-123", "name": "Quiz 1", "status": "active", "createdAt": "2026-05-21T...", "updatedAt": "2026-05-21T..." }
  ]
}
```

### `POST /api/items`

**Request**

```json
{ "name": "Quiz 1", "description": "Week 1 quiz", "status": "active" }
```

**Response `201`**

```json
{ "PK": "ITEMS", "SK": "abc-123", "id": "abc-123", "name": "Quiz 1", "description": "Week 1 quiz", "status": "active", "createdAt": "...", "updatedAt": "..." }
```

### `GET /api/items/:id`

```json
{ "PK": "ITEMS", "SK": "abc-123", "id": "abc-123", "name": "Quiz 1", "status": "active", "createdAt": "...", "updatedAt": "..." }
```

**Error `404`**

```json
{ "error": "Item not found" }
```

### `PUT /api/items/:id`

**Request**

```json
{ "name": "Quiz 1 Updated", "status": "completed" }
```

**Response `200`**

```json
{ "PK": "ITEMS", "SK": "abc-123", "id": "abc-123", "name": "Quiz 1 Updated", "status": "completed", "updatedAt": "..." }
```

### `DELETE /api/items/:id`

```json
{ "deleted": true, "id": "abc-123" }
```

---

## 6. Data (S3 Files)

List and download HEDS JSON data files.

### `GET /api/data`

```json
{
  "files": [
    { "key": "completed_credit_data.json", "size": 12345, "lastModified": "2026-05-20T..." }
  ]
}
```

### `GET /api/data/:key`

Only `.json` files. Path traversal blocked.

Example: `/api/data/completed_credit_data.json`

```json
{/* Raw file contents */}
```

**Error `400`**

```json
{ "error": "Invalid file path" }
```

---

## 7. Health

### `GET /api/health`

```json
{ "status": "ok", "timestamp": "2026-05-21T20:00:00.000Z", "team": "unipilot" }
```

---

## Summary

| Method | Path | Dev C Use |
|--------|------|-----------|
| `POST` | `/api/at-risk` | Dashboard risk widget |
| `GET` | `/api/courses` | Course list page |
| `GET` | `/api/progress/:studentId` | Student progress dashboard |
| `POST` | `/api/teacher/description` | Teacher saves paragraph |
| `GET` | `/api/teacher/description/:id` | Show teacher description on course detail |
| `GET` | `/api/items` | Generic data list |
| `POST` | `/api/items` | Create items |
| `GET` | `/api/data` | Browse data files |

---

## React Fetch Example

```tsx
// GET example
const res = await fetch('/api/courses');
const { courses } = await res.json();

// POST example
const res = await fetch('/api/at-risk', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ studentId: 'hed://09999.opin.fi/OrganizationLearner/OL-001-01' }),
});
const data = await res.json();
```
