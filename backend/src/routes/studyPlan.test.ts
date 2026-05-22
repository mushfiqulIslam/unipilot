import { describe, it, expect, vi, beforeEach } from 'vitest';
import { studyPlanRoute } from './studyPlan';

// ── Mock hedsLoader ───────────────────────────────────────────────────────────
const mockGetAllCourseUnits = vi.fn();
const mockGetAllAssessmentItems = vi.fn();
const mockGetCompletedCredits = vi.fn();

vi.mock('../lib/hedsLoader', () => ({
  getAllCourseUnits: (...args: unknown[]) => mockGetAllCourseUnits(...args),
  getAllAssessmentItems: (...args: unknown[]) => mockGetAllAssessmentItems(...args),
  getCompletedCredits: (...args: unknown[]) => mockGetCompletedCredits(...args),
  assessmentTypeLabel: (type: string) => {
    const map: Record<string, string> = {
      'urn:code:assessment-item-type:3': 'Project Work',
    };
    return map[type] ?? type;
  },
  getEnglishName: (translations: Array<{ language: string; text: string }>) =>
    translations.find(t => t.language === 'urn:code:kieli:EN')?.text ?? translations[0]?.text ?? 'Unknown',
}));

// ── Mock Bedrock ──────────────────────────────────────────────────────────────
const mockAskBedrock = vi.fn();

vi.mock('../lib/bedrock', () => ({
  askBedrock: (...args: unknown[]) => mockAskBedrock(...args),
}));

// ── Helper ────────────────────────────────────────────────────────────────────
function makeEvent(body?: unknown) {
  return {
    rawPath: '/api/study-plan',
    body: body ? JSON.stringify(body) : null,
    requestContext: { http: { method: 'POST' }, stage: '$default' },
    headers: {},
    rawQueryString: '',
  } as any;
}

const SAMPLE_TOPICS = [
  { topic: 'Binary Trees', status: 'NEW', reason: 'Not covered in completed courses' },
  { topic: 'Recursion', status: 'PARTIAL', reason: 'Touched in intro course' },
  { topic: 'Sorting Algorithms', status: 'KNOWN', reason: 'Covered in Ohjelmoinnin perusteet' },
];

