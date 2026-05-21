import { describe, it, expect, vi, beforeEach } from 'vitest';
import { coursesRoute } from './courses';

vi.mock('../lib/hedsLoader', () => ({
  getAllCourseUnits: vi.fn(),
  getAllAssessmentItems: vi.fn(),
  assessmentTypeLabel: vi.fn((type) => type),
  getEnglishName: vi.fn((t) => t[0]?.text ?? 'Unknown'),
}));

import { getAllCourseUnits, getAllAssessmentItems } from '../lib/hedsLoader';
const mockGetAllCourseUnits = vi.mocked(getAllCourseUnits);
const mockGetAllAssessmentItems = vi.mocked(getAllAssessmentItems);

function makeEvent() {
  return {
    rawPath: '/api/courses',
    body: null,
    requestContext: { http: { method: 'GET' }, stage: '$default' },
    headers: {},
    rawQueryString: '',
  } as any;
}

describe('courses Route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns courses list with assessment items', async () => {
    mockGetAllCourseUnits.mockResolvedValue([{
      identifier: 'cu1',
      name: { translations: [{ language: 'urn:code:kieli:EN', text: 'Math' }, { language: 'urn:code:kieli:FI', text: 'Matikka' }] },
      creditRange: { min: 10, max: 10 },
      completionOptions: [{ assessmentItemContextDefinitions: [{ assessmentItemIdentifier: 'ai1' }] }],
    }]);
    mockGetAllAssessmentItems.mockResolvedValue([{
      identifier: 'ai1',
      assessmentItemType: 'urn:code:assessment-item-type:exam',
      creditRange: { min: 5, max: 5 },
    }]);

    const result = await coursesRoute(makeEvent());
    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body!);
    expect(body.courses).toHaveLength(1);
    expect(body.courses[0].nameEn).toBe('Math');
    expect(body.courses[0].assessmentItems).toHaveLength(1);
  });

  it('returns empty list when no courses', async () => {
    mockGetAllCourseUnits.mockResolvedValue([]);
    mockGetAllAssessmentItems.mockResolvedValue([]);

    const result = await coursesRoute(makeEvent());
    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body!);
    expect(body.courses).toHaveLength(0);
  });

  it('returns 500 on loader error', async () => {
    mockGetAllCourseUnits.mockRejectedValue(new Error('S3 down'));

    const result = await coursesRoute(makeEvent());
    expect(result.statusCode).toBe(500);
  });
});
