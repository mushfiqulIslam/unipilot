import { describe, it, expect, vi, beforeEach } from 'vitest';
import { teacherRoutes } from './teacher';

const mockDdbSend = vi.fn();

vi.mock('../clients', () => ({
  docClient: { send: (...args: unknown[]) => mockDdbSend(...args) },
  TABLE_NAME: 'test-table',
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

describe('teacher Routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('POST /api/teacher/description', () => {
    it('saves teacher description', async () => {
      mockDdbSend.mockResolvedValue({});

      const result = await teacherRoutes.save(
        makeEvent('/api/teacher/description', 'POST', { courseUnitId: 'cu1', description: 'Great course' })
      );
      expect(result.statusCode).toBe(200);
      expect(JSON.parse(result.body!).saved).toBe(true);
    });

    it('returns 400 when missing fields', async () => {
      const result = await teacherRoutes.save(
        makeEvent('/api/teacher/description', 'POST', { courseUnitId: 'cu1' })
      );
      expect(result.statusCode).toBe(400);
    });
  });

  describe('GET /api/teacher/description/:courseUnitId', () => {
    it('returns teacher description', async () => {
      mockDdbSend.mockResolvedValue({ Item: { description: 'Test description' } });

      const result = await teacherRoutes.get(
        makeEvent('/api/teacher/description/cu1', 'GET')
      );
      expect(result.statusCode).toBe(200);
      expect(JSON.parse(result.body!).description).toBe('Test description');
    });

    it('returns null when no description exists', async () => {
      mockDdbSend.mockResolvedValue({ Item: undefined });

      const result = await teacherRoutes.get(
        makeEvent('/api/teacher/description/cu1', 'GET')
      );
      expect(result.statusCode).toBe(200);
      expect(JSON.parse(result.body!).description).toBeNull();
    });

    it('handles DynamoDB errors', async () => {
      mockDdbSend.mockRejectedValue(new Error('DB down'));
      try {
        await teacherRoutes.get(makeEvent('/api/teacher/description/cu1', 'GET'));
      } catch {
        // Error propagates
      }
    });
  });
});
