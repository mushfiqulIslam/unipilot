# UniPilot — Developer Workplan
### Learning Futures Hackathon · May 21–22, 2026
### One file per developer. Read only your section. Start immediately.

---

## Quick Orientation (everyone reads this first — 5 minutes)

### What exists already
```
unipilot/
  backend/src/
    index.ts          ← Lambda handler (don't touch)
    router.ts         ← Add your new routes here
    clients.ts        ← DynamoDB + S3 clients (already configured)
    routes/
      health.ts       ← Working example of a route
      items.ts        ← Working DynamoDB CRUD example
      data.ts         ← Working S3 read example
  frontend/src/
    App.tsx           ← Add new <Route> entries here
    pages/
      Home.tsx        ← Working example of a page with API call
      Data.tsx
      Items.tsx
  data/
    heds-data/        ← 380 JSON files (also uploaded to S3 as DATA_BUCKET)
```

### How to deploy
```bash
# From the unipilot/ root directory:
npm run deploy
```
That's it. It builds backend + frontend and pushes to AWS (Lambda + CloudFront + DynamoDB + S3).

### How to add a backend route (pattern from existing code)
1. Create `backend/src/routes/yourRoute.ts`
2. Export your handler function
3. Open `backend/src/router.ts` and add your route to the `routes` array
4. Done — no other config needed

### How to add a frontend page (pattern from existing code)
1. Create `frontend/src/pages/YourPage.tsx`
2. Open `frontend/src/App.tsx`
3. Import your page and add a `<Route>` and `<Link>`
4. Done

### The demo student ID (use this hardcoded for demo)
```
studentId = "hed://09999.opin.fi/OrganizationLearner/OL-001-01"
```
All 380 HEDS JSON files are linked to this ID. This is your demo user.

### HEDS data location
- **Local (for reading/parsing):** `unipilot/data/heds-data/*.json`
- **In AWS:** Same files are in `process.env.DATA_BUCKET` S3 bucket
- **For hackathon:** Read from S3 using the existing `s3Client` in `clients.ts`

---

## Sync Points (mandatory team check-ins)

| Time | What | Who |
|------|------|-----|
| **Hour 1 end** | Dev A shares exact API response shapes. Dev B and C copy them before coding. | All |
| **Hour 4 end** | At-Risk endpoint working? Study Plan endpoint working? Dev C connects both. | All |
| **Hour 8 end** | Full flow works end-to-end with demo student. Fix blockers together. | All |
| **Hour 10** | Freeze feature work. Only UI polish and demo prep. | All |

---
---

# DEV A — Backend & Data

