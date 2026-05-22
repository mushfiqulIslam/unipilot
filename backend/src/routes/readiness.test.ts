import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readinessRoute } from './readiness';

// ── Mock Bedrock ──────────────────────────────────────────────────────────────
const mockChatBedrock = vi.fn();

vi.mock('../lib/bedrock', () => ({
  chatBedrock: (...args: unknown[]) => mockChatBedrock(...args),
}));

// ── Helper ────────────────────────────────────────────────────────────────────
function makeEvent(body?: unknown) {
  return {
    rawPath: '/api/readiness/check',
    body: body ? JSON.stringify(body) : null,
    requestContext: { http: { method: 'POST' }, stage: '$default' },
    headers: {},
    rawQueryString: '',
  } as any;
}

const BASE_BODY = {
  courseName: 'Introduction to Programming',
  topics: ['Recursion', 'Binary Trees'],
  assessmentType: 'Project Work',
  conversationHistory: [],
};

describe('readiness Route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 400 when message is missing', async () => {
    const result = await readinessRoute(makeEvent({ ...BASE_BODY }));
    expect(result.statusCode).toBe(400);
    const body = JSON.parse(result.body!);
    expect(body.error).toContain('message');
  });

  it('returns AI reply and conversation history on normal exchange', async () => {
    mockChatBedrock.mockResolvedValue(
      'Great question! When a function calls another function, what happens to the first one?'
    );

    const result = await readinessRoute(makeEvent({
      ...BASE_BODY,
      message: 'I am ready to start',
    }));

    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body!);
    expect(body.reply).toBeTruthy();
    expect(body.isComplete).toBe(false);
    expect(body.evaluation).toBeNull();
    expect(Array.isArray(body.updatedHistory)).toBe(true);
    expect(body.updatedHistory).toHaveLength(2); // user + assistant
  });

  it('detects EVAL marker and returns evaluation when readiness is STRONG', async () => {
    const evalJson = JSON.stringify({
      readinessLevel: 'STRONG',
      topicsToReview: [],
      message: 'You are ready to start the assignment!',
    });
    mockChatBedrock.mockResolvedValue(
      `Well done, you clearly understand the topics. EVAL:${evalJson}`
    );

    const result = await readinessRoute(makeEvent({
      ...BASE_BODY,
      message: 'Recursion is when a function calls itself with a base case to stop.',
    }));

    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body!);
    expect(body.isComplete).toBe(true);
    expect(body.evaluation.readinessLevel).toBe('STRONG');
    expect(body.evaluation.topicsToReview).toHaveLength(0);
    expect(body.evaluation.message).toBeTruthy();
    // EVAL JSON should NOT appear in the reply the student sees
    expect(body.reply).not.toContain('EVAL:');
  });

  it('detects EVAL marker and returns topics to review when readiness is PARTIAL', async () => {
    const evalJson = JSON.stringify({
      readinessLevel: 'PARTIAL',
      topicsToReview: ['Binary Trees'],
      message: 'Good effort! Let us strengthen Binary Trees before you start.',
    });
    mockChatBedrock.mockResolvedValue(`You are almost there! EVAL:${evalJson}`);

    const result = await readinessRoute(makeEvent({
      ...BASE_BODY,
      message: 'I think I understand recursion but not binary trees',
    }));

    const body = JSON.parse(result.body!);
    expect(body.isComplete).toBe(true);
    expect(body.evaluation.readinessLevel).toBe('PARTIAL');
    expect(body.evaluation.topicsToReview).toContain('Binary Trees');
  });

  it('detects EVAL marker when readiness is WEAK', async () => {
    const evalJson = JSON.stringify({
      readinessLevel: 'WEAK',
      topicsToReview: ['Recursion', 'Binary Trees'],
      message: 'Let us spend some more time on these topics first.',
    });
    mockChatBedrock.mockResolvedValue(`Let us review a bit more. EVAL:${evalJson}`);

    const result = await readinessRoute(makeEvent({
      ...BASE_BODY,
      message: 'I am not sure about any of this',
    }));

    const body = JSON.parse(result.body!);
    expect(body.evaluation.readinessLevel).toBe('WEAK');
    expect(body.evaluation.topicsToReview).toHaveLength(2);
  });

  it('appends student message and AI reply to updatedHistory', async () => {
    mockChatBedrock.mockResolvedValue('Good start! What happens at the base case?');

    const existingHistory = [
      { role: 'assistant', content: 'What do you know about recursion?' },
    ];

    const result = await readinessRoute(makeEvent({
      ...BASE_BODY,
      message: 'Recursion is when a function calls itself',
      conversationHistory: existingHistory,
    }));

    const body = JSON.parse(result.body!);
    // existing (1) + new user message (1) + AI reply (1) = 3
    expect(body.updatedHistory).toHaveLength(3);
    expect(body.updatedHistory[1].role).toBe('user');
    expect(body.updatedHistory[2].role).toBe('assistant');
  });

  it('uses sensible defaults when optional fields are missing', async () => {
    mockChatBedrock.mockResolvedValue('Tell me what you know about this topic.');

    const result = await readinessRoute(makeEvent({ message: 'Hello' }));
    expect(result.statusCode).toBe(200);
  });

  it('returns fallback reply when Bedrock throws', async () => {
    mockChatBedrock.mockRejectedValue(new Error('Bedrock error'));

    const result = await readinessRoute(makeEvent({
      ...BASE_BODY,
      message: 'Ready to start',
    }));

    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body!);
    expect(body.reply).toContain('Recursion');
    expect(body.isComplete).toBe(false);
    expect(body.evaluation).toBeNull();
    expect(body.updatedHistory).toHaveLength(2);
  });

  it('returns fallback evaluation after enough turns when Bedrock throws', async () => {
    mockChatBedrock.mockRejectedValue(new Error('Bedrock error'));

    const result = await readinessRoute(makeEvent({
      ...BASE_BODY,
      message: 'I know recursion has a base case',
      conversationHistory: [
        { role: 'user', content: 'I know trees have nodes' },
        { role: 'assistant', content: 'What connects those nodes?' },
        { role: 'user', content: 'Edges connect them' },
      ],
    }));

    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body!);
    expect(body.isComplete).toBe(true);
    expect(body.evaluation.readinessLevel).toBe('PARTIAL');
    expect(body.evaluation.topicsToReview).toEqual(['Recursion', 'Binary Trees']);
  });
});
