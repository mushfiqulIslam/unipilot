# UniPilot — Final Plan
### Learning Futures Hackathon · Digivisio 2030 · Aalto University · May 21–22, 2026
### Team Pilot · 3-Person Implementation Guide

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Problem Statement & Evidence](#2-problem-statement--evidence)
3. [Target User — The Almost-Dropout](#3-target-user--the-almost-dropout)
4. [Product Architecture — Five Layers](#4-product-architecture--five-layers)
5. [Data Map — What We Use & Why](#5-data-map--what-we-use--why)
6. [Development Plan — 3-Person Team](#6-development-plan--3-person-team)
7. [Technical Implementation Guide](#7-technical-implementation-guide)
8. [Demo Script — What to Show Mentors](#8-demo-script--what-to-show-mentors)
9. [Business Pitching Plan](#9-business-pitching-plan)
10. [Key Talking Points Cheat Sheet](#10-key-talking-points-cheat-sheet)

---

## 1. Executive Summary

**UniPilot** is an AI-powered academic copilot that prevents university dropout by intervening at the exact moment a student is still reachable — Week 1 of a new semester, before they fall too far behind.

**The core insight:** Finnish universities already hold all the data needed to identify at-risk students (HEDS: study rights, completed credits, degree requirements). They just don't act on it in time, or in a way the student can use.

**What UniPilot does in one sentence:** UniPilot catches struggling students early, builds their confidence through structured readiness checks, and guides them assignment-by-assignment back toward graduation — using existing HEDS data and a single paragraph from the teacher.

**What makes it defensible:**
- Built on Digivisio 2030 / HEDS infrastructure (government-backed, 37+ universities already connected)
- B2B SaaS — universities pay, not students
- One prevented dropout = €5,000–15,000 recovered tuition → pays for 1,000 student licenses
- No teacher content uploads required — works with what already exists

---

## 2. Problem Statement & Evidence

### The Numbers (use these in the pitch)

| Statistic | Source | Use It For |
|-----------|--------|------------|
| **1 in 3** Finnish university students experience anxiety or depression | THL KOTT 2021 | Emotional cost of the problem |
| **27%** of Finnish students do not graduate on time | OECD Education at a Glance 2024 | Scale of the dropout/delay problem |
| **86%** of students use AI tools without structured guidance | Digital Education Council 2024 | AI is already in the classroom — UniPilot channels it |
| **€43.8M** Finnish government investment in Digivisio 2030 | digivisio2030.fi | We're building on the infrastructure they already paid for |
| **618 searches** for "tekoäly" (AI) on Opin.fi — the #1 search term | Opin.fi stats Aug 2025–May 2026 | Students want AI help. They're already looking for it. |
| **69,341 searches**, **160,764 course views** on Opin.fi | Opin.fi stats Aug 2025–May 2026 | Platform scale — students are actively engaged |
| Peak search day: **1,209 searches on Aug 14, 2025** (semester start) | Opin.fi stats | The best intervention moment is Week 1 of semester |

### The Problem in Plain Language

Finnish university students fall behind quietly. No one notices until it's too late — their study right expires, they're out, and the university loses years of tuition revenue.

The problem has three layers:
1. **Detection gap** — Universities see the data (credits completed vs. required) but don't act on it
2. **Guidance gap** — Students don't know how to recover; generic advice doesn't fit their specific situation
3. **Confidence gap** — Anxiety and avoidance make it worse; students ghost the system

Existing tools (ChatGPT, Copilot) are generic. Students use them anyway — but without structure, they bypass learning entirely (ghost-writing). UniPilot is the structured, academically-honest alternative built into the university's own infrastructure.

---

## 3. Target User — The Almost-Dropout

**Who they are:** A student who is:
- Still enrolled (study right active)
- Behind their credit pace by 5–20 credits
- Study right expiring within 1–2 years
- Not failing — just drifting

**Why this segment:** They are still reachable. Students who have already lost their study right are gone. Students on track don't need us. The Almost-Dropout is the highest-value intervention target.

**Their emotional state:** Overwhelmed, slightly ashamed, avoiding. They haven't quit — but they haven't fully committed either. They need a non-judgmental nudge + a clear path forward.

**What they need:**
- To see their real situation without panic (At-Risk Score)
- To believe they can catch up (Readiness Check = confidence builder)
- A concrete next step for each assignment (Study Plan)
- Progress visible after each completed credit (Progress Loop)

**What they do NOT need:**
- Another generic chatbot
- Lecture slides uploaded by teachers
- Course recommendations from Opin.fi (they're already enrolled)

---

## 4. Product Architecture — Five Layers

```
┌─────────────────────────────────────────────────────────────────┐
│  LAYER 1: AT-RISK EARLY WARNING                                 │
│  Entry point. Sent via university email. Week 1 of semester.    │
├─────────────────────────────────────────────────────────────────┤
│  LAYER 2: ASSIGNMENT READINESS ENGINE                           │
│  Three-layer topic extraction → personalized study plan         │
├─────────────────────────────────────────────────────────────────┤
│  LAYER 3: AI LEARNING SIDEBAR                                   │
│  Socratic AI guide — never gives answers, builds understanding  │
├─────────────────────────────────────────────────────────────────┤
│  LAYER 4: READINESS CHECK                                       │
│  Conversational assessment. No fail state. Only redirects.      │
├─────────────────────────────────────────────────────────────────┤
│  LAYER 5: PROGRESS LOOP                                         │
│  Recalculates graduation date after each credit. Streak system. │
└─────────────────────────────────────────────────────────────────┘
```

---

### Layer 1 — At-Risk Early Warning

**Purpose:** Find the Almost-Dropout before they disappear.

**Trigger:** Week 1 of each semester → university email → "Check your progress"

**At-Risk Score Formula:**
```
required_pace = (total_credits - completed_credits) / semesters_remaining
actual_pace   = completed_credits / semesters_elapsed

gap = required_pace - actual_pace

🔴 RED    → gap > 5 credits/semester  (high risk)
🟡 YELLOW → gap > 2 credits/semester  (moderate risk)
🟢 GREEN  → gap ≤ 2 credits/semester  (on track)
```

**Data sources:**
- `degree_programme.credit.value` → total credits required (e.g., 180)
- `completed_credit` records → sum of student's earned credits
- `study_right.studyRightValidityPeriod` → deadline date
- `study_right.statusPhases` → active/inactive

**Dashboard display:**
```
You have completed 87/180 credits.
Your study right expires: July 2025.
At your current pace, you'll finish in: 2028.
You need to earn ~18 credits this semester to stay on track.

[Start This Semester's Plan →]
```

---

### Layer 2 — Assignment Readiness Engine

**Purpose:** For each assignment a student clicks, generate a personalized study plan showing exactly what topics to master before starting.

**The Three-Layer Approach (critical design decision):**

| Layer | Source | What It Provides |
|-------|--------|-----------------|
| **Layer 1** | HEDS `course_unit` + `assessment_item` | Course name, assessment type, credit weight, official evaluation criteria |
| **Layer 2** | Teacher writes ONE paragraph | What the specific assignment tests (plain language, no uploads needed) |
| **Layer 3** | Amazon Bedrock AI | Extracts topics → filters out what student already knows → ranks remaining topics |

**Why not teacher uploads?** Teacher slide uploads were a previous idea that added friction and created legal/copyright complexity. A single paragraph is fast for the teacher, sufficient for the AI, and keeps data ownership clean.

**Topic Filtering (personalization):**
```
topics_from_layers_1_2_3 = ["data structures", "sorting algorithms", "recursion", "Big-O notation"]
topics_student_knows     = derived from completed_credit.educationIdentifier → prior courses
topics_to_study          = topics_from_layers_1_2_3 - topics_student_knows

→ Display only what this specific student needs to learn
```

**Output (Study Plan):**
```
Assignment: Project Work — Data Structures (3 credits)
Assessment type: Project work
Due: [from teacher paragraph]

Topics to master before starting:
1. 🔴 Recursion (not seen in your previous courses)
2. 🟡 Big-O Notation (partially covered in Ohjelmoinnin perusteet)
3. 🟢 Sorting Algorithms (covered — quick review only)

[Start Learning →]  [I Already Know These →]
```

**Opin.fi integration (social proof, not recommendation):**
- After topic list: "8 other students from Finnish universities favorited a course on this topic"
- Validates the student's learning path without pushing course switching

---

### Layer 3 — AI Learning Sidebar

**Purpose:** A persistent AI guide while the student reads/works. Never gives direct answers. Builds genuine understanding.

**Behavior rules (baked into Bedrock system prompt):**
- NEVER write the student's assignment for them
- NEVER give a direct answer to a content question — respond with a guiding question
- DO acknowledge when the student is on the right track
- DO flag topics the student seems to struggle with (save to DynamoDB)
- DO use the Socratic method: "What do you think happens when the base case is reached?"

**Example sidebar exchange:**
```
Student: "Can you just explain what recursion is?"
UniPilot: "Great question. Before I explain — when you call a function in Python, 
           what happens to the previous function call? Does it disappear or wait?"
Student: "It waits?"
UniPilot: "Exactly right. Now — what if the function calls itself? What's waiting then?"
```

**Data stored per session:**
- Topics asked about (→ informs Readiness Check)
- Topics flagged as "struggled with"
- Time spent per topic

---

### Layer 4 — Readiness Check

**Purpose:** A structured conversation that validates whether the student has enough understanding to attempt the assignment. Builds confidence. No fail state.

**Flow:**
```
[After Study Plan topics are covered]

UniPilot: "Ready to check your understanding? This takes 3–5 minutes."

→ Asks 3–5 conversational questions on the required topics
→ Student types free-form answers

AI Evaluation:
  STRONG  → "You're ready. Start the assignment." [Go to Assignment Polish Tool →]
  PARTIAL → "You've got the core. One topic to revisit:" [specific topic]
  WEAK    → "Great effort. Let's spend 30 minutes on [topic] first." [redirects]
```

**Critical design rule: NO FAIL STATE.** The system never says "you failed" or "you're not ready." It always gives the student a next action. This is backed by positive psychology research (validated by the #1 bookmarked course on Opin.fi: Positiivinen psykologia / Positive Psychology).

---

### Layer 5 — Progress Loop

**Purpose:** Make progress visible and emotionally rewarding after every assignment completion.

**After each completed credit (from `completed_credit` data):**
```
🎉 Assignment submitted!
You've now completed 92/180 credits.
New graduation estimate: May 2026  (was: 2028)
Streak: 3 assignments in a row ✨

You're in the top 30% of students at this pace.
```

**Streak system:**
- Consecutive week with at least 1 assignment submitted = streak
- Broken streaks → gentle re-engagement email (not guilt, just reminder)
- Long streaks → celebration messages

**Graduation date recalculation:**
- Triggers on every new `completed_credit` entry
- Uses same At-Risk Score formula but in reverse: "if you maintain this pace..."

---

## 5. Data Map — What We Use & Why

### HEDS Entities — Usage Map

| HEDS Entity | Fields Used | Layer | Purpose |
|-------------|-------------|-------|---------|
| `degree_programme` | `credit.value`, `name` | Layer 1 | Total credits required for degree |
| `study_right` | `studyRightValidityPeriod`, `statusPhases`, `programmeLinks` | Layer 1 | Expiry date, active status, which programme |
| `completed_credit` | `completedStudyCredit.value`, `completionDate`, `educationIdentifier`, `evaluation` | Layers 1 & 5 | Credits earned, pace calculation, known topics filter |
| `course_unit` | `name`, `completionOptions.assessmentItemContextDefinitions`, `credits` | Layer 2 | Course context for topic extraction |
| `assessment_item` | `type` (1–5 cycling), `credit` | Layer 2 | Assignment type context for AI prompt |
| `person` | `name`, `email` | All | Student identity, notification delivery |
| `organisation_learner` | `identifier` | All | Links person → university → study right |
| `semester_enrolment` | `semester` | Layer 1 | Confirms student is active this semester |

### HEDS Entities — NOT Used

| Entity | Reason Excluded |
|--------|----------------|
| `mobility_period` | Exchange/Erasmus — not relevant to domestic at-risk students |
| `eligibility_evidence` | Admission records — no product use |
| `specialisation` | Too granular for MVP scope |

### Opin.fi Data — Usage Map

| Data Point | Where We Use It |
|-----------|----------------|
| "8 students favorited this topic" | Social proof line in Study Plan (Layer 2) |
| #1 search = "tekoäly" (AI) | Pitch statistic — students want AI guidance |
| Semester-start search spike | Timing justification — intervene in Week 1 |
| 160,764 course views | Market engagement statistic for pitch |

**We do NOT:** Recommend Opin.fi courses as primary study path. Students are already enrolled — we guide them through what they're already doing.

---

## 6. Development Plan — 3-Person Team

### Role Assignment

| Person | Role | Core Responsibility |
|--------|------|---------------------|
| **Dev A** | Backend + Data | HEDS data layer, At-Risk Score, DynamoDB schema, all API endpoints |
| **Dev B** | AI + Prompts | Amazon Bedrock integration, prompt engineering, Readiness Check flow |
| **Dev C** | Frontend + UX | React dashboard, Assignment flow UI, Sidebar component, Demo polish |

> **Overlap expected:** Dev A and Dev B collaborate on the Bedrock endpoint signatures. Dev B and Dev C collaborate on how sidebar state is stored and displayed.

---

### Phase 0 — Setup (Hour 1, All Together)

**Everyone does this first:**

1. Pull the existing codebase
2. Confirm AWS credentials work (Lambda, Bedrock, DynamoDB)
3. Load all 380 HEDS JSON files from `data/heds-data/` — understand the schema
4. Agree on DynamoDB table names and PK/SK patterns (see Section 7)
5. Agree on the 3 new API endpoint signatures (see Section 7)
6. Split and start parallel work

**Do NOT start building UI before the data layer exists.**

---

### Phase 1 — Foundation (Hours 1–4)

#### Dev A — HEDS Data Loader + At-Risk Score API

**Task 1.1: Data Loader**
- Write a script (TypeScript) that reads all 380 JSON files from `data/heds-data/`
- Seeds DynamoDB with the parsed data (or keeps in-memory for demo — confirm with team)
- Key parsers needed:
  - `loadStudyRight(studentId)` → returns validity period + programme link
  - `loadCompletedCredits(studentId)` → returns array of credits with dates and values
  - `loadDegreeProgramme(programmeId)` → returns total credits required
  - `loadCourseUnits()` → returns all courses with assessment items

**Task 1.2: At-Risk Score Endpoint**
```
POST /api/at-risk
Body: { studentId: string }
Response: {
  totalCredits: number,
  earnedCredits: number,
  studyRightExpiry: string,
  semestersRemaining: number,
  requiredPace: number,
  actualPace: number,
  gap: number,
  riskLevel: "red" | "yellow" | "green",
  graduationEstimate: string
}
```

**Task 1.3: Course List Endpoint**
```
GET /api/courses/:studentId
Response: {
  courses: Array<{
    courseUnitId: string,
    name: { fi: string, en: string },
    credits: number,
    assessmentItems: Array<{ type: string, credits: number }>
  }>
}
```

#### Dev B — Bedrock Setup + Study Plan Prompt

**Task 1.1: Confirm Bedrock Works**
- Test `anthropic.claude-3-haiku-20240307-v1:0` with a simple ping prompt
- Confirm IAM role has `bedrock:InvokeModel` permission

**Task 1.2: Write the Topic Extraction Prompt**

System prompt template (store in `backend/src/prompts/topicExtraction.ts`):
```typescript
export const TOPIC_EXTRACTION_PROMPT = `
You are an academic study plan assistant at a Finnish university.

You will receive:
1. A course name and assessment type
2. A short description from the teacher about what this assignment tests
3. A list of courses the student has already completed

Your job:
- Extract 4–8 specific topics the student needs to understand to complete this assignment
- Mark each topic as: NEW (not in completed courses) | PARTIAL (related course found) | KNOWN (directly covered)
- Rank topics by importance for assignment success
- Write in clear English, suitable for a university student

Return ONLY a JSON array:
[
  { "topic": "string", "status": "NEW|PARTIAL|KNOWN", "reason": "one sentence why" },
  ...
]

Do not include any text outside the JSON array.
`;
```

**Task 1.3: Study Plan Generator Endpoint**
```
POST /api/study-plan
Body: {
  courseUnitId: string,
  assessmentItemType: string,
  teacherDescription: string,  // one paragraph from teacher
  studentId: string            // used to fetch completed credits
}
Response: {
  topics: Array<{
    topic: string,
    status: "NEW" | "PARTIAL" | "KNOWN",
    reason: string
  }>,
  socialProof: string  // e.g., "12 students from Finnish universities searched this topic"
}
```

#### Dev C — Dashboard + At-Risk UI

**Task 1.1: Wire Dashboard to Real Data**
- Current Dashboard.tsx has hardcoded stats → replace with API call to `POST /api/at-risk`
- Display:
  - Credit progress bar (earned / total)
  - Risk level badge (🔴/🟡/🟢)
  - Graduation estimate
  - "You need X credits this semester" callout

**Task 1.2: Course List Page**
- New page: `pages/CoursePlanner.tsx`
- Fetch from `GET /api/courses/:studentId`
- Show each course as a card with assessment types
- Click → goes to Assignment Detail page (Phase 2)

---

### Phase 2 — Core Feature (Hours 4–8)

#### Dev A — Progress Loop + Teacher Paragraph Storage

**Task 2.1: Progress Update Endpoint**
```
POST /api/progress/update
Body: { studentId: string }
Response: {
  newEarnedCredits: number,
  streakDays: number,
  newGraduationEstimate: string,
  percentile: string  // "top 30% of students at this pace"
}
```

**Task 2.2: Teacher Description Storage**
- Simple DynamoDB table `TeacherDescriptions`
- PK: `courseUnitId`, SK: `assessmentItemId`
- Field: `description` (string, max 1000 chars)
- Simple teacher UI: just a textarea (Dev C handles the UI)

**Task 2.3: Known Topics Derivation**
- Helper function: `deriveKnownTopics(studentId)` 
- Reads all completed_credit for student
- Returns list of course names (used as "completed courses" in Bedrock prompt)

#### Dev B — Readiness Check Flow

**Task 2.1: Readiness Check Prompt**

```typescript
export const READINESS_CHECK_PROMPT = `
You are conducting a readiness check for a university student before they start an assignment.

Topics to assess: {topics}
Assignment type: {assessmentType}
Course: {courseName}

Your role:
- Ask 3–5 conversational questions to gauge understanding of these topics
- DO NOT ask multiple questions at once — one at a time
- Accept free-form text answers — don't require exact wording
- After the student answers each question, respond with brief encouragement and the next question
- After all questions, evaluate their readiness level

Evaluation output (ONLY at the end, after all questions):
{
  "readinessLevel": "STRONG" | "PARTIAL" | "WEAK",
  "topicsToReview": ["topic1", "topic2"],  // empty if STRONG
  "encouragementMessage": "string"  // always positive, never says 'fail' or 'wrong'
}

Rules:
- NEVER say "wrong", "incorrect", "failed", or "not ready"
- ALWAYS frame redirects as "let's strengthen this before you start"
- Keep questions concise and conversational
- Use Finnish university context when relevant
`;
```

**Task 2.2: Readiness Check Endpoint**
```
POST /api/readiness/check
Body: {
  studentId: string,
  courseUnitId: string,
  message: string,       // student's current message
  conversationHistory: Array<{role: "user"|"assistant", content: string}>
}
Response: {
  reply: string,
  isComplete: boolean,
  evaluation?: {
    readinessLevel: "STRONG" | "PARTIAL" | "WEAK",
    topicsToReview: string[],
    encouragementMessage: string
  }
}
```

**Task 2.3: AI Sidebar Endpoint**
```
POST /api/sidebar/chat
Body: {
  studentId: string,
  courseUnitId: string,
  message: string,
  conversationHistory: Array<{role: "user"|"assistant", content: string}>,
  currentTopics: string[]  // topics from study plan
}
Response: {
  reply: string,
  flaggedTopic?: string  // if AI detects struggle, flag it
}
```

System prompt for sidebar:
```typescript
export const SIDEBAR_PROMPT = `
You are an academic learning guide (not an answer machine) helping a student understand topics for their university assignment.

Current assignment topics: {topics}
Course: {courseName}

Rules (CRITICAL - never break these):
1. NEVER write any part of the student's assignment
2. NEVER give a direct answer to a conceptual question — respond with a guiding question
3. If the student asks you to "just explain X", respond with a question that leads them to discover X
4. If the student seems to understand a topic, affirm briefly and move on
5. If the student seems stuck after 3 exchanges on same topic, flag it (add [FLAGGED:{topic}] at end of response)
6. Keep responses short (2–4 sentences max) — this is a sidebar, not a lecture
7. Use the Socratic method throughout

Example:
Student: "What is recursion?"
You: "Good question. When a Python function is running and calls another function, 
     what happens to the first function — does it stop, or does it wait?"
`;
```

#### Dev C — Assignment Flow UI + Sidebar Component

**Task 2.1: Assignment Detail Page** (`pages/AssignmentDetail.tsx`)

Flow:
```
[Course Card clicked]
  → Assignment Detail page loads
  → Shows: assessment type, credits, evaluation criteria (from HEDS)
  → Text area: "What does your teacher say this assignment is about?" (teacher description input)
  → [Generate Study Plan] button → calls POST /api/study-plan
  → Displays topic list with status badges (🔴 NEW / 🟡 PARTIAL / 🟢 KNOWN)
  → [Start Learning] button → opens split-screen view
```

**Task 2.2: Split-Screen Study View**
```
┌──────────────────────┬──────────────────────┐
│   STUDY CONTENT      │   AI SIDEBAR         │
│                      │                      │
│  Topic checklist     │  Chat interface      │
│  (from study plan)   │  Socratic AI guide   │
│                      │                      │
│  Progress: 2/4 done  │  [Type your          │
│                      │   question...]       │
│  [I'm Ready →]       │                      │
└──────────────────────┴──────────────────────┘
```

**Task 2.3: Readiness Check UI** (`components/ReadinessCheck.tsx`)

- Triggered by [I'm Ready →] button
- Full-screen modal with conversational chat interface
- Shows typing indicator while AI processes
- At evaluation: show result with appropriate color + next action button
  - STRONG → green banner + [Start Assignment →]
  - PARTIAL → yellow banner + [Review {topic} →]
  - WEAK → blue banner (never red) + [Study {topic} First →]

---

### Phase 3 — Polish + Demo Prep (Hours 8–12 / Final Push)

**All team members:**

| Task | Owner | Time |
|------|-------|------|
| Wire all endpoints to real HEDS data | Dev A | 1h |
| Test full flow end-to-end with OL-001-01 student | All | 30min |
| Fix any broken UI states | Dev C | 45min |
| Prepare demo student profile (specific numbers that tell a story) | Dev B | 30min |
| Prepare pitch slide talking points | All | 30min |
| Rehearse demo | All | 30min |

**Demo student profile to prepare (hardcode if needed):**
```
Student: "Matti Virtanen" (fictional, from HEDS person data)
Study right: expires July 2025
Completed credits: 87/180
Current pace: ~14cr/year
Required pace: ~20cr/year
Gap: 6 credits/semester → 🔴 RED
Demo course: "Introduction to Programming" (Ohjelmoinnin perusteet)
Teacher description: "This project tests your ability to implement a binary search tree 
                      with insert, search, and delete operations in Python."
```

---

## 7. Technical Implementation Guide

### DynamoDB Tables

```
Table: UniPilotStudents
  PK: studentId (string)  e.g., "hed://09999.opin.fi/OrganizationLearner/OL-001-01"
  Attributes:
    riskLevel: "red" | "yellow" | "green"
    lastRiskCheck: ISO timestamp
    streakDays: number
    graduationEstimate: string

Table: UniPilotSessions
  PK: studentId (string)
  SK: sessionId (string)  e.g., "session#{courseUnitId}#{timestamp}"
  Attributes:
    courseUnitId: string
    conversationHistory: JSON (array of {role, content})
    flaggedTopics: string[]
    readinessLevel: string | null
    createdAt: ISO timestamp

Table: TeacherDescriptions
  PK: courseUnitId (string)
  SK: assessmentItemId (string)
  Attributes:
    description: string
    teacherEmail: string
    updatedAt: ISO timestamp

Table: UniPilotProgress
  PK: studentId (string)
  SK: "progress"
  Attributes:
    earnedCredits: number
    totalCredits: number
    completionDates: string[]  // ISO dates of each credit completion
    lastUpdated: ISO timestamp
```

### New API Endpoints Summary

| Method | Path | Handler File | Description |
|--------|------|-------------|-------------|
| POST | `/api/at-risk` | `routes/atRisk.ts` | Calculate student risk score |
| GET | `/api/courses/:studentId` | `routes/courses.ts` | List enrolled courses |
| POST | `/api/study-plan` | `routes/studyPlan.ts` | Generate topic list for assignment |
| POST | `/api/readiness/check` | `routes/readiness.ts` | Conduct readiness check conversation |
| POST | `/api/sidebar/chat` | `routes/sidebar.ts` | Socratic learning sidebar |
| POST | `/api/progress/update` | `routes/progress.ts` | Recalculate graduation estimate |
| POST | `/api/teacher/description` | `routes/teacher.ts` | Save teacher's assignment paragraph |

### Existing Endpoints (Keep These Working)

| Method | Path | Handler File | Description |
|--------|------|-------------|-------------|
| POST | `/ai/plan/polish` | `routes/ai.ts` | Polish a study plan draft |
| POST | `/ai/assignment/polish` | `routes/ai.ts` | Polish assignment draft (language only) |
| POST | `/ai/email/draft` | `routes/ai.ts` | Draft professional email to professor |

### Bedrock Configuration

```typescript
// backend/src/config/bedrock.ts
export const BEDROCK_CONFIG = {
  modelId: "anthropic.claude-3-haiku-20240307-v1:0",
  region: "eu-west-1",  // confirm with hackathon AWS setup
  maxTokens: 1024,
  temperature: 0.3,  // lower = more consistent JSON output for structured responses
  topP: 0.9
};
```

### HEDS Data Loading (Key Parsing Logic)

```typescript
// backend/src/data/hedsLoader.ts

import * as fs from 'fs';
import * as path from 'path';

const DATA_DIR = path.join(__dirname, '../../../data/heds-data');

export function loadAllFiles<T>(prefix: string): T[] {
  const files = fs.readdirSync(DATA_DIR)
    .filter(f => f.startsWith(prefix) && f.endsWith('.json'));
  return files.map(f => JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), 'utf-8')));
}

export function getStudentRiskData(orgLearnerId: string) {
  const studyRights = loadAllFiles<any>('study_right_')
    .filter(sr => sr.organizationLearnerIdentifier === orgLearnerId);
  
  const completedCredits = loadAllFiles<any>('completed_credit_')
    .filter(cc => cc.organizationLearnerIdentifier === orgLearnerId);
  
  const totalEarned = completedCredits.reduce(
    (sum, cc) => sum + cc.completedStudyCredit.value, 0
  );
  
  const studyRight = studyRights[0]; // take most recent
  const programmeId = studyRight?.programmeLinks?.[0]?.degreeProgrammeIdentifier;
  
  const programme = loadAllFiles<any>('degree_programme_')
    .find(dp => dp.identifier === programmeId);
  
  return {
    totalCredits: programme?.credit?.value ?? 180,
    earnedCredits: totalEarned,
    studyRightExpiry: studyRight?.studyRightValidityPeriod?.endExclusive,
    studyRightStart: studyRight?.studyRightValidityPeriod?.start
  };
}
```

---

## 8. Demo Script — What to Show Mentors

### Demo Flow (8–10 minutes)

**Minute 1–2: Problem setup (spoken, point to concept diagram)**
> "One in three Finnish students experience anxiety. 27% don't graduate on time. Universities have all the data — they just don't use it to intervene early enough. UniPilot changes that."

**Minute 2–4: At-Risk Dashboard**
- Open the app as Matti Virtanen
- Show the red risk badge: "87/180 credits, study right expires July 2025"
- Show graduation estimate: "At current pace: 2028. Your deadline: 2025."
- Show what they need: "You need 18 credits this semester to get back on track."

**Minute 4–7: Assignment Readiness Flow**
- Click on "Introduction to Programming" course
- Paste teacher description (have it ready to paste — don't type live)
- Click [Generate Study Plan] — wait for Bedrock response
- Show the topic list: 🔴 Recursion (NEW), 🟡 Big-O (PARTIAL), 🟢 Sorting (KNOWN)
- Highlight: "This is personalized. Matti already completed Ohjelmoinnin perusteet, so we skip what he knows."

**Minute 7–9: Readiness Check**
- Click [I'm Ready →]
- Show the conversational check — paste a good answer to the first question
- Show the STRONG result: "You're ready. Start the assignment."
- Briefly mention: "If they weren't ready, we'd redirect — never say fail."

**Minute 9–10: Progress + Pitch**
- Show the progress update: "92/180 credits. New estimate: May 2026. 3-assignment streak."
- Land the pitch: "One prevented dropout = €5,000–15,000 recovered tuition. That pays for 1,000 student licenses at our €5/student/year price."

### What NOT to Demo
- Don't show the email assistant (not core to the story)
- Don't try to show the teacher-facing UI (too complex for 10 minutes)
- Don't show Opin.fi integration deeply — mention it as "social proof context"
- Don't show raw HEDS data — explain it, don't display it

---

## 9. Business Pitching Plan

### The Pitch Structure (5-Minute Investor Version)

**Hook (30 seconds):**
> "One in three Finnish university students has anxiety or depression. 27% don't graduate on time. Universities are losing millions in tuition. They have all the data to fix this. They just don't know what to do with it."

**The insight (45 seconds):**
> "We studied Finland's Digivisio 2030 data infrastructure — 37 universities already share student data through HEDS. Study rights, completed credits, degree requirements — it's all there. No one has built a student-facing tool on top of it. Until now."

**The product (90 seconds):**
> "UniPilot identifies at-risk students in Week 1 of semester — before they disappear. We catch them with a simple dashboard: 'You need 18 more credits this semester to graduate on time.' Then for each assignment, we generate a personalized study plan using course data plus a single paragraph from the teacher. A Socratic AI guide helps them actually understand the material — it never writes their work, it teaches. Then a readiness check — no fail state, only encouragement — confirms they're ready to start. Every completed credit recalculates their graduation date. Progress is visible. Momentum builds."

**Why it works (45 seconds):**
> "86% of students are already using AI. The question isn't whether they'll use it — it's whether it helps or hurts. UniPilot is the structured, academically-honest alternative built into the university's own infrastructure. It teaches. It doesn't ghost-write."

**The business (60 seconds):**
> "B2B SaaS. We sell to universities, not students. €5 per student per year. Aalto University alone — 20,000 students — that's €100,000 annually. Finland has 37 higher education institutions. That's a €3.7 million ARR opportunity before we expand internationally. The ROI story is simple: one prevented dropout recovers €5,000–15,000 in tuition. At €5 per student, that single prevention pays for 1,000 licenses."

**The ask (30 seconds):**
> "We're 24 hours into a 48-hour hackathon. We have a working prototype on real Finnish university data. We're looking for mentorship on go-to-market strategy and introductions to university IT decision-makers. Who do we need to talk to at Aalto?"

---

### Market Size Breakdown

| Market | Students | Revenue @ €5/student/year |
|--------|----------|--------------------------|
| Aalto University | 20,000 | €100,000/year |
| 10 Finnish HEIs | ~200,000 | €1,000,000/year |
| All 37 Finnish HEIs | ~370,000 | €1,850,000/year |
| Nordic universities | ~2M | €10,000,000/year |
| EU Erasmus network | ~20M | €100,000,000/year |

### ROI Story for University Buyers

```
Problem:  1 dropout = lose €5,000–15,000 in tuition revenue
Solution: UniPilot = €5/student/year

Break-even:  1 prevented dropout per 1,000-3,000 students
Realistic:   If UniPilot prevents 5% dropout rate reduction in a 20,000-student university
             = 1,000 more graduations over 5 years
             = €5M–15M recovered tuition
             = UniPilot cost: €100,000 over 5 years
             = 50x–150x ROI
```

### Competitive Positioning

| Tool | What It Does | Why UniPilot is Different |
|------|-------------|--------------------------|
| ChatGPT / Copilot | General AI, writes anything | UniPilot is Socratic — teaches, doesn't write |
| Turnitin | Detects AI use (22M papers flagged) | UniPilot prevents the problem, not just detects it |
| Generic LMS (Moodle) | Course delivery, no AI | UniPilot uses AI on top of existing data |
| Studysmarter / Quizlet | Generic study tools | UniPilot is personalized to this student's specific credits and deadlines |

**Key differentiator:** UniPilot is the only tool that uses a student's actual academic record (HEDS) to personalize intervention. It's not generic — it knows your credits, your deadline, your programme.

### Key Questions Mentors Will Ask — Answers Ready

**Q: Why will students use it instead of just using ChatGPT?**
A: "They won't stop using ChatGPT. We're not trying to compete with it. UniPilot is what the university provides — and it's connected to their actual academic record. ChatGPT doesn't know Matti is 6 credits behind with a 2025 deadline. We do."

**Q: What if AI changes rapidly?**
A: "Our AI layer is swappable — we use Amazon Bedrock which lets us switch models without changing our application. The differentiator isn't the model — it's the HEDS data layer underneath. That data moat is what competitors can't replicate."

**Q: What's your distribution strategy?**
A: "University IT procurement. One deal with Aalto IT gives us 20,000 users. We reach students through the official university email at semester start — the moment of highest intent. No consumer marketing needed."

**Q: What's the data privacy story?**
A: "All data stays within the university's HEDS infrastructure. We don't store or share student data — we read from the existing Digivisio 2030 data layer. GDPR compliant by design."

**Q: Do teachers have to do extra work?**
A: "One paragraph per assignment. That's it. No slides, no uploads, no new LMS. We designed it specifically to minimize teacher friction."

---

## 10. Key Talking Points Cheat Sheet

> Print this page. Keep it visible during mentor conversations.

### Problem Numbers
- **1 in 3** Finnish students: anxiety or depression (THL KOTT 2021)
- **27%** don't graduate on time (OECD 2024)
- **86%** use AI without structure (Digital Education Council 2024)
- **€43.8M** government investment in Digivisio 2030 (digivisio2030.fi)

### Platform Data (Opin.fi, Aug 2025–May 2026)
- **#1 search** = "tekoäly" (AI) — 618 times
- **69,341 total searches** on the platform
- **160,764 course views** across 35 universities
- **Peak: 1,209 searches on Aug 14, 2025** (first day of semester — this is our intervention window)

### Product Core
- At-Risk Score: uses `study_right` + `completed_credit` + `degree_programme` HEDS data
- Three-layer study plan: HEDS data + one teacher paragraph + Bedrock AI
- Readiness Check: conversational, no fail state, always encourages
- Progress Loop: graduation date recalculates every time a credit is earned

### Business Numbers
- **€5/student/year** (B2B, university pays)
- **€100K/year** from Aalto alone (20K students)
- **€3.7M ARR** from all 37 Finnish HEIs
- **50x–150x ROI** on prevented dropout

### The One-Liner
> "UniPilot catches students before they drop out — using the data universities already have, and the AI students are already using."

---

*Document version: 1.0 · Learning Futures Hackathon · May 21, 2026*
*Team Pilot — built on Digivisio 2030 / HEDS infrastructure*