**Your job:** HEDS data layer, At-Risk Score, Course List, Progress tracking, DynamoDB writes.
**You do NOT touch:** frontend pages, Bedrock/AI prompts (that's Dev B)

---

## Your files to create

```
backend/src/
  lib/
    hedsLoader.ts      ← reads HEDS data from S3
    riskScore.ts       ← at-risk calculation logic
  routes/
    atRisk.ts          ← POST /api/at-risk
    courses.ts         ← GET /api/courses/:studentId
    progress.ts        ← GET /api/progress/:studentId
    teacher.ts         ← POST /api/teacher/description
```

And you update:
```
backend/src/router.ts  ← register your 4 new routes
backend/src/clients.ts ← add BedrockClient (Dev B will use it)
```

---

## Step 1 — HEDS Loader (do this first, everything depends on it)

Create `backend/src/lib/hedsLoader.ts`:

```typescript
import { GetObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';
import { s3Client, DATA_BUCKET } from '../clients';

// Read one JSON file from S3
async function readJsonFromS3<T>(key: string): Promise<T> {
  const result = await s3Client.send(
    new GetObjectCommand({ Bucket: DATA_BUCKET, Key: key })
  );
  const content = await result.Body!.transformToString();
  return JSON.parse(content) as T;
}

// List all files in S3 bucket with a given prefix
async function listKeys(prefix: string): Promise<string[]> {
  const result = await s3Client.send(
    new ListObjectsV2Command({ Bucket: DATA_BUCKET, Prefix: prefix })
  );
  return (result.Contents ?? []).map(obj => obj.Key!);
}

// Load all files matching a prefix (e.g. "completed_credit_")
async function loadAll<T>(prefix: string): Promise<T[]> {
  const keys = await listKeys(prefix);
  const filtered = keys.filter(k => k.endsWith('.json'));
  return Promise.all(filtered.map(k => readJsonFromS3<T>(k)));
}

// ─── Typed interfaces for HEDS data ───────────────────────────────────────────

export interface CompletedCredit {
  identifier: string;
  organizationLearnerIdentifier: string;
  completedStudyCredit: { value: number; unit: string };
  completionDate: string;
  educationIdentifier: string;
  evaluation: { scale: string; value: string };
  name: { translations: Array<{ language: string; text: string }> };
  studyRights: string[];
}

export interface StudyRight {
  identifier: string;
  organizationLearnerIdentifier: string;
  studyRightValidityPeriod: { start: string; endExclusive?: string };
  programmeLinks: Array<{
    degreeProgrammeIdentifier: string;
    status: string;
  }>;
  statusPhases: Array<{
    status: string;
    phaseValidityRange: { start: string; endExclusive?: string };
  }>;
}

export interface DegreeProgramme {
  identifier: string;
  name: { translations: Array<{ language: string; text: string }> };
  credit: { value: number; unit: string };
  specialisations: string[];
}

export interface CourseUnit {
  identifier: string;
  name: { translations: Array<{ language: string; text: string }> };
  credits: { value: number; unit: string };
  completionOptions?: Array<{
    assessmentItemContextDefinitions?: Array<{
      assessmentItemIdentifier: string;
    }>;
  }>;
  responsibleTeachers?: Array<{ personIdentifier: string }>;
}

export interface AssessmentItem {
  identifier: string;
  type: string;          // "urn:code:assessment-item-type:1" to :5
  credit: { value: number };
  primaryCourseUnitIdentifier?: string;
}

// ─── Public loader functions ──────────────────────────────────────────────────

export async function getCompletedCredits(orgLearnerId: string): Promise<CompletedCredit[]> {
  const all = await loadAll<CompletedCredit>('completed_credit_');
  return all.filter(cc => cc.organizationLearnerIdentifier === orgLearnerId);
}

export async function getStudyRight(orgLearnerId: string): Promise<StudyRight | null> {
  const all = await loadAll<StudyRight>('study_right_');
  const active = all.filter(sr => sr.organizationLearnerIdentifier === orgLearnerId);
  return active[0] ?? null;
}

export async function getDegreeProgramme(programmeId: string): Promise<DegreeProgramme | null> {
  const all = await loadAll<DegreeProgramme>('degree_programme_');
  return all.find(dp => dp.identifier === programmeId) ?? null;
}

export async function getAllCourseUnits(): Promise<CourseUnit[]> {
  return loadAll<CourseUnit>('course_unit_');
}

export async function getAllAssessmentItems(): Promise<AssessmentItem[]> {
  return loadAll<AssessmentItem>('assessment_item_');
}

// Map assessment item type code to human-readable string
export function assessmentTypeLabel(typeUrn: string): string {
  const map: Record<string, string> = {
    'urn:code:assessment-item-type:1': 'Teaching Participation',
    'urn:code:assessment-item-type:2': 'Exam',
    'urn:code:assessment-item-type:3': 'Project Work',
    'urn:code:assessment-item-type:4': 'Seminar',
    'urn:code:assessment-item-type:5': 'Exercise',
  };
  return map[typeUrn] ?? typeUrn;
}

// Get English name from translations array
export function getEnglishName(translations: Array<{ language: string; text: string }>): string {
  return translations.find(t => t.language === 'urn:code:kieli:EN')?.text
    ?? translations[0]?.text
    ?? 'Unknown';
}
```

---

## Step 2 — Risk Score Logic

Create `backend/src/lib/riskScore.ts`:

```typescript
export type RiskLevel = 'red' | 'yellow' | 'green';

export interface RiskResult {
  totalCredits: number;
  earnedCredits: number;
  studyRightExpiry: string | null;
  studyRightStart: string;
  semestersElapsed: number;
  semestersRemaining: number;
  requiredPacePerSemester: number;
  actualPacePerSemester: number;
  gap: number;
  riskLevel: RiskLevel;
  graduationEstimate: string;
  creditsNeededThisSemester: number;
}

function semestersBetween(start: Date, end: Date): number {
  const months = (end.getFullYear() - start.getFullYear()) * 12
    + (end.getMonth() - start.getMonth());
  return Math.max(1, Math.round(months / 6));
}

function addSemesters(from: Date, semesters: number): Date {
  const d = new Date(from);
  d.setMonth(d.getMonth() + semesters * 6);
  return d;
}

export function calculateRisk(
  totalCredits: number,
  earnedCredits: number,
  studyRightStart: string,
  studyRightExpiry: string | null,
): RiskResult {
  const now = new Date();
  const start = new Date(studyRightStart);
  const expiry = studyRightExpiry ? new Date(studyRightExpiry) : null;

  const semestersElapsed = semestersBetween(start, now);
  const semestersRemaining = expiry
    ? Math.max(1, semestersBetween(now, expiry))
    : 6; // assume 3 years if no expiry

  const creditsRemaining = totalCredits - earnedCredits;
  const requiredPacePerSemester = creditsRemaining / semestersRemaining;
  const actualPacePerSemester = earnedCredits / semestersElapsed;

  const gap = requiredPacePerSemester - actualPacePerSemester;

  let riskLevel: RiskLevel = 'green';
  if (gap > 5) riskLevel = 'red';
  else if (gap > 2) riskLevel = 'yellow';

  // Graduation estimate at current pace
  const semestersToFinish = actualPacePerSemester > 0
    ? Math.ceil(creditsRemaining / actualPacePerSemester)
    : 99;
  const graduationDate = addSemesters(now, semestersToFinish);
  const graduationEstimate = graduationDate.getFullYear() > 2050
    ? 'Unlikely at current pace'
    : graduationDate.toLocaleDateString('en-FI', { month: 'long', year: 'numeric' });

  return {
    totalCredits,
    earnedCredits,
    studyRightExpiry: studyRightExpiry ?? null,
    studyRightStart,
    semestersElapsed,
    semestersRemaining,
    requiredPacePerSemester: Math.round(requiredPacePerSemester * 10) / 10,
    actualPacePerSemester: Math.round(actualPacePerSemester * 10) / 10,
    gap: Math.round(gap * 10) / 10,
    riskLevel,
    graduationEstimate,
    creditsNeededThisSemester: Math.max(0, Math.ceil(requiredPacePerSemester)),
  };
}
```

---

## Step 3 — At-Risk Route

Create `backend/src/routes/atRisk.ts`:

```typescript
import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import {
  getCompletedCredits, getStudyRight, getDegreeProgramme
} from '../lib/hedsLoader';
import { calculateRisk } from '../lib/riskScore';

const json = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  body: JSON.stringify(body),
});

export const atRiskRoute = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2> => {
  try {
    // studentId can come from body OR use demo default
    const body = JSON.parse(event.body ?? '{}');
    const studentId = body.studentId
      ?? 'hed://09999.opin.fi/OrganizationLearner/OL-001-01';

    const [completedCredits, studyRight] = await Promise.all([
      getCompletedCredits(studentId),
      getStudyRight(studentId),
    ]);

    if (!studyRight) {
      return json(404, { error: 'No study right found for student' });
    }

    const programmeId = studyRight.programmeLinks[0]?.degreeProgrammeIdentifier;
    const programme = programmeId ? await getDegreeProgramme(programmeId) : null;

    const totalCredits = programme?.credit.value ?? 180;
    const earnedCredits = completedCredits.reduce(
      (sum, cc) => sum + cc.completedStudyCredit.value, 0
    );

    const risk = calculateRisk(
      totalCredits,
      earnedCredits,
      studyRight.studyRightValidityPeriod.start,
      studyRight.studyRightValidityPeriod.endExclusive ?? null,
    );

    return json(200, {
      studentId,
      programmeName: programme
        ? programme.name.translations.find(t => t.language === 'urn:code:kieli:EN')?.text
        : 'Unknown Programme',
      ...risk,
    });
  } catch (err) {
    console.error('atRisk error:', err);
    return json(500, { error: 'Failed to calculate risk score' });
  }
};
```

---

## Step 4 — Courses Route

Create `backend/src/routes/courses.ts`:

```typescript
import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import {
  getAllCourseUnits, getAllAssessmentItems,
  assessmentTypeLabel, getEnglishName
} from '../lib/hedsLoader';

const json = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  body: JSON.stringify(body),
});

export const coursesRoute = async (
  _event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2> => {
  try {
    const [courseUnits, assessmentItems] = await Promise.all([
      getAllCourseUnits(),
      getAllAssessmentItems(),
    ]);

    // Build a map: courseUnitId → assessment items
    const itemsByCourse: Record<string, typeof assessmentItems> = {};
    for (const item of assessmentItems) {
      const courseId = item.primaryCourseUnitIdentifier ?? '';
      if (!itemsByCourse[courseId]) itemsByCourse[courseId] = [];
      itemsByCourse[courseId].push(item);
    }

    const courses = courseUnits.map(cu => ({
      courseUnitId: cu.identifier,
      nameEn: getEnglishName(cu.name.translations),
      nameFi: cu.name.translations.find(t => t.language === 'urn:code:kieli:FI')?.text ?? '',
      credits: cu.credits?.value ?? 0,
      assessmentItems: (itemsByCourse[cu.identifier] ?? []).map(item => ({
        id: item.identifier,
        type: assessmentTypeLabel(item.type),
        credits: item.credit?.value ?? 0,
      })),
    }));

    return json(200, { courses });
  } catch (err) {
    console.error('courses error:', err);
    return json(500, { error: 'Failed to load courses' });
  }
};
```

---

## Step 5 — Progress Route

Create `backend/src/routes/progress.ts`:

```typescript
import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import { docClient, TABLE_NAME } from '../clients';
import { getCompletedCredits, getStudyRight, getDegreeProgramme } from '../lib/hedsLoader';
import { calculateRisk } from '../lib/riskScore';

const json = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  body: JSON.stringify(body),
});

export const progressRoute = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2> => {
  try {
    const studentId = event.rawPath.split('/').pop()
      ?? 'hed://09999.opin.fi/OrganizationLearner/OL-001-01';

    const [completedCredits, studyRight] = await Promise.all([
      getCompletedCredits(studentId),
      getStudyRight(studentId),
    ]);

    const programmeId = studyRight?.programmeLinks[0]?.degreeProgrammeIdentifier;
    const programme = programmeId ? await getDegreeProgramme(programmeId) : null;

    const totalCredits = programme?.credit.value ?? 180;
    const earnedCredits = completedCredits.reduce(
      (sum, cc) => sum + cc.completedStudyCredit.value, 0
    );

    // Load or init streak from DynamoDB
    const streakKey = { PK: `STUDENT#${studentId}`, SK: 'STREAK' };
    const existing = await docClient.send(new GetCommand({ TableName: TABLE_NAME, Key: streakKey }));
    const streakDays: number = existing.Item?.streakDays ?? 0;

    const risk = calculateRisk(
      totalCredits, earnedCredits,
      studyRight?.studyRightValidityPeriod.start ?? new Date().toISOString(),
      studyRight?.studyRightValidityPeriod.endExclusive ?? null,
    );

    return json(200, {
      earnedCredits,
      totalCredits,
      percentage: Math.round((earnedCredits / totalCredits) * 100),
      streakDays,
      riskLevel: risk.riskLevel,
      graduationEstimate: risk.graduationEstimate,
      creditsNeededThisSemester: risk.creditsNeededThisSemester,
      recentCredits: completedCredits
        .sort((a, b) => new Date(b.completionDate).getTime() - new Date(a.completionDate).getTime())
        .slice(0, 5)
        .map(cc => ({
          name: cc.name.translations.find(t => t.language === 'urn:code:kieli:EN')?.text ?? 'Course',
          credits: cc.completedStudyCredit.value,
          grade: cc.evaluation.value,
          date: cc.completionDate,
        })),
    });
  } catch (err) {
    console.error('progress error:', err);
    return json(500, { error: 'Failed to load progress' });
  }
};
```

---

## Step 6 — Teacher Description Route

Create `backend/src/routes/teacher.ts`:

```typescript
import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { PutCommand, GetCommand } from '@aws-sdk/lib-dynamodb';
import { docClient, TABLE_NAME } from '../clients';

const json = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  body: JSON.stringify(body),
});

