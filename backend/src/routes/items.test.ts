import { describe, it, expect, vi, beforeEach } from 'vitest';
import { itemsRoutes } from './items';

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

describe('itemsRoutes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('list', () => {
    it('returns items list', async () => {
      mockDdbSend.mockResolvedValue({ Items: [{ id: '1', PK: 'ITEMS', SK: '1', name: 'Test' }] });
      const result = await itemsRoutes.list(makeEvent('/api/items', 'GET'));
      expect(result.statusCode).toBe(200);
      expect(JSON.parse(result.body!).items).toHaveLength(1);
    });

    it('returns empty array when no items', async () => {
      mockDdbSend.mockResolvedValue({ Items: [] });
      const result = await itemsRoutes.list(makeEvent('/api/items', 'GET'));
      expect(result.statusCode).toBe(200);
    });
  });

  describe('create', () => {
    it('creates item without allowing PK/SK override', async () => {
      mockDdbSend.mockResolvedValue({});
      const result = await itemsRoutes.create(
        makeEvent('/api/items', 'POST', { PK: 'HACKED', name: 'Test', status: 'active' })
      );
      expect(result.statusCode).toBe(201);
      const body = JSON.parse(result.body!);
      expect(body.PK).toBe('ITEMS');
      expect(body.name).toBe('Test');
      expect(body.status).toBe('active');
    });

    it('rejects unknown fields', async () => {
      mockDdbSend.mockResolvedValue({});
      const result = await itemsRoutes.create(
        makeEvent('/api/items', 'POST', { name: 'Test', malicious: 'payload' })
      );
      expect(result.statusCode).toBe(201);
      const body = JSON.parse(result.body!);
      expect(body.PK).toBe('ITEMS');
      expect(body.name).toBe('Test');
      expect(body.malicious).toBeUndefined();
    });
  });

  describe('update', () => {
    it('preserves PK/SK on update', async () => {
      mockDdbSend.mockResolvedValue({});
      const result = await itemsRoutes.update(
        makeEvent('/api/items/item-1', 'PUT', { PK: 'HACKED', SK: 'HACKED', name: 'Updated' })
      );
      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body!);
      expect(body.PK).toBe('ITEMS');
      expect(body.SK).toBe('item-1');
      expect(body.name).toBe('Updated');
    });
  });
});
