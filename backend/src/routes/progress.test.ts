import { describe, it, expect, vi, beforeEach } from 'vitest';
import { progressRoute } from './progress';

const mockGetCompletedCredits = vi.fn();
const mockGetStudyRight = vi.fn();
const mockGetDegreeProgramme = vi.fn();
const mockDdbSend = vi.fn();

vi.mock('../lib/hedsLoader', () => ({
  getCompletedCredits: (...args: unknown[]) => mockGetCompletedCredits(...args),
  getStudyRight: (...args: unknown[]) => mockGetStudyRight(...args),
  getDegreeProgramme: (...args: unknown[]) => mockGetDegreeProgramme(...args),
}));

vi.mock('../clients', () => ({
  docClient: { send: (...args: unknown[]) => mockDdbSend(...args) },
  TABLE_NAME: 'test-table',
}));

function makeEvent(studentId: string) {
  return {
    rawPath: `/api/progress/${studentId}`,
    body: null,
    requestContext: { http: { method: 'GET' }, stage: '$default' },
    headers: {},
    rawQueryString: '',
  } as any;
}

const HEDS_STUDENT_ID = 'hed://09999.opin.fi/OrganizationLearner/OL-001-01';

describe('progress Route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns progress with streak from DynamoDB', async () => {
    mockGetCompletedCredits.mockResolvedValue([]);
    mockGetStudyRight.mockResolvedValue({
      studyRightValidityPeriod: { start: '2023-08-01' },
      programmeLinks: [{ degreeProgrammeIdentifier: 'dp-1', status: 'active' }],
    });
    mockGetDegreeProgramme.mockResolvedValue({
      credit: { value: 180, unit: 'ECTS' },
      name: { translations: [] },
    });
    mockDdbSend.mockResolvedValue({ Item: { streakDays: 5 } });

    const result = await progressRoute(makeEvent('OL-001-01'));
    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body!);
    expect(body.streakDays).toBe(5);
    expect(body.earnedCredits).toBe(0);
    expect(body.totalCredits).toBe(180);
  });

  it('passes full decoded HEDS learner id to loaders and DynamoDB', async () => {
    mockGetCompletedCredits.mockResolvedValue([
      {
        completedStudyCredit: { value: 5 },
        completionDate: '2024-05-01',
        name: { translations: [{ language: 'urn:code:kieli:EN', text: 'Intro Programming' }] },
        evaluation: { value: '5' },
      },
    ]);
    mockGetStudyRight.mockResolvedValue({
      studyRightValidityPeriod: { start: '2023-08-01' },
      programmeLinks: [{ degreeProgrammeIdentifier: 'dp-1', status: 'active' }],
    });
    mockGetDegreeProgramme.mockResolvedValue({
      credit: { value: 180, unit: 'ECTS' },
      name: { translations: [] },
    });
    mockDdbSend.mockResolvedValue({ Item: { streakDays: 2 } });

    const result = await progressRoute(makeEvent(encodeURIComponent(HEDS_STUDENT_ID)));

    expect(result.statusCode).toBe(200);
    expect(mockGetCompletedCredits).toHaveBeenCalledWith(HEDS_STUDENT_ID);
    expect(mockGetStudyRight).toHaveBeenCalledWith(HEDS_STUDENT_ID);
    const body = JSON.parse(result.body!);
    expect(body.earnedCredits).toBe(5);
  });

  it('repairs API Gateway normalized HEDS learner id in path', async () => {
    mockGetCompletedCredits.mockResolvedValue([]);
    mockGetStudyRight.mockResolvedValue(null);
    mockDdbSend.mockResolvedValue({ Item: undefined });

    await progressRoute(makeEvent('hed:/09999.opin.fi/OrganizationLearner/OL-001-01'));

    expect(mockGetCompletedCredits).toHaveBeenCalledWith(HEDS_STUDENT_ID);
    expect(mockGetStudyRight).toHaveBeenCalledWith(HEDS_STUDENT_ID);
  });

  it('returns 0 streak when no DynamoDB record', async () => {
    mockGetCompletedCredits.mockResolvedValue([]);
    mockGetStudyRight.mockResolvedValue({
      studyRightValidityPeriod: { start: '2023-08-01' },
      programmeLinks: [{ degreeProgrammeIdentifier: 'dp-1', status: 'active' }],
    });
    mockGetDegreeProgramme.mockResolvedValue({
      credit: { value: 180, unit: 'ECTS' },
      name: { translations: [] },
    });
    mockDdbSend.mockResolvedValue({ Item: undefined });

    const result = await progressRoute(makeEvent('OL-001-01'));
    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body!);
    expect(body.streakDays).toBe(0);
  });

  it('handles missing studyRight gracefully', async () => {
    mockGetCompletedCredits.mockResolvedValue([]);
    mockGetStudyRight.mockResolvedValue(null);
    mockDdbSend.mockResolvedValue({ Item: undefined });

    const result = await progressRoute(makeEvent('OL-001-01'));
    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body!);
    expect(body.totalCredits).toBe(180);
  });

  it('returns 500 on DynamoDB error', async () => {
    mockGetCompletedCredits.mockRejectedValue(new Error('DB error'));

    const result = await progressRoute(makeEvent('OL-001-01'));
    expect(result.statusCode).toBe(500);
  });
});