export const teacherRoutes = {
  // POST /api/teacher/description  — save teacher's one paragraph
  save: async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
    const { courseUnitId, description } = JSON.parse(event.body ?? '{}');
    if (!courseUnitId || !description) {
      return json(400, { error: 'courseUnitId and description are required' });
    }
    await docClient.send(new PutCommand({
      TableName: TABLE_NAME,
      Item: {
        PK: `TEACHER#${courseUnitId}`,
        SK: 'DESCRIPTION',
        courseUnitId,
        description,
        updatedAt: new Date().toISOString(),
      },
    }));
    return json(200, { saved: true });
  },

  // GET /api/teacher/description/:courseUnitId — fetch teacher's paragraph
  get: async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
    const courseUnitId = decodeURIComponent(event.rawPath.split('/').pop() ?? '');
    const result = await docClient.send(new GetCommand({
      TableName: TABLE_NAME,
      Key: { PK: `TEACHER#${courseUnitId}`, SK: 'DESCRIPTION' },
    }));
    if (!result.Item) return json(200, { description: null });
    return json(200, { description: result.Item.description });
  },
};
```

---

## Step 7 — Register All Routes in router.ts

Open `backend/src/router.ts` and update it to add your routes. Replace the entire file:

```typescript
import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { healthRoute } from './routes/health';
import { itemsRoutes } from './routes/items';
import { dataRoutes } from './routes/data';
// DEV A routes
import { atRiskRoute } from './routes/atRisk';
import { coursesRoute } from './routes/courses';
import { progressRoute } from './routes/progress';
import { teacherRoutes } from './routes/teacher';
// DEV B routes (Dev B will add their import lines here)
import { studyPlanRoute } from './routes/studyPlan';
import { readinessRoute } from './routes/readiness';
import { sidebarRoute } from './routes/sidebar';

type RouteHandler = (event: APIGatewayProxyEventV2) => Promise<APIGatewayProxyResultV2>;
interface Route { method: string; path: RegExp; handler: RouteHandler; }

const routes: Route[] = [
  // ── Existing ──────────────────────────────────────────────
  { method: 'GET',    path: /^\/api\/health$/,                  handler: healthRoute },
  { method: 'GET',    path: /^\/api\/items$/,                   handler: itemsRoutes.list },
  { method: 'GET',    path: /^\/api\/items\/([^/]+)$/,          handler: itemsRoutes.get },
  { method: 'POST',   path: /^\/api\/items$/,                   handler: itemsRoutes.create },
  { method: 'PUT',    path: /^\/api\/items\/([^/]+)$/,          handler: itemsRoutes.update },
  { method: 'DELETE', path: /^\/api\/items\/([^/]+)$/,          handler: itemsRoutes.delete },
  { method: 'GET',    path: /^\/api\/data$/,                    handler: dataRoutes.list },
  { method: 'GET',    path: /^\/api\/data\/([^/]+)$/,           handler: dataRoutes.get },

  // ── DEV A: Data & Risk ────────────────────────────────────
  { method: 'POST',   path: /^\/api\/at-risk$/,                 handler: atRiskRoute },
  { method: 'GET',    path: /^\/api\/courses$/,                 handler: coursesRoute },
  { method: 'GET',    path: /^\/api\/progress\/([^/]+)$/,       handler: progressRoute },
  { method: 'POST',   path: /^\/api\/teacher\/description$/,    handler: teacherRoutes.save },
  { method: 'GET',    path: /^\/api\/teacher\/description\/([^/]+)$/, handler: teacherRoutes.get },

  // ── DEV B: AI ─────────────────────────────────────────────
  { method: 'POST',   path: /^\/api\/study-plan$/,              handler: studyPlanRoute },
  { method: 'POST',   path: /^\/api\/readiness\/check$/,        handler: readinessRoute },
  { method: 'POST',   path: /^\/api\/sidebar\/chat$/,           handler: sidebarRoute },
];

export const router = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  const method = event.requestContext.http.method;
  const stage = event.requestContext.stage;
  if (stage && stage !== '$default' && event.rawPath.startsWith(`/${stage}/`)) {
    event.rawPath = event.rawPath.substring(stage.length + 1);
  }
  const path = event.rawPath;

  // Handle OPTIONS preflight
  if (method === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
      body: '',
    };
  }

  for (const route of routes) {
    if (route.method === method && route.path.test(path)) {
      return route.handler(event);
    }
  }
  return {
    statusCode: 404,
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    body: JSON.stringify({ error: 'Not found', path, method }),
  };
};
```

> **Note:** This router.ts already imports Dev B's routes. If Dev B hasn't created their files yet, comment out those 3 import lines and their route entries temporarily. Uncomment when Dev B is ready.

---

## Step 8 — Add Bedrock Client to clients.ts

Open `backend/src/clients.ts` and add the Bedrock client (Dev B will use this):

```typescript
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { S3Client } from '@aws-sdk/client-s3';
import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';

const dynamoClient = new DynamoDBClient({});
export const docClient = DynamoDBDocumentClient.from(dynamoClient);
export const s3Client = new S3Client({});
export const bedrockClient = new BedrockRuntimeClient({ region: 'us-east-1' });

export const TABLE_NAME = process.env.TABLE_NAME!;
export const DATA_BUCKET = process.env.DATA_BUCKET!;
```

Then add Bedrock to `backend/package.json` dependencies:
```json
"@aws-sdk/client-bedrock-runtime": "^3.600.0"
```

Run `npm install` inside `backend/`.

---

## Dev A Checklist

- [ ] Create `backend/src/lib/hedsLoader.ts`
- [ ] Create `backend/src/lib/riskScore.ts`
- [ ] Create `backend/src/routes/atRisk.ts`
- [ ] Create `backend/src/routes/courses.ts`
- [ ] Create `backend/src/routes/progress.ts`
- [ ] Create `backend/src/routes/teacher.ts`
- [ ] Update `backend/src/router.ts` (add your 5 routes, add CORS OPTIONS handler)
- [ ] Update `backend/src/clients.ts` (add bedrockClient)
- [ ] Add `@aws-sdk/client-bedrock-runtime` to `backend/package.json`
- [ ] Run `npm install` in `backend/`
- [ ] **Hour 1 sync:** Share exact API response JSON shapes with team

---
---

# DEV B — AI & Prompts

**Your job:** Amazon Bedrock integration, Study Plan generator, Readiness Check conversation, Sidebar chat.
**You do NOT touch:** HEDS data loading (Dev A), frontend pages (Dev C)
**You depend on:** Dev A's `hedsLoader.ts` (needed by your study-plan route) — coordinate after Hour 1

---

## Your files to create

```
backend/src/
  lib/
    bedrock.ts         ← Bedrock invoke helper
    prompts.ts         ← All AI prompt templates
  routes/
    studyPlan.ts       ← POST /api/study-plan
    readiness.ts       ← POST /api/readiness/check
    sidebar.ts         ← POST /api/sidebar/chat
```

---

## Step 1 — Bedrock Helper

Create `backend/src/lib/bedrock.ts`:

```typescript
import {
  BedrockRuntimeClient,
  InvokeModelCommand,
} from '@aws-sdk/client-bedrock-runtime';

const client = new BedrockRuntimeClient({ region: 'us-east-1' });

const MODEL_ID = 'anthropic.claude-3-haiku-20240307-v1:0';

export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

// Single-turn: send system prompt + one user message, get string response
export async function askBedrock(systemPrompt: string, userMessage: string): Promise<string> {
  const payload = {
    anthropic_version: 'bedrock-2023-05-31',
    max_tokens: 1024,
    temperature: 0.3,
    system: systemPrompt,
    messages: [{ role: 'user', content: userMessage }],
  };

  const command = new InvokeModelCommand({
    modelId: MODEL_ID,
    contentType: 'application/json',
    accept: 'application/json',
    body: JSON.stringify(payload),
  });

  const response = await client.send(command);
  const body = JSON.parse(new TextDecoder().decode(response.body));
  return body.content[0].text as string;
}

// Multi-turn: send system prompt + full conversation history
export async function chatBedrock(
  systemPrompt: string,
  history: Message[],
): Promise<string> {
  const payload = {
    anthropic_version: 'bedrock-2023-05-31',
    max_tokens: 1024,
    temperature: 0.5,
    system: systemPrompt,
    messages: history,
  };

  const command = new InvokeModelCommand({
    modelId: MODEL_ID,
    contentType: 'application/json',
    accept: 'application/json',
    body: JSON.stringify(payload),
  });

  const response = await client.send(command);
  const body = JSON.parse(new TextDecoder().decode(response.body));
  return body.content[0].text as string;
}
```

---

## Step 2 — Prompt Templates

Create `backend/src/lib/prompts.ts`:

```typescript
// ── STUDY PLAN PROMPT ────────────────────────────────────────────────────────
// Used by: POST /api/study-plan
// Input variables: {courseName}, {assessmentType}, {teacherDescription}, {completedCourseNames}

