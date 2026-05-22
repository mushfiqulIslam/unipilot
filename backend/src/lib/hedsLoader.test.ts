import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getEnglishName,
  assessmentTypeLabel,
  getCompletedCredits,
  getStudyRight,
  getDegreeProgramme,
  getAllCourseUnits,
  getAllAssessmentItems,
} from './hedsLoader';

// Mock the S3 client from ../clients
vi.mock('../clients', () => ({
  s3Client: {
    send: vi.fn(),
  },
  DATA_BUCKET: 'test-bucket',
}));

import { s3Client } from '../clients';

const mockS3Send = vi.mocked(s3Client.send);

function makeS3Response(body: unknown) {
  return {
    Body: {
      transformToString: () => Promise.resolve(JSON.stringify(body)),
    },
  };
}

function makeListResponse(keys: string[]) {
  return {
    Contents: keys.map(k => ({ Key: k })),
    IsTruncated: false,
  };
}

describe('getEnglishName', () => {
  it('returns English text when available', () => {
    const translations = [
      { language: 'urn:code:kieli:FI', text: 'Suomi' },
      { language: 'urn:code:kieli:EN', text: 'English' },
    ];
    expect(getEnglishName(translations)).toBe('English');
  });

  it('falls back to first translation when no English', () => {
    const translations = [
      { language: 'urn:code:kieli:FI', text: 'Suomi' },
      { language: 'urn:code:kieli:SV', text: 'Svenska' },
    ];
    expect(getEnglishName(translations)).toBe('Suomi');
  });

  it('returns "Unknown" for empty array', () => {
    expect(getEnglishName([])).toBe('Unknown');
  });
});

describe('assessmentTypeLabel', () => {
  it('maps type to Teaching Participation', () => {
    expect(assessmentTypeLabel('urn:code:assessment-item-type:teaching-participation')).toBe('Teaching Participation');
  });

  it('maps type to Exam', () => {
    expect(assessmentTypeLabel('urn:code:assessment-item-type:exam')).toBe('Exam');
  });

  it('maps type to Project Work', () => {
    expect(assessmentTypeLabel('urn:code:assessment-item-type:project-work')).toBe('Project Work');
  });

  it('maps type to Seminar', () => {
    expect(assessmentTypeLabel('urn:code:assessment-item-type:seminar')).toBe('Seminar');
  });

  it('maps type to Exercise', () => {
    expect(assessmentTypeLabel('urn:code:assessment-item-type:exercise')).toBe('Exercise');
  });

  it('returns unknown code as-is', () => {
    expect(assessmentTypeLabel('urn:code:assessment-item-type:custom')).toBe('urn:code:assessment-item-type:custom');
  });
});

describe('getCompletedCredits', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('filters credits by orgLearnerId', async () => {
    const targetId = 'test-learner-1';
    const credit1 = { identifier: 'cc1', organizationLearnerIdentifier: targetId, completedStudyCredit: { value: 5, unit: 'ECTS' }, completionDate: '2025-01-01', educationIdentifier: 'e1', evaluation: { scale: '1-5', value: '5' }, name: { translations: [{ language: 'urn:code:kieli:EN', text: 'Math' }] }, studyRights: [] };
    const credit2 = { identifier: 'cc2', organizationLearnerIdentifier: 'other-id', completedStudyCredit: { value: 3, unit: 'ECTS' }, completionDate: '2025-01-02', educationIdentifier: 'e2', evaluation: { scale: '1-5', value: '4' }, name: { translations: [{ language: 'urn:code:kieli:EN', text: 'Physics' }] }, studyRights: [] };

    mockS3Send
      .mockResolvedValueOnce(makeListResponse(['completed_credit_a.json', 'completed_credit_b.json']))
      .mockResolvedValueOnce(makeS3Response(credit1))
      .mockResolvedValueOnce(makeS3Response(credit2));

    const result = await getCompletedCredits(targetId);
    expect(result).toHaveLength(1);
    expect(result[0].identifier).toBe('cc1');
  });
});

