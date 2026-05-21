# UniPilot — AI Academic Copilot

An AI-powered academic companion built for the Learning Futures Hackathon (May 21-22, 2026). UniPilot helps students understand their graduation risk, generates personalized study plans, and provides an AI-guided learning experience.

---

## Architecture

```
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│  CloudFront  │───▶│  S3 (React)  │    │   DynamoDB   │
│  (CDN)       │    └──────────────┘    └──────────────┘
│              │                              ▲
│  /api/*      │───▶┌──────────────┐          │
│              │    │ API Gateway  │───▶┌──────┴──────┐    ┌──────────────┐
└──────────────┘    └──────────────┘    │   Lambda    │───▶│   S3 (Data)  │
                                        │  (Node 20)  │    └──────────────┘
                                        └──────┬──────┘
                                               │
                                        ┌──────▼──────┐
                                        │   Bedrock   │
                                        │  (Claude)   │
                                        └─────────────┘
```

- **Frontend**: React 18 + Vite + React Router 6, served from S3 via CloudFront
- **Backend**: Lambda function (Node.js 20) behind API Gateway HTTP API
- **Database**: DynamoDB single-table design (pay-per-request)
- **AI**: Amazon Bedrock (Claude 3 Haiku) for study plans and readiness checks
- **Data**: S3-hosted HEDS (Higher Education Data Schema) JSON dataset

---

## Quick Start — Run Locally

### Prerequisites

- Node.js 20+
- npm

### 1. Install dependencies

```bash
# Backend
cd backend && npm install

# Frontend
cd frontend && npm install
```

### 2. Run the frontend

```bash
cd frontend
npm run dev
```

Opens at `http://localhost:5173`. The frontend proxies `/api` requests to the deployed backend by default. Set `VITE_API_URL` to override.

### 3. Run backend locally (optional)

```bash
cd backend
npx tsx src/index.ts
```

> You need AWS credentials with access to the sandbox DynamoDB and S3.

---

## Running Tests

```bash
# Backend — 51 tests
cd backend && npm test

# Frontend — 97 tests
cd frontend && npm test

# With coverage
cd backend && npm test -- --coverage
cd frontend && npm test -- --coverage
```

**Current coverage:**

| Area | Tests | Statements | Branches |
|------|-------|-----------|----------|
| Backend | 51 | 89.2% | 72.5% |
| Frontend | 97 | 93.3% | 92.5% |
| **Total** | **148** | | |

---

## Deploying

### Full deploy (infrastructure + frontend + backend + data)

```bash
./scripts/deploy.sh your-team-name
```

### Frontend-only deploy (~30 seconds)

```bash
./scripts/deploy-frontend.sh your-team-name
```

### Backend-only deploy (~60 seconds)

```bash
./scripts/deploy-backend.sh your-team-name
```

### Tear down

```bash
./scripts/destroy.sh your-team-name
```

---

## API Reference

Full API documentation: [`docs/API_REFERENCE.md`](docs/API_REFERENCE.md)

### Dev A — Backend & Data

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/at-risk` | Calculate graduation risk score |
| `GET` | `/api/courses` | List all courses with assessment items |
| `GET` | `/api/progress/:studentId` | Student progress, streak, recent credits |
| `POST` | `/api/teacher/description` | Save teacher paragraph |
| `GET` | `/api/teacher/description/:id` | Fetch teacher paragraph |

### Dev B — AI & Prompts

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/study-plan` | Generate AI study plan with topic assessment |
| `POST` | `/api/readiness/check` | Conversational readiness evaluation |
| `POST` | `/api/sidebar/chat` | AI sidebar chat during study |