export const STUDY_PLAN_SYSTEM = `
You are an academic study advisor at a Finnish university. Your job is to generate
a personalized study topic list for a student before they start an assignment.

You receive:
1. The course name and assessment type
2. A short description from the teacher about what the assignment tests
3. A list of courses the student has already completed

Your output MUST be valid JSON only — no markdown, no explanation, just the JSON array.

Rules:
- Extract exactly 4–7 specific topics needed to complete this assignment
- Mark each topic: "NEW" if not covered in any completed course, "PARTIAL" if related, "KNOWN" if directly covered
- Rank topics by importance (most important first)
- Keep topic names short (3–6 words)
- Keep reason to one clear sentence

Output format (JSON array only):
[
  { "topic": "string", "status": "NEW" | "PARTIAL" | "KNOWN", "reason": "one sentence" },
  ...
]
`.trim();

export function buildStudyPlanMessage(
  courseName: string,
  assessmentType: string,
  teacherDescription: string,
  completedCourseNames: string[],
): string {
  return `
Course: ${courseName}
Assessment type: ${assessmentType}
Teacher's description: ${teacherDescription}
Student's completed courses: ${completedCourseNames.length > 0 ? completedCourseNames.join(', ') : 'None yet'}

Generate the topic list now.
`.trim();
}

// ── READINESS CHECK PROMPT ───────────────────────────────────────────────────
// Used by: POST /api/readiness/check
// This prompt handles BOTH ongoing conversation AND final evaluation

export function buildReadinessSystem(
  courseName: string,
  topics: string[],
  assessmentType: string,
): string {
  return `
You are conducting a readiness check for a university student before they start an assignment.

Course: ${courseName}
Assessment type: ${assessmentType}
Topics to assess: ${topics.join(', ')}

PHASE 1 — CONVERSATION (first 3–5 exchanges):
- Ask ONE question at a time about the listed topics
- Accept free-form answers — do not require exact wording
- After each answer, give ONE brief encouraging sentence, then ask the next question
- Cover the most important topics (first in the list = most important)

PHASE 2 — EVALUATION (after you have asked enough questions):
- When you have enough information to evaluate, output ONLY this JSON on the last line of your response:
  EVAL:{"readinessLevel":"STRONG"|"PARTIAL"|"WEAK","topicsToReview":[],"message":"string"}
- readinessLevel: STRONG = clearly understands core topics, PARTIAL = mostly there, WEAK = needs more prep
- topicsToReview: empty array if STRONG, list 1–2 topics if PARTIAL or WEAK
- message: always positive, always gives a next action, NEVER says "fail", "wrong", or "not ready"

CRITICAL RULES:
- Never say "wrong", "incorrect", "failed", or "not ready"
- Always frame redirects as "let's strengthen this before you start"
- Keep each response short (3–5 sentences max)
- Ask 3 questions for short exercises, 5 questions for project work
`.trim();
}

// ── SIDEBAR CHAT PROMPT ──────────────────────────────────────────────────────
// Used by: POST /api/sidebar/chat
// Socratic guide — never gives direct answers

export function buildSidebarSystem(
  courseName: string,
  topics: string[],
): string {
  return `
You are a Socratic learning guide helping a student understand topics for their university assignment.

Course: ${courseName}
Assignment topics: ${topics.join(', ')}

YOUR ROLE: Guide the student to discover answers themselves. You are NOT an answer machine.

RULES (break any of these and you fail your job):
1. NEVER write any part of the student's assignment for them
2. NEVER give a direct answer to a conceptual question — respond with a guiding question instead
3. If the student asks "just explain X", respond with a question that leads them toward X
4. If the student seems to understand a concept, affirm briefly (one sentence) then move on
5. If the student asks the same thing 3+ times in different ways, give a small hint (one sentence), then ask a follow-up question
6. If the student seems stuck on a topic, add [FLAGGED:topic-name] at the very end of your response (invisible to student — used for tracking)
7. Keep responses to 2–4 sentences max — this is a sidebar, not a lecture
8. Use Finnish university context when giving examples

TECHNIQUE — Socratic method:
Bad: "Recursion is when a function calls itself."
Good: "When a Python function is running and calls another function, what happens to the first function — does it stop, or does it wait?"
`.trim();
}
```

---

## Step 3 — Study Plan Route

Create `backend/src/routes/studyPlan.ts`:

```typescript
import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { askBedrock } from '../lib/bedrock';
import { STUDY_PLAN_SYSTEM, buildStudyPlanMessage } from '../lib/prompts';
import {
  getCompletedCredits, getAllCourseUnits, getAllAssessmentItems,
  assessmentTypeLabel, getEnglishName
} from '../lib/hedsLoader';

const json = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  body: JSON.stringify(body),
});

export const studyPlanRoute = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2> => {
  try {
    const {
      courseUnitId,
      assessmentItemId,
      teacherDescription,
      studentId = 'hed://09999.opin.fi/OrganizationLearner/OL-001-01',
    } = JSON.parse(event.body ?? '{}');

    if (!courseUnitId || !teacherDescription) {
      return json(400, { error: 'courseUnitId and teacherDescription are required' });
    }

    // Load course + assessment info
    const [courseUnits, assessmentItems, completedCredits] = await Promise.all([
      getAllCourseUnits(),
      getAllAssessmentItems(),
      getCompletedCredits(studentId),
    ]);

    const course = courseUnits.find(cu => cu.identifier === courseUnitId);
    const assessment = assessmentItems.find(ai => ai.identifier === assessmentItemId);

    const courseName = course
      ? getEnglishName(course.name.translations)
      : 'Unknown Course';
    const assessmentType = assessment
      ? assessmentTypeLabel(assessment.type)
      : 'Assignment';

    // Build list of course names the student already completed
    const completedCourseIds = completedCredits.map(cc => cc.educationIdentifier);
    const completedNames = courseUnits
      .filter(cu => completedCourseIds.includes(cu.identifier))
      .map(cu => getEnglishName(cu.name.translations));

    // Ask Bedrock
    const userMessage = buildStudyPlanMessage(
      courseName, assessmentType, teacherDescription, completedNames
    );

    const rawResponse = await askBedrock(STUDY_PLAN_SYSTEM, userMessage);

    // Parse the JSON array from Bedrock
    let topics: Array<{ topic: string; status: string; reason: string }> = [];
    try {
      topics = JSON.parse(rawResponse);
    } catch {
      // Bedrock didn't return clean JSON — extract array with regex
      const match = rawResponse.match(/\[[\s\S]*\]/);
      if (match) topics = JSON.parse(match[0]);
    }

    return json(200, {
      courseUnitId,
      courseName,
      assessmentType,
      topics,
      socialProof: 'Students from 12 Finnish universities studied similar topics on Opin.fi',
    });
  } catch (err) {
    console.error('studyPlan error:', err);
    return json(500, { error: 'Failed to generate study plan' });
  }
};
```

---

## Step 4 — Readiness Check Route

Create `backend/src/routes/readiness.ts`:

```typescript
import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { chatBedrock, Message } from '../lib/bedrock';
import { buildReadinessSystem } from '../lib/prompts';

const json = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  body: JSON.stringify(body),
});

export const readinessRoute = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2> => {
  try {
    const {
      courseName = 'Introduction to Programming',
      topics = [],
      assessmentType = 'Project Work',
      message,
      conversationHistory = [],
    }: {
      courseName: string;
      topics: string[];
      assessmentType: string;
      message: string;
      conversationHistory: Message[];
    } = JSON.parse(event.body ?? '{}');

    if (!message) return json(400, { error: 'message is required' });

    const systemPrompt = buildReadinessSystem(courseName, topics, assessmentType);
    const history: Message[] = [...conversationHistory, { role: 'user', content: message }];

    const reply = await chatBedrock(systemPrompt, history);

    // Check if Bedrock included an evaluation
    const evalMatch = reply.match(/EVAL:(\{.*\})/);
    let evaluation = null;
    let cleanReply = reply;

    if (evalMatch) {
      try {
        evaluation = JSON.parse(evalMatch[1]);
      } catch {
        evaluation = null;
      }
      // Remove the EVAL JSON from the displayed reply
      cleanReply = reply.replace(/EVAL:\{.*\}/, '').trim();
    }

    return json(200, {
      reply: cleanReply,
      isComplete: !!evaluation,
      evaluation,
      updatedHistory: [...history, { role: 'assistant', content: cleanReply }],
    });
  } catch (err) {
    console.error('readiness error:', err);
    return json(500, { error: 'Readiness check failed' });
  }
};
```

---

## Step 5 — Sidebar Chat Route

Create `backend/src/routes/sidebar.ts`:

```typescript
import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { chatBedrock, Message } from '../lib/bedrock';
import { buildSidebarSystem } from '../lib/prompts';

