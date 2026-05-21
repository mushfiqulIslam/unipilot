# UniPilot — Assignment Coach Prototype Plan

> Dropout Student Support: RAG-Powered Study Planner + AI Chat Agent

---

## Concept

A dropout student returning to studies selects an upcoming assignment. The system:

1. **Analyzes** the assignment description to identify what the student needs to know
2. **Matches** required topics against teacher-provided course content (knowledge base)
3. **Generates** a personalized study plan — "learn these topics before attempting the assignment"
4. **Links** each topic to the actual course material
5. **Provides** a RAG-powered chat agent to answer follow-up questions about the topics

---

## Data Inventory

### In-Memory Knowledge Base (for RAG)

Source: `backend/src/data/index.ts` — existing hardcoded mock data.

| Source | Identifier | English Content | Length |
|--------|-----------|----------------|--------|
| CourseUnit | `cu-cs101` | "Introduction to programming concepts using Python. Covers variables, control flow, functions, and basic data structures." | ~25 words |
| CourseUnit | `cu-cs201` | "Advanced programming with Python and Java. Object-oriented programming, data structures, and algorithms." | ~20 words |
| CourseUnit | `cu-math101` | "Limits, derivatives, and integrals of single-variable functions." | ~10 words |
| CourseUnit | `cu-cs150` | "Fundamental data structures and algorithms. Time and space complexity analysis." | ~15 words |
| CourseUnit | `cu-eng101` | "Academic writing, reading, and oral communication skills in English." | ~12 words |
| StudyModule | `mod-cs-core` | Core CS Studies (60cr) — Programming 1+2, DSA | synthesized |
| StudyModule | `mod-math-core` | Mathematics (30cr) — Calculus, Linear Algebra | synthesized |
| StudyModule | `mod-lang` | Language Studies (5cr) — Academic English | synthesized |
| Assignment | `asgn-math101-hw3` | "20 problems on substitution method, integration by parts, and partial fractions. Show all working steps." | ~20 words |
| Assignment | `asgn-cs101-01` | "Complete 10 programming exercises covering variables, data types, if-else, and loops." | ~15 words |
| Assignment | `asgn-cs201-01` | "Design and implement a class hierarchy for a library management system. Include inheritance, encapsulation, polymorphism." | ~20 words |
| Assignment | `asgn-eng101-essay` | "Write a 1500-word academic essay on the impact of AI in higher education. APA 7th edition. Minimum 5 academic sources." | ~25 words |
| Assignment | `asgn-cs150-01` | "Implement and benchmark 5 sorting algorithms. Plot time complexity graphs. Write analysis report." | ~18 words |
| Assignment | `asgn-cs201-02` | "Implement Dijkstra's shortest path and BFS/DFS graph traversal in Java. Analyze time complexity." | ~18 words |
| Assignment | `asgn-cs101-02` | "Build a CLI application in Python with user input, functions, file I/O, and error handling." | ~18 words |

**Total: ~15 chunks, ~250 words total. Small enough to send entire corpus to Claude.**

### RAG Strategy

Given the small knowledge base, we use a **pseudo-RAG** approach:

1. Claude analyzes the assignment description → identifies prerequisite topics
2. System maps topics to source identifiers (course codes, study modules)
3. For chat: relevant content chunks are injected into the prompt as context
4. No embedding/vector math needed — the corpus fits in a single Claude prompt

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND                                │
│  ┌──────────────────────────┐  ┌──────────────────────────────┐ │
│  │  /coach  (new page)      │  │  Components                  │ │
│  │                          │  │                              │ │
│  │  Left Panel:             │  │  StudyPlan.tsx (new)         │ │
│  │  - Assignment selector   │  │  ChatAgent.tsx (new)         │ │
│  │  - AI-generated topics   │  │                              │ │
│  │  - Topic links/cards     │  │                              │ │
│  │                          │  │                              │ │
│  │  Right Panel:            │  │                              │ │
│  │  - Study plan timeline   │  │                              │ │
│  │  - Chat agent for Q&A    │  │                              │ │
│  └──────────────────────────┘  └──────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                          BACKEND                                │
│                                                                 │
│  router.ts ─────────────────────────────────────────────────┐   │
│  ├── POST /api/ai/coach     → routes/ai.ts (coachAssignment)│   │
│  ├── POST /api/ai/chat      → routes/ai.ts (chatQuestion)   │   │
│  │                                                           │   │
│  ├── services/claude.ts                                     │   │
│  │   ├── buildCoachPrompt()  — analyze assignment, match    │   │
│  │   │                          topics, generate plan       │   │
│  │   └── buildChatPrompt()   — RAG chat with context        │   │
│  │                                                           │   │
│  └── services/rag.ts (new)                                  │   │
│      ├── getAllTopics()      — list all knowledge chunks    │   │
│      └── getContentForTopics() — retrieve by source ID      │   │
│                                                                 │
│  data/index.ts                                                │
│  └── getAllKnowledgeChunks()  — structured topic corpus      │
└─────────────────────────────────────────────────────────────────┘
```

---

## Data Flow

```
Student opens /coach
    │
    ▼
Selects assignment: "Homework Set 3 — Integration Techniques" (due May 21)
    │
    ▼
