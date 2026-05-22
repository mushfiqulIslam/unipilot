import { describe, it, expect, vi, beforeEach } from 'vitest';
import { dataRoutes } from './data';

const mockS3Send = vi.fn();

vi.mock('../clients', () => ({
  s3Client: { send: (...args: unknown[]) => mockS3Send(...args) },
  DATA_BUCKET: 'test-bucket',
}));

function makeEvent(path: string, method: string) {
  return {
    rawPath: path,
    body: null,
    requestContext: { http: { method }, stage: '$default' },
    headers: {},
    rawQueryString: '',
  } as any;
}

describe('dataRoutes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('get', () => {
    it('rejects path traversal attempts', async () => {
      const result = await dataRoutes.get(makeEvent('/api/data/../../../etc/passwd', 'GET'));
      expect(result.statusCode).toBe(400);
    });

    it('rejects non-json files', async () => {
      const result = await dataRoutes.get(makeEvent('/api/data/malicious.sh', 'GET'));
      expect(result.statusCode).toBe(400);
    });

    it('rejects paths starting with slash', async () => {
      const result = await dataRoutes.get(makeEvent('/api/data//etc/shadow', 'GET'));
      expect(result.statusCode).toBe(400);
    });

    it('allows valid json file keys', async () => {
      mockS3Send.mockResolvedValue({
        Body: { transformToString: () => Promise.resolve('{"key":"value"}') },
        ContentType: 'application/json',
      });
      const result = await dataRoutes.get(makeEvent('/api/data/completed_credit_data.json', 'GET'));
      expect(result.statusCode).toBe(200);
    });
  });

  describe('list', () => {
    it('returns file list', async () => {
      mockS3Send.mockResolvedValue({
        Contents: [{ Key: 'test.json', Size: 100, LastModified: new Date() }],
      });
      const result = await dataRoutes.list(makeEvent('/api/data', 'GET'));
      expect(result.statusCode).toBe(200);
      expect(JSON.parse(result.body!).files).toHaveLength(1);
    });
  });
});