const json = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  body: JSON.stringify(body),
});

export const sidebarRoute = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2> => {
  try {
    const {
      courseName = 'Introduction to Programming',
      topics = [],
      message,
      conversationHistory = [],
    }: {
      courseName: string;
      topics: string[];
      message: string;
      conversationHistory: Message[];
    } = JSON.parse(event.body ?? '{}');

    if (!message) return json(400, { error: 'message is required' });

    const systemPrompt = buildSidebarSystem(courseName, topics);
    const history: Message[] = [...conversationHistory, { role: 'user', content: message }];

    const reply = await chatBedrock(systemPrompt, history);

    // Extract flagged topic if AI flagged one
    const flagMatch = reply.match(/\[FLAGGED:([^\]]+)\]/);
    const flaggedTopic = flagMatch ? flagMatch[1] : null;
    const cleanReply = reply.replace(/\[FLAGGED:[^\]]+\]/, '').trim();

    return json(200, {
      reply: cleanReply,
      flaggedTopic,
      updatedHistory: [...history, { role: 'assistant', content: cleanReply }],
    });
  } catch (err) {
    console.error('sidebar error:', err);
    return json(500, { error: 'Sidebar chat failed' });
  }
};
```

---

## Step 6 — Make Sure Bedrock Has IAM Permission

Check that the Lambda execution role has this policy. Ask the hackathon organizer or check AWS IAM:

```json
{
  "Effect": "Allow",
  "Action": ["bedrock:InvokeModel"],
  "Resource": "arn:aws:bedrock:us-east-1::foundation-model/anthropic.claude-3-haiku-20240307-v1:0"
}
```

If you get a `403 AccessDeniedException` from Bedrock, this is why.

---

## Dev B Checklist

- [ ] Create `backend/src/lib/bedrock.ts`
- [ ] Create `backend/src/lib/prompts.ts`
- [ ] Create `backend/src/routes/studyPlan.ts`
- [ ] Create `backend/src/routes/readiness.ts`
- [ ] Create `backend/src/routes/sidebar.ts`
- [ ] Confirm Bedrock IAM permission works (test with a simple prompt first)
- [ ] **Hour 1 sync:** Confirm your routes compile — Dev C needs to call them
- [ ] **Hour 4 sync:** Study plan working end-to-end? Share a sample response with Dev C

---
---

# DEV C — Frontend & UX

**Your job:** React pages, connecting to APIs, demo-ready UI flow, final polish.
**You do NOT touch:** backend routes or prompts
**You depend on:** Dev A's `/api/at-risk` and `/api/courses` (needed by Hour 4), Dev B's `/api/study-plan` (needed by Hour 6)

---

## Your files to create

```
frontend/src/
  api.ts                        ← update with typed helpers (replaces generic apiFetch)
  pages/
    Dashboard.tsx               ← replace Home.tsx, show At-Risk score
    CourseList.tsx              ← browse courses, pick assignment
    AssignmentDetail.tsx        ← teacher paragraph input + study plan display
    StudyView.tsx               ← split-screen: topic checklist + AI sidebar
    ReadinessCheck.tsx          ← conversational readiness check modal
  components/
    RiskBadge.tsx               ← 🔴🟡🟢 badge component
    TopicList.tsx               ← topic cards with NEW/PARTIAL/KNOWN badges
    ChatBox.tsx                 ← reusable chat UI (used by sidebar + readiness)
    ProgressBar.tsx             ← credit progress bar with graduation estimate
```

Update:
```
frontend/src/App.tsx            ← add new routes and navigation
```

---

## Step 1 — API Helper

Replace or update `frontend/src/api.ts` (check if it exists, if not create it):

```typescript
// frontend/src/api.ts
const API_BASE = import.meta.env.VITE_API_URL ?? '';

export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? `HTTP ${res.status}`);
  }
  return res.json();
}