describe('getStudyRight', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns study right for matching learner', async () => {
    const sr = {
      identifier: 'sr1',
      organizationLearnerIdentifier: 'learner-1',
      studyRightValidityPeriod: { start: '2023-08-01', endExclusive: '2026-07-31' },
      programmeLinks: [{ degreeProgrammeIdentifier: 'dp1', status: 'active' }],
      statusPhases: [{ status: 'active', phaseValidityRange: { start: '2023-08-01' } }],
    };

    mockS3Send
      .mockResolvedValueOnce(makeListResponse(['study_right_1.json']))
      .mockResolvedValueOnce(makeS3Response(sr));

    const result = await getStudyRight('learner-1');
    expect(result).not.toBeNull();
    expect(result!.identifier).toBe('sr1');
  });

  it('returns null when no matching study right', async () => {
    const sr = {
      identifier: 'sr1',
      organizationLearnerIdentifier: 'other-learner',
      studyRightValidityPeriod: { start: '2023-08-01' },
      programmeLinks: [{ degreeProgrammeIdentifier: 'dp1', status: 'active' }],
      statusPhases: [{ status: 'active', phaseValidityRange: { start: '2023-08-01' } }],
    };

    mockS3Send
      .mockResolvedValueOnce(makeListResponse(['study_right_1.json']))
      .mockResolvedValueOnce(makeS3Response(sr));

    const result = await getStudyRight('nonexistent');
    expect(result).toBeNull();
  });
});

describe('getDegreeProgramme', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('finds programme by identifier', async () => {
    const dp = {
      identifier: 'dp-1',
      name: { translations: [{ language: 'urn:code:kieli:EN', text: 'Computer Science' }] },
      credit: { value: 180, unit: 'ECTS' },
      specialisations: [],
    };

    mockS3Send
      .mockResolvedValueOnce(makeListResponse(['degree_programme_1.json']))
      .mockResolvedValueOnce(makeS3Response(dp));

    const result = await getDegreeProgramme('dp-1');
    expect(result).not.toBeNull();
    expect(result!.name.translations[0].text).toBe('Computer Science');
  });

  it('returns null when not found', async () => {
    const dp = {
      identifier: 'dp-1',
      name: { translations: [{ language: 'urn:code:kieli:EN', text: 'CS' }] },
      credit: { value: 180, unit: 'ECTS' },
      specialisations: [],
    };

    mockS3Send
      .mockResolvedValueOnce(makeListResponse(['degree_programme_1.json']))
      .mockResolvedValueOnce(makeS3Response(dp));

    const result = await getDegreeProgramme('dp-2');
    expect(result).toBeNull();
  });
});

describe('getAllCourseUnits', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads all course units', async () => {
    const cu1 = { identifier: 'cu1', name: { translations: [] }, credits: { value: 5, unit: 'ECTS' } };
    const cu2 = { identifier: 'cu2', name: { translations: [] }, credits: { value: 10, unit: 'ECTS' } };

    mockS3Send
      .mockResolvedValueOnce(makeListResponse(['course_unit_1.json', 'course_unit_2.json']))
      .mockResolvedValueOnce(makeS3Response(cu1))
      .mockResolvedValueOnce(makeS3Response(cu2));

    const result = await getAllCourseUnits();
    expect(result).toHaveLength(2);
  });
});

describe('getAllAssessmentItems', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads all assessment items', async () => {
    const ai1 = { identifier: 'ai1', type: 'urn:code:assessment-item-type:1', credit: { value: 5 } };
    const ai2 = { identifier: 'ai2', type: 'urn:code:assessment-item-type:2', credit: { value: 3 } };

    mockS3Send
      .mockResolvedValueOnce(makeListResponse(['assessment_item_1.json', 'assessment_item_2.json']))
      .mockResolvedValueOnce(makeS3Response(ai1))
      .mockResolvedValueOnce(makeS3Response(ai2));

    const result = await getAllAssessmentItems();
    expect(result).toHaveLength(2);
  });
});