describe('studyPlan Route', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockGetAllCourseUnits.mockResolvedValue([
      {
        identifier: 'cu-001',
        name: { translations: [{ language: 'urn:code:kieli:EN', text: 'Introduction to Programming' }] },
        credits: { value: 5 },
      },
    ]);
    mockGetAllAssessmentItems.mockResolvedValue([
      {
        identifier: 'ai-001',
        assessmentItemType: 'urn:code:assessment-item-type:3',
        credit: { value: 3 },
        primaryCourseUnitIdentifier: 'cu-001',
      },
    ]);
    mockGetCompletedCredits.mockResolvedValue([]);
  });

  it('returns 400 when courseUnitId is missing', async () => {
    const result = await studyPlanRoute(makeEvent({ teacherDescription: 'some description' }));
    expect(result.statusCode).toBe(400);
    const body = JSON.parse(result.body!);
    expect(body.error).toContain('courseUnitId');
  });

  it('returns 400 when teacherDescription is missing', async () => {
    const result = await studyPlanRoute(makeEvent({ courseUnitId: 'cu-001' }));
    expect(result.statusCode).toBe(400);
    const body = JSON.parse(result.body!);
    expect(body.error).toContain('teacherDescription');
  });

  it('returns study plan with topics from Bedrock', async () => {
    mockAskBedrock.mockResolvedValue(JSON.stringify(SAMPLE_TOPICS));

    const result = await studyPlanRoute(makeEvent({
      courseUnitId: 'cu-001',
      assessmentItemId: 'ai-001',
      teacherDescription: 'Implement a binary search tree with insert, search, and delete.',
    }));

    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body!);
    expect(body.topics).toHaveLength(3);
    expect(body.topics[0].topic).toBe('Binary Trees');
    expect(body.topics[0].status).toBe('NEW');
    expect(body.courseName).toBe('Introduction to Programming');
    expect(body.assessmentType).toBe('Project Work');
  });

  it('includes social proof string in response', async () => {
    mockAskBedrock.mockResolvedValue(JSON.stringify(SAMPLE_TOPICS));

    const result = await studyPlanRoute(makeEvent({
      courseUnitId: 'cu-001',
      teacherDescription: 'Test description',
    }));

    const body = JSON.parse(result.body!);
    expect(body.socialProof).toBeTruthy();
    expect(typeof body.socialProof).toBe('string');
  });

  it('handles Bedrock response wrapped in markdown code fences', async () => {
    const wrapped = '```json\n' + JSON.stringify(SAMPLE_TOPICS) + '\n```';
    mockAskBedrock.mockResolvedValue(wrapped);

    const result = await studyPlanRoute(makeEvent({
      courseUnitId: 'cu-001',
      teacherDescription: 'Test description',
    }));

    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body!);
    expect(Array.isArray(body.topics)).toBe(true);
  });

  it('uses unknown course name when courseUnitId not found in HEDS', async () => {
    mockAskBedrock.mockResolvedValue(JSON.stringify(SAMPLE_TOPICS));

    const result = await studyPlanRoute(makeEvent({
      courseUnitId: 'cu-nonexistent',
      teacherDescription: 'Test description',
    }));

    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body!);
    expect(body.courseName).toBe('Unknown Course');
  });

  it('falls back to generated topics when Bedrock throws', async () => {
    mockAskBedrock.mockRejectedValue(new Error('Bedrock unavailable'));

    const result = await studyPlanRoute(makeEvent({
      courseUnitId: 'cu-001',
      teacherDescription: 'Implement a binary search tree with insert and search operations.',
    }));

    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body!);
    expect(body.topics.length).toBeGreaterThanOrEqual(4);
    expect(body.topics.map((topic: { topic: string }) => topic.topic)).toContain('Binary Search Trees');
    expect(body.topics.map((topic: { topic: string }) => topic.topic)).toContain('Search Operations');
  });

  it('falls back to generated topics when Bedrock returns unparseable text', async () => {
    mockAskBedrock.mockResolvedValue('Here is what the student should study.');

    const result = await studyPlanRoute(makeEvent({
      courseUnitId: 'cu-001',
      teacherDescription: 'Review testing, validation, and edge case handling.',
    }));

    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body!);
    expect(body.topics.map((topic: { topic: string }) => topic.topic)).toContain('Test Design');
    expect(body.topics.map((topic: { topic: string }) => topic.topic)).toContain('Input Validation');
  });

  it('uses course-specific fallback topics when teacher description is generic', async () => {
    mockGetAllCourseUnits.mockResolvedValue([
      {
        identifier: 'cu-ds',
        name: { translations: [{ language: 'urn:code:kieli:EN', text: 'Data Structures 02' }] },
      },
    ]);
    mockAskBedrock.mockRejectedValue(new Error('Bedrock unavailable'));

    const result = await studyPlanRoute(makeEvent({
      courseUnitId: 'cu-ds',
      teacherDescription: 'Complete the assignment and explain your solution.',
    }));

    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body!);
    const topicNames = body.topics.map((topic: { topic: string }) => topic.topic);
    expect(topicNames).toContain('Stacks and Queues');
    expect(topicNames).toContain('Trees and Graphs');
    expect(topicNames).not.toContain('Assignment Requirements');
  });

  it('filters completed courses from known topics context', async () => {
    mockGetCompletedCredits.mockResolvedValue([
      { educationIdentifier: 'cu-001', completedStudyCredit: { value: 5 } },
    ]);
    mockAskBedrock.mockResolvedValue(JSON.stringify(SAMPLE_TOPICS));

    const result = await studyPlanRoute(makeEvent({
      courseUnitId: 'cu-001',
      teacherDescription: 'Test description',
    }));

    // Bedrock should have been called — verify it was
    expect(mockAskBedrock).toHaveBeenCalledOnce();
    // The user message passed to Bedrock should mention the completed course
    const calledWith = mockAskBedrock.mock.calls[0][1] as string;
    expect(calledWith).toContain('Introduction to Programming');
  });
});
