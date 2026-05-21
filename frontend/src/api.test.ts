import { describe, it, expect, vi, beforeEach } from 'vitest';

// Reset mocks before each test
beforeEach(() => {
  vi.restoreAllMocks();
});

// ---------------------------------------------------------------------------
// apiFetch low-level helper
// ---------------------------------------------------------------------------
describe('apiFetch', () => {
  it('returns parsed JSON on success', async () => {
    const data = { ok: true };
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(data),
    });

    // Dynamic import so the module re-evaluates when fetch mock changes
    const { apiFetch } = await vi.importActual<typeof import('./api')>('./api');

    const result = await apiFetch('/test');
    expect(result).toEqual(data);
    expect(global.fetch).toHaveBeenCalledWith('/api/test', {
      headers: { 'Content-Type': 'application/json' },
    });
  });

  it('throws error with body message on HTTP failure', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 422,
      json: () => Promise.resolve({ error: 'Validation failed' }),
    });

    const { apiFetch } = await vi.importActual<typeof import('./api')>('./api');

    await expect(apiFetch('/test')).rejects.toThrow('Validation failed');
  });

  it('falls back to "HTTP {status}" when body has no error field', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.resolve({}),
    });

    const { apiFetch } = await vi.importActual<typeof import('./api')>('./api');

    await expect(apiFetch('/test')).rejects.toThrow('HTTP 500');
  });
});

// ---------------------------------------------------------------------------
// API helpers
// ---------------------------------------------------------------------------
describe('api', () => {
  it('getCourses calls /api/courses', async () => {
    const courses = [{ courseUnitId: 'c1', nameEn: 'Math', nameFi: 'Matikka', credits: 5, assessmentItems: [] }];
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ courses }),
    });

    const { api } = await vi.importActual<typeof import('./api')>('./api');

    const res = await api.getCourses();
    expect(res).toEqual({ courses });
    expect(global.fetch).toHaveBeenCalledWith('/api/courses', {
      headers: { 'Content-Type': 'application/json' },
    });
  });

  it('getAtRisk sends POST with studentId body', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ atRisk: true }),
    });

    const { api } = await vi.importActual<typeof import('./api')>('./api');

    await api.getAtRisk('stu-1');
    expect(global.fetch).toHaveBeenCalledWith('/api/at-risk', {
      method: 'POST',
      body: JSON.stringify({ studentId: 'stu-1' }),
      headers: { 'Content-Type': 'application/json' },
    });
  });

  it('getProgress encodes studentId in URL', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ earnedCredits: 10 }),
    });

    const { api } = await vi.importActual<typeof import('./api')>('./api');

    await api.getProgress('student/one');
    expect(global.fetch).toHaveBeenCalledWith('/api/progress/student%2Fone', {
      headers: { 'Content-Type': 'application/json' },
    });
  });
});