POST /api/ai/coach { assignment_id: "asgn-math101-hw3" }
    │
    ▼
Claude receives prompt:
  - Assignment description: "20 problems on substitution method,
    integration by parts, and partial fractions"
  - Available topics from knowledge base (all course + study module content)
    │
    ▼
Claude analyzes → returns JSON:
  {
    "prerequisites": [
      { "topic": "Differentiation Review", "sourceId": "cu-math101",
        "reason": "Integration techniques require solid differentiation skills" },
      { "topic": "Substitution Method", "sourceId": "mod-math-core",
        "reason": "Core technique for the assignment problems" },
      { "topic": "Integration by Parts", "sourceId": "mod-math-core",
        "reason": "Covered in assignment, builds on substitution" }
    ],
    "studyPlan": "1. Review differentiation (30 min) → 2. Learn substitution...",
    "estimatedHours": 4
  }
    │
    ▼
UI renders:
  - Topic cards with expandable content
  - Study plan timeline with estimated times
  - Chat agent ready for questions about integration techniques
```

---

## Implementation Tasks

### Backend (4 files to create/update)

| # | File | Action | Description |
|---|------|--------|-------------|
| B1 | `backend/src/data/index.ts` | Update | Add `getAllKnowledgeChunks()` returning structured topic corpus |
| B2 | `backend/src/services/rag.ts` | **New** | `getAllTopics()`, `getContentForTopics(sourceIds)` |
| B3 | `backend/src/services/claude.ts` | Update | Add `buildCoachPrompt()`, `buildChatPrompt()` |
| B4 | `backend/src/routes/ai.ts` | Update | Add `coachAssignment` + `chatQuestion` handlers |
| B5 | `backend/src/router.ts` | Update | Register new `/api/ai/coach` and `/api/ai/chat` routes |

### Frontend (5 files to create/update)

| # | File | Action | Description |
|---|------|--------|-------------|
| F1 | `frontend/src/pages/Coach.tsx` | **New** | Assignment Coach page with 2-column layout |
| F2 | `frontend/src/components/StudyPlan.tsx` | **New** | Displays prerequisite topic cards with content |
| F3 | `frontend/src/components/ChatAgent.tsx` | **New** | Chat interface for RAG Q&A |
| F4 | `frontend/src/App.tsx` | Update | Add `/coach` route |
| F5 | `frontend/src/api.ts` | Update | Add `coachAssignment()` + `chatQuestion()` API calls |
| F6 | `frontend/src/components/Layout.tsx` | Update | Add "Coach" nav item |

---

## API Contracts

### POST /api/ai/coach

```typescript
// Request
{
  assignment_id: string  // e.g. "asgn-math101-hw3"
}

// Response
{
  prerequisites: {
    topic: string;       // "Differentiation Review"
    sourceId: string;    // "cu-math101" — links to course content
    reason: string;      // "Integration requires solid differentiation"
  }[];
  studyPlan: string;     // Markdown-formatted study plan
  estimatedHours: number;
  disclaimer: string;
}
```

### POST /api/ai/chat

```typescript
// Request
{
  assignment_id: string;  // e.g. "asgn-math101-hw3"
  message: string;        // "How does the substitution method work?"
}

// Response
{
  answer: string;         // Claude's response with course context
  context: {
    sourceId: string;
    content: string;
  }[];
  disclaimer: string;
}
```

---

## Claude Prompt Templates

### Coach Prompt

```
You are an academic coach helping a dropout student return to their studies.

Assignment: {assignment_name} ({assignment_type})
Course: {course_name} ({course_code})
Description: {assignment_description}

Available course topics and content for reference:
{all_knowledge_base_content}

Analyze the assignment and:
1. Identify which prerequisite topics/concepts the student needs to learn before attempting this
2. Reference specific course materials by their source IDs
3. Generate a personalized study plan with estimated time per topic
4. Order topics logically (fundamental → advanced)

Return valid JSON only:
{
  "prerequisites": [{ "topic": "...", "sourceId": "...", "reason": "..." }],
  "studyPlan": "markdown-formatted study timeline",
  "estimatedHours": number
}
```

### Chat Prompt

```
You are a teaching assistant for {course_name}. A student is working on {assignment_name}.
Relevant course content: {relevant_content}

Student question: {message}

Answer based ONLY on the provided course content. If the content does not cover the question, say so honestly. Be encouraging and supportive.
```

---

## Estimated Implementation Time

| Phase | Tasks | Est. Time |
|-------|-------|-----------|
| Backend — data + RAG service | B1, B2 | 15 min |
| Backend — Claude prompts + routes | B3, B4, B5 | 25 min |
| Frontend — new components | F2, F3 | 30 min |
| Frontend — Coach page + routing | F1, F4, F5, F6 | 25 min |
| Integration + testing | — | 15 min |
| **Total** | | **~110 min** |

---

## Success Criteria for Demo

1. Select any assignment from the dropdown
2. System analyzes it and shows 2-5 prerequisite topics with reasons
3. Each topic card links to actual course content
4. Study plan is clear, ordered, and has time estimates
5. Chat agent answers topic-related questions using course context
6. Non-course questions get an honest "I don't have that in the course materials" response
