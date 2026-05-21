# UniPilot — Parallel Task Breakdown

> 3 members · All streams independent · Merge when ready

---

## Shared: Setup (do this first, together — 5 min)

```bash
# 1. Install backend dependency
cd backend && npm install @anthropic-ai/sdk

# 2. Install frontend dependency
cd ../frontend && npm install -D tailwindcss @tailwindcss/vite
```

**Set env var** (Person A needs this):
```bash
export ANTHROPIC_API_KEY="your-key-here"
```

---

## Person A: Backend API (independent, ~45 min)

> Build all API routes + AI service. Frontend devs will mock APIs while you work — no dependencies on you.

### Step A1: Create mock data module (5 min)

Create `backend/src/data/index.ts` with typed exports for student, courses, assignments, degree-program.

Use the JSON data from the main branch (already reviewed in plan):
- `student.json` → `getStudent()` returning student profile
- `courses.json` → `getCourses()`, `getCourseUnitById(id)`, `getCourseByRealizationId(id)`
- `assignments.json` → `getAssignments()`, `getAssignmentsByCourse(courseId)`, `getAssignmentById(id)`, `getDeadlines()`
- `degree-program.json` → `getDegreeProgram()`, `getStudentProgress()`

The actual JSON objects should be pasted as TypeScript `const` objects. Use proper types.

### Step A2: Create Claude AI service (10 min)

Create `backend/src/services/claude.ts`:
```typescript
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });

export async function generate(prompt: string): Promise<string> {
  const msg = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1024,
    messages: [{ role: 'user', content: prompt }],
  });
  return msg.content[0].type === 'text' ? msg.content[0].text : '';
}

// Export buildPlanPolishPrompt(assignment, course, studentPlan): string
// Uses the same prompt template from main branch (coach, not ghostwriter)
```

### Step A3: Create routes (20 min)

Create these files in `backend/src/routes/`:

**`student.ts`** — `GET /api/student`, `GET /api/student/progress`
- Returns student profile with enrolled course IDs
- Progress returns credits summary + GPA + graduation year

**`courses.ts`** — `GET /api/courses`, `GET /api/courses/:id`
- Returns all course realizations (5 courses)
- Single course by realization ID with full detail

**`assignments.ts`** — `GET /api/assignments`, `GET /api/assignments/deadlines`, `GET /api/assignments/:id`
- Query param `?course_id=cu-cs101` filters by course unit
- Deadlines sorted by dueDate ascending

**`ai.ts`** — `POST /api/ai/plan/polish`
- Body: `{ assignment_id, course_id, student_plan }`
- Validates assignment + course exist, builds prompt, calls Claude, parses JSON response
- Returns: `{ feedback, suggestions: string[], improved_plan }`

**`evaluations.ts`** — `GET /api/evaluations/:courseId`, `POST /api/evaluations`
- GET returns evaluations from DynamoDB (PK: `EVAL#cu-cs101`, SK: `USER#...`)
- POST creates evaluation: `{ course_id, difficulty, workload, rating, comment }`
- Use existing `docClient` from `clients.ts`

### Step A4: Register routes (5 min)

Update `backend/src/router.ts`:
- Import all 5 new route files
- Add each route to the routes array with regex patterns
- Keep existing routes (health, data, items)

### Step A5: Test (5 min)

```bash
# Deploy backend only
./scripts/deploy-backend.sh unipilot

# Test endpoints
curl https://your-api.execute-api.eu-north-1.amazonaws.com/api/student
curl https://your-api.execute-api.eu-north-1.amazonaws.com/api/courses
curl https://your-api.execute-api.eu-north-1.amazonaws.com/api/assignments/deadlines
curl -X POST https://your-api.execute-api.eu-north-1.amazonaws.com/api/ai/plan/polish \
  -H "Content-Type: application/json" \
  -d '{"assignment_id":"asgn-eng101-essay","course_id":"cu-eng101","student_plan":"I will research AI impact on education"}'
```

### Files Person A creates/updates