### Existing

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/items` | CRUD items (generic store) |
| `GET` | `/api/data` | List S3 dataset files |
| `GET` | `/api/data/:key` | Get S3 file contents |

---

## Frontend Pages

| Page | Route | Description |
|------|-------|-------------|
| Dashboard | `/` | Progress, risk badge, streak, recent credits |
| Course List | `/courses` | Browse all courses and assessment items |
| Assignment Detail | `/assignment/:courseId/:itemId` | Teacher description + study plan generation |
| Study View | `/study` | Split-screen: topic checklist + AI sidebar |
| Readiness Check | `/readiness` | Conversational readiness evaluation |
| Dataset | `/data` | Browse HEDS data files |

---

## Project Structure

```
unipilot/
├── backend/
│   ├── src/
│   │   ├── index.ts            # Lambda handler entry point
│   │   ├── router.ts           # Regex-based path router
│   │   ├── clients.ts          # DynamoDB, S3, Bedrock clients
│   │   ├── lib/
│   │   │   ├── hedsLoader.ts   # HEDS data loading from S3
│   │   │   ├── riskScore.ts    # At-risk calculation logic
│   │   │   └── response.ts     # Shared JSON response helper
│   │   └── routes/
│   │       ├── health.ts          # GET /api/health
│   │       ├── items.ts           # CRUD /api/items
│   │       ├── data.ts            # GET /api/data
│   │       ├── atRisk.ts          # POST /api/at-risk
│   │       ├── courses.ts         # GET /api/courses
│   │       ├── progress.ts        # GET /api/progress
│   │       ├── teacher.ts         # POST/GET /api/teacher/description
│   │       ├── studyPlan.ts       # POST /api/study-plan (Dev B)
│   │       ├── readiness.ts       # POST /api/readiness/check (Dev B)
│   │       └── sidebar.ts         # POST /api/sidebar/chat (Dev B)
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── main.tsx           # React entry point
│   │   ├── App.tsx            # Routes and layout
│   │   ├── api.ts             # Typed API client
│   │   ├── index.css          # Claymorphism design system
│   │   ├── components/
│   │   │   ├── RiskBadge.tsx      # Red/yellow/green risk indicator
│   │   │   ├── ProgressBar.tsx    # Credit progress with estimate
│   │   │   ├── TopicList.tsx      # Topic cards with status badges
│   │   │   └── ChatBox.tsx        # Reusable chat UI
│   │   └── pages/
│   │       ├── Dashboard.tsx          # / — Progress overview
│   │       ├── CourseList.tsx         # /courses
│   │       ├── AssignmentDetail.tsx   # /assignment/:id/:itemId
│   │       ├── StudyView.tsx         # /study — Split screen
│   │       ├── ReadinessCheck.tsx    # /readiness
│   │       └── Data.tsx             # /data — Dataset browser
│   ├── package.json
│   └── vite.config.ts
├── data/
│   └── heds-data/             # 380 HEDS JSON files (auto-uploaded to S3)
├── docs/
│   ├── API_REFERENCE.md       # Complete API documentation
│   ├── DEV_WORKPLAN.md        # Developer workplan (all 3 devs)
│   └── UNIPILOT_FINAL_PLAN.md # Hackathon plan and strategy
├── deployment/                # Infrastructure-as-code
├── scripts/                   # Deploy scripts
└── README.md
```

---

## Design System

**Style:** Claymorphism — soft 3D, chunky, playful, thick borders, double shadows

| Token | Value |
|-------|-------|
| Primary | `#0D9488` (teal) |
| Background | `#F0FDFA` |
| Text | `#134E4A` |
| CTA | `#EA580C` |
| Heading font | Baloo 2 |
| Body font | Nunito |
| Border radius | 12-16px |
| Shadows | Double shadow + border |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, React Router 6 |
| Backend | Node.js 20, TypeScript, AWS Lambda |
| Database | DynamoDB (single-table design) |
| Storage | S3 |
| AI | Amazon Bedrock (Claude 3 Haiku) |
| Testing | Vitest, Testing Library |
| Infra | CloudFormation/SAM |

---

## Environment Variables

| Variable | Where | Description |
|----------|-------|-------------|
| `TABLE_NAME` | Lambda | DynamoDB table name |
| `DATA_BUCKET` | Lambda | S3 bucket with HEDS data |
| `TEAM_NAME` | Lambda | Team identifier |
| `VITE_API_URL` | Frontend | API base URL (default: same origin) |

---

## Adding a New API Route

1. Create `backend/src/routes/myFeature.ts`
2. Export handler, use `json()` from `lib/response.ts`
3. Register in `backend/src/router.ts` routes array
4. Deploy: `./scripts/deploy-backend.sh your-team-name`

---

## Adding a New Frontend Page

1. Create `frontend/src/pages/MyPage.tsx`
2. Import and add `<Route>` in `frontend/src/App.tsx`
3. Add `<Link>` to navigation

---

## Cleanup

```bash
./scripts/destroy.sh your-team-name
```
