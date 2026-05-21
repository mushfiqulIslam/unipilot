import { describe, it, expect, vi, beforeEach } from 'vitest';
import { atRiskRoute } from './atRisk';

const mockGetCompletedCredits = vi.fn();
const mockGetStudyRight = vi.fn();
const mockGetDegreeProgramme = vi.fn();

vi.mock('../lib/hedsLoader', () => ({
  getCompletedCredits: (...args: unknown[]) => mockGetCompletedCredits(...args),
  getStudyRight: (...args: unknown[]) => mockGetStudyRight(...args),
  getDegreeProgramme: (...args: unknown[]) => mockGetDegreeProgramme(...args),
}));

function makeEvent(path: string, method: string, body?: unknown) {
  return {
    rawPath: path,
    body: body ? JSON.stringify(body) : null,
    requestContext: { http: { method }, stage: '$default' },
    headers: {},
    rawQueryString: '',
  } as any;
}

describe('atRisk Route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 404 when no study right found', async () => {
    mockGetCompletedCredits.mockResolvedValue([]);
    mockGetStudyRight.mockResolvedValue(null);

    const result = await atRiskRoute(makeEvent('/api/at-risk', 'POST', { studentId: 'test-id' }));
    expect(result.statusCode).toBe(404);
  });

  it('returns risk score for valid student', async () => {
    mockGetCompletedCredits.mockResolvedValue([
      { completedStudyCredit: { value: 15 }, name: { translations: [] }, completionDate: '2025-01-01', evaluation: { value: '5' } },
      { completedStudyCredit: { value: 10 }, name: { translations: [] }, completionDate: '2025-03-01', evaluation: { value: '4' } },
    ]);
    mockGetStudyRight.mockResolvedValue({
      studyRightValidityPeriod: { start: '2024-08-01', endExclusive: '2027-07-31' },
      programmeLinks: [{ degreeProgrammeIdentifier: 'dp-1', status: 'active' }],
    });
    mockGetDegreeProgramme.mockResolvedValue({
      credit: { value: 180, unit: 'ECTS' },
      name: { translations: [{ language: 'urn:code:kieli:EN', text: 'Test Programme' }] },
    });

    const result = await atRiskRoute(makeEvent('/api/at-risk', 'POST', { studentId: 'test-id' }));
    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body!);
    expect(body.programmeName).toBe('Test Programme');
    expect(body.earnedCredits).toBe(25);
    expect(body.totalCredits).toBe(180);
    expect(['red', 'yellow', 'green']).toContain(body.riskLevel);
  });

  it('uses demo student ID when no body provided', async () => {
    mockGetCompletedCredits.mockResolvedValue([]);
    mockGetStudyRight.mockResolvedValue({
      studyRightValidityPeriod: { start: '2023-08-01' },
      programmeLinks: [{ degreeProgrammeIdentifier: 'dp-1', status: 'active' }],
    });

    const result = await atRiskRoute(makeEvent('/api/at-risk', 'POST', undefined));
    expect(result.statusCode).toBe(200);
  });

  it('returns 500 on S3 error', async () => {
    mockGetCompletedCredits.mockRejectedValue(new Error('S3 unavailable'));

    const result = await atRiskRoute(makeEvent('/api/at-risk', 'POST', { studentId: 'test-id' }));
    expect(result.statusCode).toBe(500);
  });
});