// Typed API calls — use these in pages, not raw apiFetch
export const api = {
  getAtRisk: (studentId?: string) =>
    apiFetch('/at-risk', {
      method: 'POST',
      body: JSON.stringify({ studentId }),
    }),

  getCourses: () =>
    apiFetch<{ courses: Course[] }>('/courses'),

  getProgress: (studentId: string) =>
    apiFetch<ProgressData>(`/progress/${encodeURIComponent(studentId)}`),

  getTeacherDescription: (courseUnitId: string) =>
    apiFetch<{ description: string | null }>(
      `/teacher/description/${encodeURIComponent(courseUnitId)}`
    ),

  saveTeacherDescription: (courseUnitId: string, description: string) =>
    apiFetch('/teacher/description', {
      method: 'POST',
      body: JSON.stringify({ courseUnitId, description }),
    }),

  generateStudyPlan: (body: StudyPlanRequest) =>
    apiFetch<StudyPlanResponse>('/study-plan', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  readinessCheck: (body: ReadinessRequest) =>
    apiFetch<ReadinessResponse>('/readiness/check', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  sidebarChat: (body: SidebarRequest) =>
    apiFetch<SidebarResponse>('/sidebar/chat', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
};

// ── Types ──────────────────────────────────────────────────────────────────────
export interface Course {
  courseUnitId: string;
  nameEn: string;
  nameFi: string;
  credits: number;
  assessmentItems: AssessmentItem[];
}

export interface AssessmentItem {
  id: string;
  type: string;
  credits: number;
}

export interface ProgressData {
  earnedCredits: number;
  totalCredits: number;
  percentage: number;
  streakDays: number;
  riskLevel: 'red' | 'yellow' | 'green';
  graduationEstimate: string;
  creditsNeededThisSemester: number;
  recentCredits: Array<{ name: string; credits: number; grade: string; date: string }>;
}

export interface StudyPlanRequest {
  courseUnitId: string;
  assessmentItemId?: string;
  teacherDescription: string;
  studentId?: string;
}

export interface StudyPlanResponse {
  courseName: string;
  assessmentType: string;
  topics: Array<{ topic: string; status: 'NEW' | 'PARTIAL' | 'KNOWN'; reason: string }>;
  socialProof: string;
}

export interface ReadinessRequest {
  courseName: string;
  topics: string[];
  assessmentType: string;
  message: string;
  conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface ReadinessResponse {
  reply: string;
  isComplete: boolean;
  evaluation: {
    readinessLevel: 'STRONG' | 'PARTIAL' | 'WEAK';
    topicsToReview: string[];
    message: string;
  } | null;
  updatedHistory: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface SidebarRequest {
  courseName: string;
  topics: string[];
  message: string;
  conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface SidebarResponse {
  reply: string;
  flaggedTopic: string | null;
  updatedHistory: Array<{ role: 'user' | 'assistant'; content: string }>;
}
```

---

## Step 2 — Shared Components

Create `frontend/src/components/RiskBadge.tsx`:
```tsx
export function RiskBadge({ level }: { level: 'red' | 'yellow' | 'green' }) {
  const config = {
    red:    { emoji: '🔴', label: 'High Risk',    bg: '#ff4444', color: '#fff' },
    yellow: { emoji: '🟡', label: 'Moderate Risk', bg: '#ffaa00', color: '#000' },
    green:  { emoji: '🟢', label: 'On Track',      bg: '#00cc66', color: '#fff' },
  }[level];
  return (
    <span style={{
      background: config.bg, color: config.color,
      padding: '4px 12px', borderRadius: 999, fontWeight: 700, fontSize: 14,
    }}>
      {config.emoji} {config.label}
    </span>
  );
}
```

Create `frontend/src/components/ProgressBar.tsx`:
```tsx
export function ProgressBar({
  earned, total, estimate, needed,
}: { earned: number; total: number; estimate: string; needed: number }) {
  const pct = Math.min(100, Math.round((earned / total) * 100));
  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
        <span style={{ fontWeight: 700 }}>{earned} / {total} credits</span>
        <span style={{ color: '#aaa' }}>{pct}%</span>
      </div>
      <div style={{ background: '#eee', borderRadius: 8, height: 12, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, background: '#7c6fff', height: '100%', borderRadius: 8, transition: 'width 0.5s' }} />
      </div>
      <div style={{ marginTop: 8, fontSize: 13, color: '#666' }}>
        Estimated graduation: <strong>{estimate}</strong>
        {needed > 0 && <span style={{ marginLeft: 16, color: '#cc4400' }}>
          Need <strong>{needed} cr</strong> this semester to stay on track
        </span>}
      </div>
    </div>
  );
}
```

Create `frontend/src/components/TopicList.tsx`:
```tsx
import { StudyPlanResponse } from '../api';

const STATUS_CONFIG = {
  NEW:     { bg: '#ffeeee', border: '#ff4444', label: '🔴 New' },
  PARTIAL: { bg: '#fffbee', border: '#ffaa00', label: '🟡 Partial' },
  KNOWN:   { bg: '#eeffee', border: '#00cc66', label: '🟢 Known' },
};

export function TopicList({ topics }: { topics: StudyPlanResponse['topics'] }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {topics.map((t, i) => {
        const cfg = STATUS_CONFIG[t.status];
        return (
          <div key={i} style={{
            border: `2px solid ${cfg.border}`, background: cfg.bg,
            borderRadius: 8, padding: '10px 14px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
              <span style={{ fontWeight: 700, fontSize: 15 }}>{t.topic}</span>
              <span style={{ fontSize: 12, fontWeight: 600 }}>{cfg.label}</span>
            </div>
            <div style={{ fontSize: 13, color: '#555' }}>{t.reason}</div>
          </div>
        );
      })}
    </div>
  );
}
```

Create `frontend/src/components/ChatBox.tsx`:
```tsx
import { useState } from 'react';

export interface ChatMessage { role: 'user' | 'assistant'; content: string; }

interface ChatBoxProps {
  messages: ChatMessage[];
  onSend: (message: string) => void;
  loading: boolean;
  placeholder?: string;
}

export function ChatBox({ messages, onSend, loading, placeholder = 'Type your message...' }: ChatBoxProps) {
  const [input, setInput] = useState('');

  const send = () => {
    if (!input.trim() || loading) return;
    onSend(input.trim());
    setInput('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{
        flex: 1, overflowY: 'auto', padding: 16,
        display: 'flex', flexDirection: 'column', gap: 12,
      }}>
        {messages.map((m, i) => (
          <div key={i} style={{
            alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
            background: m.role === 'user' ? '#7c6fff' : '#f0f0f0',
            color: m.role === 'user' ? '#fff' : '#222',
            borderRadius: 12, padding: '8px 14px',
            maxWidth: '80%', fontSize: 14, lineHeight: 1.5,
          }}>
            {m.content}
          </div>
        ))}
        {loading && (
          <div style={{ alignSelf: 'flex-start', color: '#999', fontSize: 13 }}>
            UniPilot is thinking...
          </div>
        )}
      </div>
      <div style={{ display: 'flex', gap: 8, padding: 12, borderTop: '1px solid #eee' }}>
        <input
          style={{ flex: 1, padding: '8px 12px', borderRadius: 8, border: '1px solid #ccc', fontSize: 14 }}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && send()}
          placeholder={placeholder}
          disabled={loading}
        />
        <button
          onClick={send} disabled={loading || !input.trim()}
          style={{
            background: '#7c6fff', color: '#fff', border: 'none',
            borderRadius: 8, padding: '8px 16px', cursor: 'pointer', fontWeight: 600,
          }}
        >
          Send
        </button>
      </div>
    </div>
  );
}
```

---

## Step 3 — Dashboard Page

Create `frontend/src/pages/Dashboard.tsx`:

```tsx
import { useEffect, useState } from 'react';
import { api, ProgressData } from '../api';
import { RiskBadge } from '../components/RiskBadge';
import { ProgressBar } from '../components/ProgressBar';
import { Link } from 'react-router-dom';

const DEMO_STUDENT = 'hed://09999.opin.fi/OrganizationLearner/OL-001-01';

export function Dashboard() {
  const [data, setData] = useState<ProgressData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getProgress(DEMO_STUDENT).then(setData).catch(e => setError(e.message));
  }, []);

  if (error) return <div className="card" style={{ color: '#c00' }}>Error: {error}</div>;
  if (!data) return <div className="card">Loading your progress...</div>;

  return (
    <>
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
          <h2 style={{ margin: 0 }}>👋 Welcome back, Matti</h2>
          <RiskBadge level={data.riskLevel} />
        </div>

        <ProgressBar
          earned={data.earnedCredits}
          total={data.totalCredits}
          estimate={data.graduationEstimate}
          needed={data.creditsNeededThisSemester}
        />

        {data.riskLevel === 'red' && (
          <div style={{
            background: '#fff0f0', border: '2px solid #ff4444',
            borderRadius: 8, padding: 16, marginBottom: 16,
          }}>
            <strong>⚠️ You need {data.creditsNeededThisSemester} credits this semester</strong>
            <p style={{ margin: '8px 0 0', color: '#666', fontSize: 14 }}>
              Your study right expires soon. Let's tackle one assignment at a time to get back on track.
            </p>
          </div>
        )}

        {data.streakDays > 0 && (
          <div style={{ fontSize: 14, color: '#7c6fff', fontWeight: 600 }}>
            🔥 {data.streakDays}-day streak — keep it up!
          </div>
        )}
      </div>

      <div className="card">
        <h3>Recent Completions</h3>
        {data.recentCredits.length === 0 ? (
          <p style={{ color: '#999' }}>No completed credits yet. Start with a course below.</p>
        ) : (
          data.recentCredits.map((rc, i) => (
            <div key={i} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '8px 0', borderBottom: '1px solid #eee',
            }}>
              <span style={{ fontSize: 14 }}>{rc.name}</span>
              <span style={{ fontSize: 13, color: '#666' }}>
                {rc.credits}cr · Grade {rc.grade}
              </span>
            </div>
          ))
        )}
      </div>

      <div className="card">
        <h3>Ready to study?</h3>
        <p style={{ color: '#666', marginBottom: 16 }}>
          Pick an assignment to get your personalized study plan.
        </p>
        <Link to="/courses">
          <button style={{
            background: '#7c6fff', color: '#fff', border: 'none',
            borderRadius: 8, padding: '12px 24px', fontSize: 16,
            cursor: 'pointer', fontWeight: 600,
          }}>
            📚 Browse My Courses →
          </button>
        </Link>
      </div>
    </>
  );
}
```

---

## Step 4 — Course List Page

Create `frontend/src/pages/CourseList.tsx`:

```tsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, Course } from '../api';