```
backend/src/data/index.ts              ← NEW
backend/src/services/claude.ts         ← NEW
backend/src/routes/student.ts          ← NEW
backend/src/routes/courses.ts          ← NEW
backend/src/routes/assignments.ts      ← NEW
backend/src/routes/ai.ts               ← NEW
backend/src/routes/evaluations.ts      ← NEW
backend/src/router.ts                  ← UPDATE
backend/src/clients.ts                 ← UPDATE (add ANTHROPIC_API_KEY env)
```

---

## Person B: Frontend — Layout, Dashboard, Progress (independent, ~60 min)

> Build UI shell, Dashboard, and Progress pages. Start with hardcoded mock data — swap to API calls when Person A finishes.

### Step B1: Set up Tailwind + Design System (10 min)

1. Update `vite.config.ts` to add the Tailwind plugin
2. Replace `frontend/src/index.css` with Tailwind imports + custom theme:
   - Use blue/teal color palette (academic feel)
   - Font: Inter (UI) + optional serif heading
3. Create `/frontend/src/index.css`:
```css
@import "tailwindcss";
@theme {
  --color-primary: #2563EB;
  --color-primary-dark: #1D4ED8;
  --color-accent: #0D9488;
  --color-bg: #F8FAFC;
  --color-surface: #FFFFFF;
  --color-danger: #DC2626;
  --color-warning: #F59E0B;
  --color-success: #16A34A;
}
```

### Step B2: Create Layout component (10 min)

Create `frontend/src/components/Layout.tsx`:
- Fixed left sidebar (240px) with navigation
- Logo "UniPilot" at top
- Nav items: Dashboard (home icon), Courses (book), Study (pen), Progress (chart)
- Active state highlighting with primary color
- Main content area on the right
- Mobile: collapsible sidebar (hamburger menu)

### Step B3: Build Dashboard page (20 min)

Replace `frontend/src/pages/Home.tsx`:

**Top section:**
```
┌────────────────────────────────────────────────────┐
│  Hei, Aino! 👋                     3.2 GPA  47/180│
│  Bachelor's in Computer Science    Year 1, Period 4│
└────────────────────────────────────────────────────┘
```

**Middle section — 2 columns:**
```
┌──────────────────────┐ ┌──────────────────────────┐
│ ⚠ Risk Alerts        │ │ 📋 Today's Tasks         │
│                      │ │                          │
│ 🔴 Midterm Exam      │ │ ☐ Math HW3 (due today)   │
│    MATH-101          │ │ ☐ OOP Assignment (May 25)│
│    Due: May 22       │ │ ☐ Integrals HW (today)   │
│                      │ │                          │
│ 🟡 Essay: AI & Edu   │ │                          │
│    Due: May 26       │ │                          │
└──────────────────────┘ └──────────────────────────┘
```

**Bottom section — quick stats row:**
- 5 Courses enrolled · 9 Active assignments · 2 Due this week

Use hardcoded data matching the mock data structure. Create a `MOCK_DATA` const at top of file. When Person A's API is ready, swap to `fetch()` calls.

### Step B4: Build Progress page (20 min)

Create `frontend/src/pages/Progress.tsx`:

```
┌────────────────────────────────────────────────────┐
│  Degree Progress                                    │
│                                                     │
│    [=========>          ]  26% complete            │
│    47 / 180 credits                                 │
│                                                     │
│  ┌──────────┬──────────┬──────────┬──────────┐    │
│  │ Core CS  │ Math     │ Elective │ Thesis   │    │
│  │ 15/60    │ 10/30    │ 0/45     │ 0/10     │    │
│  │ ██░░░░░  │ ███░░░░░ │ ░░░░░░░░ │ ░░░░░░░░ │    │
│  └──────────┴──────────┴──────────┴──────────┘    │
│                                                     │
│  Completed Courses (5):                              │
│  ✓ Intro to Programming (5cr, Grade: 4)             │
│  ✓ Math Foundations (5cr, Grade: 3)                 │
│  ✓ Physics 1 (5cr, Grade: 2)                        │
│  ✓ Finnish Communication (2cr, Grade: 5)            │
│  ✓ Linear Algebra (5cr, Grade: 3)                   │
│                                                     │
│  In Progress (5):                                    │
│  ○ Programming 1 · ○ Programming 2 · ○ Calculus     │
│  ○ DSA · ○ Academic English                         │
└────────────────────────────────────────────────────┘
```

Use hardcoded mock data matching degree-program.json structure.

### Step B5: Update App.tsx (5 min)

Replace `frontend/src/App.tsx`:
- Import Layout and new pages
- Define routes: `/` (Dashboard), `/courses`, `/study`, `/progress`
- Wrap with Layout component
- Remove old header/nav

### Files Person B creates/updates

```
frontend/vite.config.ts                 ← UPDATE (add Tailwind plugin)
frontend/src/index.css                  ← REPLACE (Tailwind + theme)
frontend/src/App.tsx                    ← REPLACE (new routes)
frontend/src/components/Layout.tsx      ← NEW
frontend/src/pages/Home.tsx             ← REPLACE (Dashboard)
frontend/src/pages/Progress.tsx         ← NEW
```

---

## Person C: Frontend — Courses, Study, Components (independent, ~60 min)

> Build Courses page, Study page with AI panel, and shared components. Start with hardcoded mock data.

### Step C1: Create shared components (15 min)

**`frontend/src/components/shared/DeadlineBadge.tsx`**
- Displays due date with color coding:
  - Today/overdue → red bg + "Due today" or "Overdue"
  - Within 3 days → amber bg + "Due in X days"
  - Future → gray bg + "May 25"
- Props: `{ date: string }`

**`frontend/src/components/shared/Loading.tsx`**
- Skeleton loader component for cards and text blocks
- Props: `{ type: 'card' | 'text' | 'circle' }`

**`frontend/src/components/course/CourseCard.tsx`**
```
┌──────────────────────────────────┐
│ CS-A1110         5 cr   Period 4 │
│ Programming 1                     │
│ Prof. Jukka Nurminen              │
│ Mon/Wed 10:15–12:00              │
│ ●●●○○  60% complete              │
│ 3 assignments · 1 exam            │
└──────────────────────────────────┘
```
- Click → navigates to course detail (or expands inline)
- Props: `{ course, progress, onClick }`

**`frontend/src/components/course/CourseEval.tsx`**
- Star rating (1-5) for overall satisfaction
- Sliders/selectors for difficulty (1-5) and workload (hours/week)
- Text area for comments
- Submit button → POST /api/evaluations (or console.log for now)
- Props: `{ courseId, existingEval? }`

### Step C2: Build Courses page (20 min)

Create `frontend/src/pages/Courses.tsx`:

```
┌────────────────────────────────────────────────────┐
│  My Courses (5)                      + Add Course   │
│                                                     │
│  ┌──────────────────┐ ┌──────────────────┐         │
│  │ Programming 1     │ │ Programming 2     │         │
│  │ CS-A1110 · 5cr    │ │ CS-A1120 · 5cr    │         │
│  │ Mon/Wed 10:15     │ │ Tue/Fri 10:15     │         │
│  │ ⭐ 4.2 · 🔥 Hard │ │ ⭐ 3.8 · 🔥 Medium │        │
│  │ 3 assignments     │ │ 2 assignments     │         │
│  └──────────────────┘ └──────────────────┘         │
│                                                     │
│  ┌──────────────────┐ ┌──────────────────┐         │
│  │ Calculus 1        │ │ DSA               │         │
│  │ MS-A0101 · 5cr    │ │ CS-A1140 · 5cr    │         │
│  │ Mon/Thu 8:15      │ │ Tue/Thu 14:15     │         │
│  │ ⭐ 2.8 · 🔥 Hard │ │ ⭐ 4.5 · 🔥 Medium │        │
│  │ 2 assignments     │ │ 1 assignment     │         │
│  └──────────────────┘ └──────────────────┘         │
│                                                     │
│  ┌──────────────────┐                              │
│  │ Academic English  │                              │
│  │ LC-1111 · 3cr      │                              │
│  │ Wed 10:15         │                              │
│  │ ⭐ 4.0 · 🔥 Easy  │                              │
│  │ 1 assignment      │                              │
│  └──────────────────┘                              │
└────────────────────────────────────────────────────┘
```