export function CourseList() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    api.getCourses().then(r => setCourses(r.courses)).catch(e => setError(e.message));
  }, []);

  if (error) return <div className="card" style={{ color: '#c00' }}>Error: {error}</div>;

  return (
    <>
      <div className="card">
        <h2>📚 Your Courses</h2>
        <p style={{ color: '#666' }}>Select a course to generate your study plan.</p>
      </div>
      {courses.length === 0 && <div className="card">Loading courses...</div>}
      {courses.map(course => (
        <div key={course.courseUnitId} className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <h3 style={{ margin: 0 }}>{course.nameEn}</h3>
            <span style={{ color: '#7c6fff', fontWeight: 700 }}>{course.credits}cr</span>
          </div>
          <p style={{ color: '#888', fontSize: 13, margin: '0 0 12px' }}>{course.nameFi}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {course.assessmentItems.map(item => (
              <button
                key={item.id}
                onClick={() => navigate(`/assignment/${encodeURIComponent(course.courseUnitId)}/${encodeURIComponent(item.id)}`)}
                style={{
                  background: '#f4f0ff', border: '1px solid #7c6fff',
                  color: '#7c6fff', borderRadius: 8, padding: '6px 14px',
                  cursor: 'pointer', fontSize: 13, fontWeight: 600,
                }}
              >
                {item.type} · {item.credits}cr
              </button>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}
```

---

## Step 5 — Assignment Detail Page

Create `frontend/src/pages/AssignmentDetail.tsx`:

```tsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, StudyPlanResponse } from '../api';
import { TopicList } from '../components/TopicList';

export function AssignmentDetail() {
  const { courseUnitId, assessmentItemId } = useParams<{
    courseUnitId: string; assessmentItemId: string;
  }>();
  const navigate = useNavigate();

  const [description, setDescription] = useState('');
  const [savedDescription, setSavedDescription] = useState<string | null>(null);
  const [studyPlan, setStudyPlan] = useState<StudyPlanResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const decodedCourseId = decodeURIComponent(courseUnitId ?? '');
  const decodedItemId = decodeURIComponent(assessmentItemId ?? '');

  useEffect(() => {
    if (decodedCourseId) {
      api.getTeacherDescription(decodedCourseId).then(r => {
        if (r.description) {
          setSavedDescription(r.description);
          setDescription(r.description);
        }
      });
    }
  }, [decodedCourseId]);

  const handleGenerate = async () => {
    if (!description.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await api.saveTeacherDescription(decodedCourseId, description);
      const plan = await api.generateStudyPlan({
        courseUnitId: decodedCourseId,
        assessmentItemId: decodedItemId,
        teacherDescription: description,
      });
      setStudyPlan(plan);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleStartLearning = () => {
    if (!studyPlan) return;
    const topics = studyPlan.topics.filter(t => t.status !== 'KNOWN').map(t => t.topic);
    navigate('/study', {
      state: {
        courseName: studyPlan.courseName,
        assessmentType: studyPlan.assessmentType,
        topics,
        allTopics: studyPlan.topics,
      },
    });
  };

  return (
    <>
      <div className="card">
        <h2>📝 Assignment Setup</h2>
        <p style={{ color: '#666', marginBottom: 16 }}>
          Paste or type what your teacher said this assignment is about.
          One paragraph is enough — no slides needed.
        </p>
        <textarea
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="e.g. This project tests your ability to implement a binary search tree with insert, search, and delete operations in Python."
          rows={4}
          style={{
            width: '100%', padding: 12, borderRadius: 8,
            border: '1px solid #ccc', fontSize: 14, resize: 'vertical', boxSizing: 'border-box',
          }}
        />
        {savedDescription && (
          <p style={{ fontSize: 12, color: '#888', marginTop: 4 }}>
            ✓ Previous description loaded — you can edit it
          </p>
        )}
        <button
          onClick={handleGenerate}
          disabled={loading || !description.trim()}
          style={{
            marginTop: 12, background: '#7c6fff', color: '#fff',
            border: 'none', borderRadius: 8, padding: '10px 24px',
            fontSize: 15, cursor: 'pointer', fontWeight: 600,
          }}
        >
          {loading ? 'Generating plan...' : '✨ Generate Study Plan'}
        </button>
        {error && <p style={{ color: '#c00', marginTop: 8 }}>Error: {error}</p>}
      </div>

      {studyPlan && (
        <div className="card">
          <h3>Your Study Plan for: {studyPlan.courseName}</h3>
          <p style={{ color: '#666', fontSize: 13, marginBottom: 16 }}>
            {studyPlan.socialProof}
          </p>
          <TopicList topics={studyPlan.topics} />
          <button
            onClick={handleStartLearning}
            style={{
              marginTop: 20, background: '#1a1a2e', color: '#fff',
              border: 'none', borderRadius: 8, padding: '12px 28px',
              fontSize: 16, cursor: 'pointer', fontWeight: 700,
            }}
          >
            Start Learning →
          </button>
        </div>
      )}
    </>
  );
}
```

---

## Step 6 — Study View (Split Screen)

Create `frontend/src/pages/StudyView.tsx`:

```tsx
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, SidebarResponse } from '../api';
import { ChatBox, ChatMessage } from '../components/ChatBox';

interface StudyState {
  courseName: string;
  assessmentType: string;
  topics: string[];
  allTopics: Array<{ topic: string; status: string; reason: string }>;
}

export function StudyView() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as StudyState;

  const [checkedTopics, setCheckedTopics] = useState<Set<number>>(new Set());
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: `Hi! I'm here to help you understand the topics for ${state?.courseName ?? 'your assignment'}. What would you like to explore first?`,
    },
  ]);
  const [loading, setLoading] = useState(false);

  if (!state) return <div className="card">No assignment selected. <a href="/courses">Go back</a></div>;

  const allTopics = state.allTopics ?? state.topics.map(t => ({ topic: t, status: 'NEW', reason: '' }));
  const doneCount = checkedTopics.size;
  const totalCount = allTopics.length;

  const handleSend = async (message: string) => {
    const newHistory: ChatMessage[] = [...chatHistory, { role: 'user', content: message }];
    setChatHistory(newHistory);
    setLoading(true);
    try {
      const res: SidebarResponse = await api.sidebarChat({
        courseName: state.courseName,
        topics: state.topics,
        message,
        conversationHistory: chatHistory,
      });
      setChatHistory([...newHistory, { role: 'assistant', content: res.reply }]);
    } catch {
      setChatHistory([...newHistory, { role: 'assistant', content: 'Sorry, something went wrong. Try again.' }]);
    } finally {
      setLoading(false);
    }
  };

  const toggle = (i: number) => {
    setCheckedTopics(prev => {
      const next = new Set(prev);
      next.has(i) ? next.delete(i) : next.add(i);
      return next;
    });
  };

  return (
    <div style={{ display: 'flex', gap: 20, height: 'calc(100vh - 140px)' }}>
      {/* Left: topic checklist */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="card" style={{ flex: 'none' }}>
          <h3 style={{ margin: '0 0 4px' }}>{state.courseName}</h3>
          <p style={{ color: '#888', margin: 0, fontSize: 13 }}>
            Topics covered: {doneCount}/{totalCount}
          </p>
          <div style={{ marginTop: 8, background: '#eee', borderRadius: 4, height: 6 }}>
            <div style={{
              width: `${(doneCount / totalCount) * 100}%`,
              background: '#7c6fff', height: '100%', borderRadius: 4, transition: 'width 0.3s',
            }} />
          </div>
        </div>

        <div className="card" style={{ flex: 1, overflowY: 'auto' }}>
          {allTopics.map((t, i) => (
            <label key={i} style={{
              display: 'flex', alignItems: 'flex-start', gap: 12,
              padding: '10px 0', borderBottom: '1px solid #eee', cursor: 'pointer',
            }}>
              <input
                type="checkbox"
                checked={checkedTopics.has(i)}
                onChange={() => toggle(i)}
                style={{ marginTop: 2 }}
              />
              <div>
                <div style={{
                  fontWeight: 600, fontSize: 14,
                  textDecoration: checkedTopics.has(i) ? 'line-through' : 'none',
                  color: checkedTopics.has(i) ? '#aaa' : '#222',
                }}>
                  {t.topic}
                  <span style={{ marginLeft: 8, fontSize: 11, color: t.status === 'NEW' ? '#c00' : t.status === 'PARTIAL' ? '#996600' : '#006600' }}>
                    {t.status}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{t.reason}</div>
              </div>
            </label>
          ))}
        </div>

        <button
          onClick={() => navigate('/readiness', { state })}
          style={{
            background: doneCount >= Math.ceil(totalCount * 0.5) ? '#7c6fff' : '#ccc',
            color: '#fff', border: 'none', borderRadius: 8,
            padding: '14px', fontSize: 16, cursor: 'pointer', fontWeight: 700,
          }}
        >
          {doneCount >= Math.ceil(totalCount * 0.5) ? "✅ I'm Ready — Check Me" : `Study ${Math.ceil(totalCount * 0.5) - doneCount} more topics first`}
        </button>
      </div>

      {/* Right: AI sidebar */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        background: '#fff', border: '1px solid #eee', borderRadius: 12, overflow: 'hidden',
      }}>
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #eee', background: '#1a1a2e', color: '#fff' }}>
          <strong>🤖 UniPilot AI Guide</strong>
          <span style={{ fontSize: 12, color: '#aaa', marginLeft: 8 }}>Asks questions, doesn't give answers</span>
        </div>
        <ChatBox
          messages={chatHistory}
          onSend={handleSend}
          loading={loading}
          placeholder="Ask about any topic..."
        />
      </div>
    </div>
  );
}
```

---

## Step 7 — Readiness Check Page

Create `frontend/src/pages/ReadinessCheck.tsx`:

```tsx
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { ChatBox, ChatMessage } from '../components/ChatBox';

export function ReadinessCheck() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as {
    courseName: string; assessmentType: string; topics: string[];
  };

  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: `Great work studying! Let's do a quick readiness check for **${state?.courseName ?? 'your assignment'}**. Ready? I'll ask you a few questions — just answer in your own words. No right or wrong format.`,
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ readinessLevel: string; topicsToReview: string[]; message: string } | null>(null);

  if (!state) return <div className="card">No assignment selected.</div>;

  const handleSend = async (message: string) => {
    const newHistory: ChatMessage[] = [...chatHistory, { role: 'user', content: message }];
    setChatHistory(newHistory);
    setLoading(true);
    try {
      const res = await api.readinessCheck({
        courseName: state.courseName,
        topics: state.topics,
        assessmentType: state.assessmentType,
        message,
        conversationHistory: chatHistory,
      });
      const aiMessage: ChatMessage = { role: 'assistant', content: res.reply };
      setChatHistory([...newHistory, aiMessage]);
      if (res.isComplete && res.evaluation) {
        setResult(res.evaluation);
      }
    } catch {
      setChatHistory([...newHistory, { role: 'assistant', content: 'Something went wrong. Try again.' }]);
    } finally {
      setLoading(false);
    }
  };

  const LEVEL_CONFIG = {
    STRONG: { bg: '#e6ffe6', border: '#00cc66', icon: '🎉', cta: 'Start Your Assignment' },
    PARTIAL: { bg: '#fffbe6', border: '#ffaa00', icon: '💪', cta: 'Review & Start' },
    WEAK:   { bg: '#e6f0ff', border: '#7c6fff', icon: '📖', cta: 'Study More First' },
  };

  return (
    <div style={{ maxWidth: 600, margin: '0 auto' }}>
      <div className="card" style={{ marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>🎯 Readiness Check — {state.courseName}</h2>
        <p style={{ color: '#888', margin: '4px 0 0', fontSize: 13 }}>
          Answer in your own words. There's no grading — this is just for you.
        </p>
      </div>

      {result ? (
        <div className="card" style={{
          background: LEVEL_CONFIG[result.readinessLevel as keyof typeof LEVEL_CONFIG]?.bg,
          border: `2px solid ${LEVEL_CONFIG[result.readinessLevel as keyof typeof LEVEL_CONFIG]?.border}`,
        }}>
          <h3>{LEVEL_CONFIG[result.readinessLevel as keyof typeof LEVEL_CONFIG]?.icon} {result.readinessLevel === 'STRONG' ? "You're Ready!" : result.readinessLevel === 'PARTIAL' ? 'Almost There!' : 'Keep Going!'}</h3>
          <p style={{ fontSize: 15 }}>{result.message}</p>
          {result.topicsToReview.length > 0 && (
            <p style={{ fontSize: 13, color: '#666' }}>
              Topics to revisit: <strong>{result.topicsToReview.join(', ')}</strong>
            </p>
          )}
          <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
            {result.readinessLevel !== 'WEAK' && (
              <button
                onClick={() => navigate('/courses')}
                style={{
                  background: '#7c6fff', color: '#fff', border: 'none',
                  borderRadius: 8, padding: '10px 20px', cursor: 'pointer', fontWeight: 700,
                }}
              >
                {LEVEL_CONFIG[result.readinessLevel as keyof typeof LEVEL_CONFIG]?.cta} →
              </button>
            )}
            <button
              onClick={() => navigate(-1)}
              style={{
                background: '#fff', color: '#7c6fff', border: '2px solid #7c6fff',
                borderRadius: 8, padding: '10px 20px', cursor: 'pointer', fontWeight: 600,
              }}
            >
              ← Back to Study
            </button>
          </div>
        </div>
      ) : (
        <div style={{
          background: '#fff', border: '1px solid #eee', borderRadius: 12,
          height: 500, display: 'flex', flexDirection: 'column', overflow: 'hidden',
        }}>
          <ChatBox
            messages={chatHistory}
            onSend={handleSend}
            loading={loading}
            placeholder="Type your answer..."
          />
        </div>
      )}
    </div>
  );
}
```

---

## Step 8 — Wire Up App.tsx

Replace `frontend/src/App.tsx` entirely:

```tsx
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { Dashboard } from './pages/Dashboard';
import { CourseList } from './pages/CourseList';
import { AssignmentDetail } from './pages/AssignmentDetail';
import { StudyView } from './pages/StudyView';
import { ReadinessCheck } from './pages/ReadinessCheck';
import { DataPage } from './pages/Data';

export function App() {
  const { pathname } = useLocation();
  const isStudyView = pathname === '/study';

  return (
    <>
      {!isStudyView && (
        <>
          <header style={{ background: '#1a1a2e', color: '#fff', padding: '16px 24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h1 style={{ margin: 0, fontSize: 22 }}>🎓 UniPilot</h1>
                <p style={{ margin: 0, fontSize: 13, color: '#aaa' }}>AI Academic Copilot · Digivisio 2030</p>
              </div>
              <nav style={{ display: 'flex', gap: 20 }}>
                <Link to="/" style={{ color: '#aaa', textDecoration: 'none' }}>Dashboard</Link>
                <Link to="/courses" style={{ color: '#aaa', textDecoration: 'none' }}>Courses</Link>
                <Link to="/data" style={{ color: '#aaa', textDecoration: 'none' }}>Data</Link>
              </nav>
            </div>
          </header>
          <div className="container" style={{ maxWidth: 800, margin: '0 auto', padding: '24px 16px' }}>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/courses" element={<CourseList />} />
              <Route path="/assignment/:courseUnitId/:assessmentItemId" element={<AssignmentDetail />} />
              <Route path="/readiness" element={<ReadinessCheck />} />
              <Route path="/data" element={<DataPage />} />
            </Routes>
          </div>
        </>
      )}
      {isStudyView && (
        <div style={{ padding: 16 }}>
          <Routes>
            <Route path="/study" element={<StudyView />} />
          </Routes>
        </div>
      )}
    </>
  );
}
```

---

## Dev C Checklist

- [ ] Update `frontend/src/api.ts` with typed API helpers
- [ ] Create `frontend/src/components/RiskBadge.tsx`
- [ ] Create `frontend/src/components/ProgressBar.tsx`
- [ ] Create `frontend/src/components/TopicList.tsx`
- [ ] Create `frontend/src/components/ChatBox.tsx`
- [ ] Create `frontend/src/pages/Dashboard.tsx`
- [ ] Create `frontend/src/pages/CourseList.tsx`
- [ ] Create `frontend/src/pages/AssignmentDetail.tsx`
- [ ] Create `frontend/src/pages/StudyView.tsx`
- [ ] Create `frontend/src/pages/ReadinessCheck.tsx`
- [ ] Replace `frontend/src/App.tsx`
- [ ] **Hour 4 sync:** Dashboard showing real at-risk data? If Dev A isn't done, use hardcoded mock.
- [ ] **Hour 8 sync:** Full flow works? No broken navigation states?

---
---

# AWS Deployment Guide (All Devs)

## How to deploy

From the `unipilot/` directory:
```bash
npm run deploy
```

This runs the hackathon-provided deployment script that:
1. Builds backend TypeScript → Lambda bundle
2. Builds frontend React → static files
3. Uploads to CloudFront (frontend) + Lambda (backend)

## Before first deploy — check environment variables

The Lambda needs these env vars (check with organizer if not set):
```
TABLE_NAME       = your DynamoDB table name
DATA_BUCKET      = your S3 bucket with HEDS JSON files
```

These are already read in `backend/src/clients.ts` via `process.env`.

## If Bedrock gives a 403 error

The Lambda execution role needs this IAM permission:
```json
{
  "Effect": "Allow",
  "Action": ["bedrock:InvokeModel"],
  "Resource": "arn:aws:bedrock:us-east-1::foundation-model/anthropic.claude-3-haiku-20240307-v1:0"
}
```
Ask hackathon organizers to add this to the Lambda role, or check the `deployment/` folder for IaC config.

## If S3 HEDS data isn't there

Check if the 380 JSON files are in S3:
- Go to AWS Console → S3 → find your `DATA_BUCKET`
- Look for `completed_credit_01.json` etc.
- If missing, upload the `data/heds-data/` folder contents manually

## Testing endpoints before connecting frontend

Use curl or a REST client:
```bash
# Test at-risk (replace URL with your API Gateway URL)
curl -X POST https://YOUR-API-URL/api/at-risk \
  -H "Content-Type: application/json" \
  -d '{"studentId":"hed://09999.opin.fi/OrganizationLearner/OL-001-01"}'

# Test courses
curl https://YOUR-API-URL/api/courses

# Test study plan
curl -X POST https://YOUR-API-URL/api/study-plan \
  -H "Content-Type: application/json" \
  -d '{"courseUnitId":"hed://09999.opin.fi/CourseUnit/CU-001-01","teacherDescription":"This assignment tests your ability to implement a binary search tree."}'
```

---

## Fallback: If an endpoint isn't ready, use mock data

If Dev A or Dev B's endpoints aren't ready when Dev C needs them, use this pattern in any page:

```tsx
// Replace real API call with mock for demo purposes
const MOCK_PROGRESS = {
  earnedCredits: 87, totalCredits: 180, percentage: 48,
  streakDays: 3, riskLevel: 'red' as const,
  graduationEstimate: '2028', creditsNeededThisSemester: 18,
  recentCredits: [
    { name: 'Introduction to Programming', credits: 5, grade: '4', date: '2024-05-01' },
    { name: 'Mathematics I', credits: 5, grade: '3', date: '2024-01-15' },
  ],
};

// In your useEffect:
// api.getProgress(DEMO_STUDENT).then(setData)  ← real
setData(MOCK_PROGRESS);  // ← mock fallback
```

---

*UniPilot · Team Pilot · Learning Futures Hackathon · May 21–22, 2026*