Use hardcoded data. When Person A finishes API, swap to `fetch()`.

### Step C3: Build Study page (25 min)

Create `frontend/src/pages/Study.tsx`:

**Layout: 2-column**
```
┌──────────────────────┐ ┌──────────────────────────────┐
│ 📋 Assignments (9)    │ │ ✨ AI Study Plan Coach        │
│ [Filter by course ▼]  │ │                               │
│                       │ │ Select an assignment →        │
│ 🔴 Midterm Exam       │ │                               │
│    MATH-101           │ │ ┌────────────────────────────┐│
│    Due: May 22        │ │ │ Write your study plan:      ││
│                       │ │ │                             ││
│ 🔴 Integration HW     │ │ │ [textarea...]               ││
│    MATH-101           │ │ │                             ││
│    Due: May 21        │ │ │ [Get AI Feedback]           ││
│    ← TODAY            │ │ └────────────────────────────┘│
│                       │ │                               │
│ 🟡 OOP Design         │ │ ┌── AI Feedback ─────────────┐│
│    CS-A1120           │ │ │ ⚠ Coaching only —          ││
│    Due: May 25        │ │ │ your ideas stay yours       ││
│                       │ │ │                             ││
│ 🟡 Essay: AI & Edu    │ │ │ Feedback text...            ││
│    LC-1111            │ │ │                             ││
│    Due: May 26        │ │ │ Suggestions:                ││
│    In Progress        │ │ │ • Break into 3 parts       ││
│                       │ │ │ • Add counter-argument      ││
│ ...                   │ │ │                             ││
│                       │ │ │ Improved plan...            ││
│                       │ │ └────────────────────────────┘│
└──────────────────────┘ └──────────────────────────────┘
```

**PlanPolish component** (`frontend/src/components/study/PlanPolish.tsx`):
- Dropdown to select assignment
- Textarea for student's plan
- "Get AI Feedback" button (disabled while loading)
- Results: feedback paragraph, suggestions list, improved plan
- Guardrail banner: "Coaching only — your ideas stay yours"
- Props: `{ assignments, courses, onSubmit }`

### Files Person C creates/updates

```
frontend/src/components/shared/DeadlineBadge.tsx      ← NEW
frontend/src/components/shared/Loading.tsx            ← NEW
frontend/src/components/course/CourseCard.tsx         ← NEW
frontend/src/components/course/CourseEval.tsx         ← NEW
frontend/src/components/study/PlanPolish.tsx          ← NEW
frontend/src/pages/Courses.tsx                        ← NEW
frontend/src/pages/Study.tsx                          ← NEW
```

---

## Integration Phase (together, ~20 min)

After all 3 people finish:

1. **Person A**: Confirm all API endpoints work on deployed Lambda
2. **Person B**: Replace hardcoded Dashboard + Progress data with API calls using `fetch('/api/...')`
3. **Person C**: Replace hardcoded Courses + Study data with API calls
4. **Everyone**: Test full flow — Dashboard → Courses → Study → Plan Polish

```bash
# Full deploy
./scripts/deploy.sh unipilot

# Verify
curl https://cf-url.cloudfront.net/
```

---

## Mock Data Reference

All mock data comes from main branch. Here are the key IDs for API calls:

### Student
| Field | Value |
|-------|-------|
| ID | `stu-20240001` |
| Name | Aino Mäkinen |
| GPA | 3.2 |
| Credits | 47/180 |

### Courses (5)
| ID | Code | Name | Teacher |
|----|------|------|---------|
| `cur-cs101-2025-spring` | CS-A1110 | Programming 1 | Prof. Jukka Nurminen |
| `cur-cs201-2025-spring` | CS-A1120 | Programming 2 | Dr. Liisa Marttinen |
| `cur-math101-2025-spring` | MS-A0101 | Calculus 1 | Prof. Antti Kupiainen |
| `cur-cs150-2025-spring` | CS-A1140 | DSA | Dr. Pekka Orponen |
| `cur-eng101-2025-spring` | LC-1111 | Academic English | Ms. Sarah Thompson |

### Assignments (9) — sorted by deadline
| ID | Course | Type | Due | Priority |
|----|--------|------|-----|----------|
| `asgn-math101-hw3` | MATH-101 | Homework | May 21 | high |
| `asgn-math101-midterm` | MATH-101 | Exam | May 22 | critical |
| `asgn-cs101-01` | CS-A1110 | Exercise | May 23 | high |
| `asgn-cs201-01` | CS-A1120 | Assignment | May 25 | high |
| `asgn-eng101-essay` | LC-1111 | Essay | May 26 | high |
| `asgn-cs101-exam` | CS-A1110 | Exam | May 28 | critical |
| `asgn-cs150-01` | CS-A1140 | Lab | May 30 | medium |
| `asgn-cs201-02` | CS-A1120 | Assignment | Jun 1 | medium |
| `asgn-cs101-02` | CS-A1110 | Project | Jun 6 | high |

---

## Phase 2: Assignment Coach Prototype (RAG)

> 1-2 members · Builds on Phase 1 API + UI. New feature for dropout student support.

### Concept

Students select an assignment → Claude analyzes the task → system identifies prerequisite topics from course content → generates a personalized study plan with links to materials → RAG-powered chat agent answers topic questions.

### Backend Tasks

| # | File | Action | Description |
|---|------|--------|-------------|
| B1 | `backend/src/data/index.ts` | Update | Add `getAllKnowledgeChunks()` — structured topic corpus from CourseUnits + StudyModules |
| B2 | `backend/src/services/rag.ts` | New | `getAllTopics()`, `getContentForTopics(sourceIds)` — pseudo-RAG service |
| B3 | `backend/src/services/claude.ts` | Update | Add `buildCoachPrompt(assignment, course, allTopics)` and `buildChatPrompt(question, relevantContent, history)` |
| B4 | `backend/src/routes/ai.ts` | Update | Add `POST /api/ai/coach` handler returning `{prerequisites, studyPlan, estimatedHours}`, and `POST /api/ai/chat` handler for RAG Q&A |
| B5 | `backend/src/router.ts` | Update | Register `/api/ai/coach` and `/api/ai/chat` routes |

### Frontend Tasks

| # | File | Action | Description |
|---|------|--------|-------------|
| F1 | `frontend/src/pages/Coach.tsx` | New | Assignment Coach — 2-column: left = assignment selector + study plan, right = chat agent |
| F2 | `frontend/src/components/StudyPlan.tsx` | New | Prerequisite topic cards with expandable content from knowledge base |
| F3 | `frontend/src/components/ChatAgent.tsx` | New | Chat interface for RAG-powered topic Q&A |
| F4 | `frontend/src/App.tsx` | Update | Add `/coach` route |
| F5 | `frontend/src/api.ts` | Update | Add `coachAssignment()` and `chatQuestion()` API calls |
| F6 | `frontend/src/components/Layout.tsx` | Update | Add "Coach" nav item in sidebar |

### API Contracts

**POST /api/ai/coach**
```json
// Request:  { "assignment_id": "asgn-math101-hw3" }
// Response: {
//   "prerequisites": [{ "topic": "Differentiation", "sourceId": "cu-math101", "reason": "..." }],
//   "studyPlan": "markdown string",
//   "estimatedHours": 4,
//   "disclaimer": "..."
// }
```

**POST /api/ai/chat**
```json
// Request:  { "assignment_id": "asgn-math101-hw3", "message": "How does substitution work?" }
// Response: {
//   "answer": "Based on course content...",
//   "context": [{ "sourceId": "cu-math101", "content": "..." }],
//   "disclaimer": "..."
// }
```

### Data Strategy

Knowledge base is the existing mock data in `backend/src/data/index.ts`:
- 5 CourseUnits with `description.en` (10-25 word paragraphs)
- 3 StudyModules from degree program structure
- 9 Assignments with detailed `description.en`

~15 text chunks, ~250 total words. Small enough to send entire corpus to Claude for topic matching (no embeddings/vector math needed).
